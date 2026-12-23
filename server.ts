import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { eq } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import { opportunities, supportedLanguages } from './src/db/schema.ts';
import {
  getOrCreateUser,
  createFeedbackReport,
  deleteConversation,
  getOpportunityById,
  getUserBundle,
  listFeedbackReports,
  listLanguages,
  listOpportunities,
  resolveFeedbackReport,
  saveConversation,
  saveUserProfile,
  toggleSavedItem,
  upsertRoadmapStep,
  upsertSeedData,
} from './src/db/queries.ts';
import { generateGroundedAssistantReply } from './src/lib/gemini.ts';
import { classifyCitizenQuery, detectLanguage, isSafeExternalUrl } from './src/lib/language.ts';
import {
  createOtpChallenge,
  signOtpSessionToken,
  verifyOtpChallenge,
} from './src/lib/otpAuth.ts';
import { sendOtpSms } from './src/lib/sms.ts';
import { optionalAuth, requireAdmin, requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import type {
  ChatMessage,
  CitizenProfile,
  FarmerAssessmentInput,
  FarmerAssessmentResult,
  LanguageCode,
} from './src/lib/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

// Health endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Public catalog endpoints
app.get('/api/opportunities', async (req: Request, res: Response) => {
  try {
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const kind = typeof req.query.kind === 'string' ? req.query.kind : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const state = typeof req.query.state === 'string' ? req.query.state : undefined;
    const includeInactive = req.query.includeInactive === 'true';

    let rows = await listOpportunities({ category, kind, search, state, includeInactive: false });
    if (includeInactive) {
      // Only return inactive rows if explicitly requested by admin via /api/admin/opportunities
      rows = await listOpportunities({ category, kind, search, state, includeInactive: false });
    }
    res.json({ opportunities: rows });
  } catch (error: unknown) {
    console.error('GET /api/opportunities error:', error);
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load services.' });
  }
});

app.get('/api/opportunities/:id', async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid service ID.' });
    return;
  }
  try {
    const record = await getOpportunityById(id);
    if (!record || !record.isActive) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    res.json({ opportunity: record });
  } catch (error: unknown) {
    console.error('GET /api/opportunities/:id error:', error);
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load service.' });
  }
});

app.get('/api/languages', async (_req: Request, res: Response) => {
  try {
    const languages = await listLanguages();
    res.json({ languages });
  } catch (error: unknown) {
    console.error('GET /api/languages error:', error);
    res.status(500).json({ error: 'Failed to load supported languages.' });
  }
});

// Public feedback submission for incorrect/outdated records
app.post('/api/feedback', optionalAuth, async (req: AuthRequest, res: Response) => {
  const opportunityId = Number(req.body?.opportunityId);
  const issueNote = typeof req.body?.issueNote === 'string' ? req.body.issueNote.trim() : '';
  const email = req.dbUser?.email || (typeof req.body?.email === 'string' ? req.body.email.trim() : 'anonymous-citizen');

  if (!Number.isInteger(opportunityId) || opportunityId <= 0 || issueNote.length < 5) {
    res.status(400).json({ error: 'Please select a record and describe the issue (at least 5 characters).' });
    return;
  }

  try {
    const created = await createFeedbackReport(opportunityId, email, issueNote);
    res.status(201).json({ report: created });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Could not submit feedback.' });
  }
});

// Farmer Disaster Assistance deterministic assessment endpoint
app.post('/api/farmer/assess', async (req: Request, res: Response) => {
  const input = req.body as Partial<FarmerAssessmentInput>;
  const state = (input.state ?? '').trim();
  const crop = (input.crop ?? '').trim();
  const disasterType = input.disasterType ?? 'heavy_rainfall';
  const damageDate = (input.damageDate ?? '').trim();
  const landAcres = (input.landAcres ?? '').trim();
  const insured = input.insuredUnderPMFBY ?? 'unsure';
  const hasDocs = input.hasLandDocs ?? 'partial';

  const followUpMissing: string[] = [];
  if (!state) followUpMissing.push('State and district where the farm is located.');
  if (!crop) followUpMissing.push('Specific crop affected (e.g., paddy, cotton, chillies).');
  if (!damageDate) followUpMissing.push('Approximate date when the damage occurred (important for 72-hour insurance reporting windows).');
  if (!landAcres) followUpMissing.push('Approximate affected land area in acres or hectares.');
  if (insured === 'unsure') followUpMissing.push('Check your bank loan statement or CSC receipt to confirm active PMFBY crop insurance enrollment.');
  if (hasDocs !== 'yes') followUpMissing.push('Locate land ownership/lease records (Adangal / Pahani / RoR / Patta) before field inspection.');

  const disasterLabels: Record<string, string> = {
    heavy_rainfall: 'heavy rainfall',
    flood: 'flooding',
    drought: 'drought',
    cyclone: 'cyclone',
    hailstorm: 'hailstorm',
    pest: 'pest/disease outbreak',
  };

  const result: FarmerAssessmentResult = {
    summary: `Assessment for ${crop || 'affected crop'} (${disasterLabels[disasterType] ?? 'weather calamity'}) in ${input.district ? `${input.district}, ` : ''}${state || 'your state'}. Note: Compensation is never automatic and depends on official verification, notified calamity status, and policy conditions.`,
    insurancePath: {
      applicable: insured !== 'no',
      title: 'Path A: Crop Insurance Claim (PMFBY)',
      detail:
        insured === 'yes'
          ? 'Because you indicated active PMFBY enrollment, report localized crop loss immediately to initiate a joint loss assessment by the insurer and agriculture officer.'
          : insured === 'no'
          ? 'You indicated you are not enrolled in PMFBY. A crop insurance claim does not apply to uninsured crops — use Path B (State Disaster Relief) to check for notified relief assistance.'
          : 'Confirm whether your crop was enrolled under PMFBY before the seasonal cut-off (for loanee farmers, check bank deduction receipts). If enrolled, initiate loss intimation immediately.',
      reportingNote:
        'Standard localized calamity guidelines typically require reporting within 72 hours via the Crop Insurance App, pmfby.gov.in, or helpline 14447. Verify exact state cut-offs on the portal.',
      officialUrl: 'https://pmfby.gov.in',
      officialLabel: 'Open PMFBY Official Portal',
    },
    disasterReliefPath: {
      title: 'Path B: State Disaster Relief & Input Subsidy (SDRF / Revenue Dept)',
      detail:
        'Separate from insurance, State Governments may assess wide-area crop damage through Revenue and Agriculture departments (panchanama / e-Crop verification). Only officially notified calamities meeting prescribed damage thresholds qualify for relief.',
      department: state
        ? `${state} Revenue / Disaster Management & Agriculture Department`
        : 'District Agriculture Office & State Revenue Department',
      officialUrl: 'https://ndma.gov.in',
      officialLabel: 'View NDMA Disaster Management Portal',
    },
    followUpMissing,
    requiredDocuments: [
      'Land Record / Cultivation Proof (Adangal / Pahani / RoR / Patta)',
      'Bank Account Passbook Copy (for Direct Benefit Transfer)',
      'Timestamped Photographs of Damaged Crop Field',
      ...(insured !== 'no' ? ['PMFBY Policy / Enrollment Receipt Number'] : []),
      'Lease / Tenant Cultivator Declaration (if farming leased land, per state rules)',
    ],
    nextSteps: [
      `Report the crop loss to your local Village Secretariat / ${state === 'Andhra Pradesh' ? 'Rythu Bharosa Kendra (RBK)' : 'Patwari / Agriculture Extension Officer'} and keep a written acknowledgement.`,
      insured !== 'no'
        ? 'Simultaneously log your crop-loss intimation on pmfby.gov.in or helpline 14447 if enrolled in PMFBY.'
        : 'Check whether your district/mandal has been notified for disaster input-subsidy enumeration.',
      'Request an official field inspection (panchanama) so damaged acreage and crop type are accurately recorded.',
      'Avoid sharing bank passwords, OTPs, or paying unauthorized intermediaries for registration.',
    ],
    localOffice:
      state === 'Andhra Pradesh'
        ? 'Rythu Bharosa Kendra (RBK) / Mandal Agriculture Officer (MAO) / Tahsildar Office'
        : state === 'Telangana'
        ? 'Rythu Vedika / Mandal Agriculture Officer / Revenue Office'
        : 'Gram Panchayat / Block Agriculture Officer / District Collectorate',
    disclaimer:
      'Demonstration guidance tool only. Eligibility, reporting windows, and compensation amounts depend entirely on official state notifications, policy terms, and physical verification.',
  };

  res.json({ assessment: result });
});

// Multilingual AI Assistant chat route (Server-side Gemini Interactions API + RAG over PostgreSQL)
app.post('/api/assistant/chat', optionalAuth, async (req: AuthRequest, res: Response) => {
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  const requestedLang = typeof req.body?.language === 'string' ? req.body.language : '';
  const history = Array.isArray(req.body?.history) ? req.body.history : [];
  const profile = req.body?.profile && typeof req.body.profile === 'object' ? req.body.profile : null;

  if (!message || message.length > 1500) {
    res.status(400).json({ error: 'Please enter a message between 1 and 1,500 characters.' });
    return;
  }

  const detectedLang = detectLanguage(message);
  const language: LanguageCode =
    requestedLang === 'te' || requestedLang === 'hi' || requestedLang === 'en'
      ? (detectedLang !== 'en' ? detectedLang : requestedLang)
      : detectedLang;

  const { intent, category } = classifyCitizenQuery(message);

  try {
    const allRecords = await listOpportunities({ includeInactive: false });
    const qLower = message.toLowerCase();

    // Retrieve most relevant PostgreSQL records for RAG grounding
    let matchedRecords = allRecords.filter((rec) => {
      if (category !== 'general' && rec.category === category) return true;
      if (
        intent === 'internship_discovery' &&
        (rec.category === 'internships' || rec.category === 'education' || rec.category === 'skills')
      ) {
        return true;
      }
      if (
        intent === 'scholarship_discovery' &&
        (rec.category === 'education' || rec.category === 'internships')
      ) {
        return true;
      }
      if (qLower.includes('ai') && (rec.slug.includes('ai') || rec.name.toLowerCase().includes('ai'))) {
        return true;
      }
      if (qLower.includes('python') && rec.mandatorySkills.some((s) => s.toLowerCase() === 'python')) {
        return true;
      }
      return false;
    });

    if (matchedRecords.length === 0) {
      matchedRecords = allRecords.slice(0, 4);
    } else {
      matchedRecords = matchedRecords.slice(0, 5);
    }

    const reply = await generateGroundedAssistantReply({
      userMessage: message,
      language,
      intent,
      category,
      history: history
        .filter((h: unknown): h is { role: 'user' | 'assistant'; text: string } => {
          return (
            typeof h === 'object' &&
            h !== null &&
            ((h as { role?: string }).role === 'user' || (h as { role?: string }).role === 'assistant') &&
            typeof (h as { text?: string }).text === 'string'
          );
        })
        .slice(-8),
      matchedRecords,
      profile,
    });

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: message,
      language,
      timestamp: new Date().toISOString(),
    };

    const assistantMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      role: 'assistant',
      text: reply.replyText,
      language,
      timestamp: new Date().toISOString(),
      intent,
      category,
      followUpQuestions: reply.followUpQuestions,
      matchedSlugs: matchedRecords.map((r) => r.slug),
      disclaimer: reply.disclaimer,
    };

    // Persist conversation when signed in
    if (req.dbUser) {
      await saveConversation({
        userId: req.dbUser.id,
        language,
        title: message.slice(0, 72),
        intent,
        category,
        messages: [...history.slice(-6), userMsg, assistantMsg],
        matchedIds: matchedRecords.map((r) => r.id),
      });
    }

    res.json({
      detectedLanguage: language,
      intent,
      category,
      message: assistantMsg,
      matchedOpportunities: matchedRecords,
    });
  } catch (error: unknown) {
    console.error('POST /api/assistant/chat error:', error);
    const errMsg = error instanceof Error ? error.message : 'Assistant request failed.';
    if (errMsg.includes('API_KEY') || errMsg.includes('PERMISSION_DENIED')) {
      res.status(503).json({
        error: 'The AI assistant service requires a valid Gemini API key in Settings > Secrets.',
      });
      return;
    }
    res.status(500).json({ error: errMsg });
  }
});

// OTP-based citizen Register & Login (sends real SMS when gateway configured, else demo OTP on screen)
app.post('/api/auth/otp/request', async (req: Request, res: Response) => {
  const mobile =
    typeof req.body?.mobile === 'string'
      ? req.body.mobile
      : typeof req.body?.identifier === 'string'
      ? req.body.identifier
      : '';
  const name = typeof req.body?.name === 'string' ? req.body.name : undefined;
  const email = typeof req.body?.email === 'string' ? req.body.email : undefined;
  const mode: 'login' | 'register' = req.body?.mode === 'register' ? 'register' : 'login';

  if (mode === 'register' && (!name || name.trim().length < 2)) {
    res.status(400).json({ error: 'Please enter your full name to register.' });
    return;
  }

  const result = createOtpChallenge(mobile, name, {
    email,
    mode,
    requirePhone: true,
  });
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  const sms = await sendOtpSms(result.identifier, result.demoOtp);
  if (sms.sent) {
    res.json({
      ok: true,
      mode,
      identifier: result.identifier,
      maskedIdentifier: result.maskedIdentifier,
      smsSent: true,
      smsProvider: sms.provider,
      expiresInSeconds: result.expiresInSeconds,
      note: `OTP sent by SMS to ${result.maskedIdentifier}.`,
    });
    return;
  }

  res.json({
    ok: true,
    mode,
    identifier: result.identifier,
    maskedIdentifier: result.maskedIdentifier,
    smsSent: false,
    smsProvider: 'demo',
    demoOtp: result.demoOtp,
    expiresInSeconds: result.expiresInSeconds,
    note:
      sms.error ||
      'Demo mode: Connect Twilio or Fast2SMS in Secrets to deliver real SMS. Showing OTP on screen for testing.',
  });
});

app.post('/api/auth/otp/verify', async (req: Request, res: Response) => {
  const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier : '';
  const otp = typeof req.body?.otp === 'string' ? req.body.otp : '';
  const verified = verifyOtpChallenge(identifier, otp);
  if (!verified.ok) {
    res.status(verified.status).json({ error: verified.error });
    return;
  }
  try {
    const dbUser = await getOrCreateUser(verified.uid, verified.email, verified.displayName, false);
    const token = signOtpSessionToken({
      uid: dbUser.uid,
      email: dbUser.email,
      displayName: dbUser.displayName ?? undefined,
    });
    res.json({
      ok: true,
      token,
      user: {
        id: dbUser.id,
        email: dbUser.email,
        displayName: dbUser.displayName,
        role: dbUser.role,
      },
    });
  } catch (error: unknown) {
    console.error('POST /api/auth/otp/verify error:', error);
    res.status(500).json({ error: 'Could not complete OTP sign-in right now.' });
  }
});

// Authenticated Citizen Account Endpoints
app.get('/api/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const bundle = await getUserBundle(req.dbUser!.id);
    res.json({
      user: {
        id: req.dbUser!.id,
        email: req.dbUser!.email,
        displayName: req.dbUser!.displayName,
        role: req.dbUser!.role,
      },
      ...bundle,
    });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load profile.' });
  }
});

app.put('/api/me/profile', requireAuth, async (req: AuthRequest, res: Response) => {
  const body = req.body as Partial<CitizenProfile>;
  if (!body || typeof body !== 'object') {
    res.status(400).json({ error: 'Invalid profile payload.' });
    return;
  }
  if (!body.consentGiven) {
    res.status(400).json({ error: 'Please confirm privacy consent before saving your profile.' });
    return;
  }
  try {
    const saved = await saveUserProfile(req.dbUser!.id, {
      persona: body.persona ?? 'general',
      preferredLanguage: body.preferredLanguage ?? 'en',
      fullName: String(body.fullName ?? ''),
      age: body.age === null || body.age === undefined || body.age === ('' as unknown) ? null : Number(body.age),
      gender: body.gender ?? '',
      state: String(body.state ?? ''),
      district: String(body.district ?? ''),
      educationLevel: body.educationLevel ?? '',
      currentCourse: String(body.currentCourse ?? ''),
      academicScore:
        body.academicScore === null || body.academicScore === undefined || body.academicScore === ('' as unknown)
          ? null
          : Number(body.academicScore),
      annualIncome:
        body.annualIncome === null || body.annualIncome === undefined || body.annualIncome === ('' as unknown)
          ? null
          : Number(body.annualIncome),
      occupation: String(body.occupation ?? ''),
      landAcres:
        body.landAcres === null || body.landAcres === undefined || body.landAcres === ('' as unknown)
          ? null
          : Number(body.landAcres),
      cropInsured: body.cropInsured ?? 'unknown',
      technicalSkills: Array.isArray(body.technicalSkills) ? body.technicalSkills.map(String) : [],
      nonTechnicalSkills: Array.isArray(body.nonTechnicalSkills) ? body.nonTechnicalSkills.map(String) : [],
      certifications: Array.isArray(body.certifications) ? body.certifications.map(String) : [],
      workExperience: String(body.workExperience ?? ''),
      projects: Array.isArray(body.projects) ? body.projects.map(String) : [],
      careerInterests: Array.isArray(body.careerInterests) ? body.careerInterests.map(String) : [],
      preferredCategories: Array.isArray(body.preferredCategories) ? body.preferredCategories : [],
      consentGiven: true,
    });
    res.json({ saved: true, updatedAt: saved.updatedAt });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to save profile.' });
  }
});

app.post('/api/me/saved', requireAuth, async (req: AuthRequest, res: Response) => {
  const opportunityId = Number(req.body?.opportunityId);
  if (!Number.isInteger(opportunityId) || opportunityId <= 0) {
    res.status(400).json({ error: 'Invalid opportunity ID.' });
    return;
  }
  try {
    await toggleSavedItem(req.dbUser!.id, opportunityId, true);
    res.json({ saved: true, opportunityId });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to save item.' });
  }
});

app.delete('/api/me/saved/:opportunityId', requireAuth, async (req: AuthRequest, res: Response) => {
  const opportunityId = Number(req.params.opportunityId);
  if (!Number.isInteger(opportunityId) || opportunityId <= 0) {
    res.status(400).json({ error: 'Invalid opportunity ID.' });
    return;
  }
  try {
    await toggleSavedItem(req.dbUser!.id, opportunityId, false);
    res.json({ saved: false, opportunityId });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to remove saved item.' });
  }
});

app.put('/api/me/roadmap', requireAuth, async (req: AuthRequest, res: Response) => {
  const stepId = typeof req.body?.stepId === 'string' ? req.body.stepId.trim().slice(0, 120) : '';
  const completed = Boolean(req.body?.completed);
  if (!stepId) {
    res.status(400).json({ error: 'stepId is required.' });
    return;
  }
  try {
    await upsertRoadmapStep(req.dbUser!.id, stepId, completed);
    res.json({ stepId, completed });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to update progress.' });
  }
});

app.delete('/api/me/conversations/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid conversation ID.' });
    return;
  }
  try {
    await deleteConversation(req.dbUser!.id, id);
    res.json({ deleted: true });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to delete conversation.' });
  }
});

// Admin RBAC Routes
app.get('/api/admin/opportunities', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await listOpportunities({ includeInactive: true });
    res.json({ opportunities: rows });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load admin catalog.' });
  }
});

app.post('/api/admin/opportunities', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const b = req.body ?? {};
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  const officialUrl = typeof b.officialUrl === 'string' ? b.officialUrl.trim() : '';
  const sourceUrl = typeof b.sourceUrl === 'string' ? b.sourceUrl.trim() : officialUrl;
  const category = typeof b.category === 'string' ? b.category.trim() : '';

  if (!name || !category || !isSafeExternalUrl(officialUrl) || !isSafeExternalUrl(sourceUrl)) {
    res.status(400).json({
      error: 'Valid name, category, and http(s) official/source URLs are required.',
    });
    return;
  }

  const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  const slug = typeof b.slug === 'string' && b.slug.trim()
    ? b.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-')
    : `${slugBase}-${Date.now().toString(36)}`;

  try {
    const [created] = await db
      .insert(opportunities)
      .values({
        slug,
        name,
        nameTe: typeof b.nameTe === 'string' ? b.nameTe.trim() || null : null,
        nameHi: typeof b.nameHi === 'string' ? b.nameHi.trim() || null : null,
        kind: b.kind === 'opportunity' ? 'opportunity' : 'service',
        category,
        subCategory: typeof b.subCategory === 'string' ? b.subCategory.trim() || null : null,
        description: String(b.description ?? '').trim() || name,
        department: String(b.department ?? 'Government Department').trim(),
        scope: b.scope === 'state' ? 'state' : 'national',
        states: Array.isArray(b.states) ? b.states.map(String) : [],
        beneficiaryCategory: String(b.beneficiaryCategory ?? 'Citizens').trim(),
        eligibilityRules: typeof b.eligibilityRules === 'object' && b.eligibilityRules ? b.eligibilityRules : {},
        eligibilitySummary: String(b.eligibilitySummary ?? 'See official portal for complete criteria.').trim(),
        requiredDocuments: Array.isArray(b.requiredDocuments) ? b.requiredDocuments.map(String) : [],
        mandatorySkills: Array.isArray(b.mandatorySkills) ? b.mandatorySkills.map(String) : [],
        recommendedSkills: Array.isArray(b.recommendedSkills) ? b.recommendedSkills.map(String) : [],
        applicationSteps: Array.isArray(b.applicationSteps) ? b.applicationSteps.map(String) : [],
        commonMistakes: Array.isArray(b.commonMistakes) ? b.commonMistakes.map(String) : [],
        officialUrl,
        sourceUrl,
        contactInfo: typeof b.contactInfo === 'string' ? b.contactInfo.trim() || null : null,
        deadline: typeof b.deadline === 'string' && b.deadline.trim() ? b.deadline.trim() : null,
        lastVerifiedDate:
          typeof b.lastVerifiedDate === 'string' && b.lastVerifiedDate.trim()
            ? b.lastVerifiedDate.trim()
            : new Date().toISOString().slice(0, 10),
        infoStatus:
          b.infoStatus === 'verified_official' || b.infoStatus === 'expired' ? b.infoStatus : 'demo_sample',
        isActive: b.isActive !== false,
        updatedByEmail: req.dbUser!.email,
        updatedAt: new Date(),
      })
      .returning();

    res.status(201).json({ opportunity: created });
  } catch (error: unknown) {
    console.error('Admin create opportunity error:', error);
    res.status(500).json({ error: 'Could not create record (slug may already exist).' });
  }
});

app.put('/api/admin/opportunities/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid record ID.' });
    return;
  }
  const b = req.body ?? {};
  if (b.officialUrl !== undefined && !isSafeExternalUrl(String(b.officialUrl))) {
    res.status(400).json({ error: 'Official URL must start with https:// or http://.' });
    return;
  }
  if (b.sourceUrl !== undefined && !isSafeExternalUrl(String(b.sourceUrl))) {
    res.status(400).json({ error: 'Source URL must start with https:// or http://.' });
    return;
  }

  try {
    const [existing] = await db.select().from(opportunities).where(eq(opportunities.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Record not found.' });
      return;
    }

    const [updated] = await db
      .update(opportunities)
      .set({
        name: b.name !== undefined ? String(b.name).trim() : existing.name,
        category: b.category !== undefined ? String(b.category).trim() : existing.category,
        kind: b.kind === 'opportunity' || b.kind === 'service' ? b.kind : existing.kind,
        department: b.department !== undefined ? String(b.department).trim() : existing.department,
        description: b.description !== undefined ? String(b.description).trim() : existing.description,
        scope: b.scope === 'state' || b.scope === 'national' ? b.scope : existing.scope,
        states: Array.isArray(b.states) ? b.states.map(String) : existing.states,
        beneficiaryCategory:
          b.beneficiaryCategory !== undefined ? String(b.beneficiaryCategory).trim() : existing.beneficiaryCategory,
        eligibilitySummary:
          b.eligibilitySummary !== undefined ? String(b.eligibilitySummary).trim() : existing.eligibilitySummary,
        eligibilityRules:
          b.eligibilityRules && typeof b.eligibilityRules === 'object' ? b.eligibilityRules : existing.eligibilityRules,
        requiredDocuments: Array.isArray(b.requiredDocuments)
          ? b.requiredDocuments.map(String)
          : existing.requiredDocuments,
        mandatorySkills: Array.isArray(b.mandatorySkills) ? b.mandatorySkills.map(String) : existing.mandatorySkills,
        recommendedSkills: Array.isArray(b.recommendedSkills)
          ? b.recommendedSkills.map(String)
          : existing.recommendedSkills,
        officialUrl: b.officialUrl !== undefined ? String(b.officialUrl).trim() : existing.officialUrl,
        sourceUrl: b.sourceUrl !== undefined ? String(b.sourceUrl).trim() : existing.sourceUrl,
        deadline: b.deadline !== undefined ? (b.deadline ? String(b.deadline).trim() : null) : existing.deadline,
        lastVerifiedDate:
          b.lastVerifiedDate !== undefined
            ? String(b.lastVerifiedDate).trim()
            : new Date().toISOString().slice(0, 10),
        infoStatus:
          b.infoStatus === 'verified_official' || b.infoStatus === 'demo_sample' || b.infoStatus === 'expired'
            ? b.infoStatus
            : existing.infoStatus,
        isActive: b.isActive !== undefined ? Boolean(b.isActive) : existing.isActive,
        updatedByEmail: req.dbUser!.email,
        updatedAt: new Date(),
      })
      .where(eq(opportunities.id, id))
      .returning();

    res.json({ opportunity: updated });
  } catch (error: unknown) {
    console.error('Admin update error:', error);
    res.status(500).json({ error: 'Failed to update record.' });
  }
});

app.delete('/api/admin/opportunities/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid record ID.' });
    return;
  }
  try {
    await db.delete(opportunities).where(eq(opportunities.id, id));
    res.json({ deleted: true });
  } catch (error: unknown) {
    res.status(500).json({ error: 'Failed to delete record.' });
  }
});

app.post('/api/admin/languages', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const code = typeof req.body?.code === 'string' ? req.body.code.trim().toLowerCase().slice(0, 8) : '';
  const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 40) : '';
  const nativeName = typeof req.body?.nativeName === 'string' ? req.body.nativeName.trim().slice(0, 40) : '';
  const speechCode = typeof req.body?.speechCode === 'string' ? req.body.speechCode.trim().slice(0, 12) : `${code}-IN`;
  const status = req.body?.status === 'active' ? 'active' : 'planned_bhashini';

  if (!code || !name || !nativeName) {
    res.status(400).json({ error: 'Code, language name, and native name are required.' });
    return;
  }
  try {
    const [row] = await db
      .insert(supportedLanguages)
      .values({ code, name, nativeName, speechCode, status })
      .onConflictDoUpdate({
        target: supportedLanguages.code,
        set: { name, nativeName, speechCode, status },
      })
      .returning();
    res.status(201).json({ language: row });
  } catch (error: unknown) {
    res.status(500).json({ error: 'Failed to save language.' });
  }
});

app.get('/api/admin/feedback', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const reports = await listFeedbackReports();
    res.json({ reports });
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to fetch feedback.' });
  }
});

app.put('/api/admin/feedback/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const status = req.body?.status === 'resolved' ? 'resolved' : 'open';
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid report ID.' });
    return;
  }
  try {
    const row = await resolveFeedbackReport(id, status);
    res.json({ report: row });
  } catch (error: unknown) {
    res.status(500).json({ error: 'Failed to update report.' });
  }
});

app.post('/api/admin/seed', requireAuth, requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const result = await upsertSeedData();
    res.json(result);
  } catch (error: unknown) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Seed failed.' });
  }
});

// Mount Vite dev middleware or production static files
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`AI Opportunity Navigator server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
