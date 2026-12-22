import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  conversations,
  feedbackReports,
  opportunities,
  profiles,
  roadmapProgress,
  savedItems,
  supportedLanguages,
  users,
} from './schema.ts';
import { SEED_LANGUAGES, SEED_OPPORTUNITIES } from './seedData.ts';
import type { ChatMessage, CitizenProfile, OpportunityRecord } from '../lib/types.ts';

export const ADMIN_EMAIL_ALLOWLIST = new Set<string>(['adityainguva77@gmail.com']);

function mapOpportunityRow(row: typeof opportunities.$inferSelect): OpportunityRecord {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    nameTe: row.nameTe,
    nameHi: row.nameHi,
    kind: row.kind === 'opportunity' ? 'opportunity' : 'service',
    category: row.category as OpportunityRecord['category'],
    subCategory: row.subCategory,
    description: row.description,
    descriptionTe: row.descriptionTe,
    descriptionHi: row.descriptionHi,
    department: row.department,
    scope: row.scope === 'state' ? 'state' : 'national',
    states: Array.isArray(row.states) ? row.states : [],
    beneficiaryCategory: row.beneficiaryCategory,
    eligibilityRules: row.eligibilityRules ?? {},
    eligibilitySummary: row.eligibilitySummary,
    requiredDocuments: Array.isArray(row.requiredDocuments) ? row.requiredDocuments : [],
    mandatorySkills: Array.isArray(row.mandatorySkills) ? row.mandatorySkills : [],
    recommendedSkills: Array.isArray(row.recommendedSkills) ? row.recommendedSkills : [],
    applicationSteps: Array.isArray(row.applicationSteps) ? row.applicationSteps : [],
    commonMistakes: Array.isArray(row.commonMistakes) ? row.commonMistakes : [],
    officialUrl: row.officialUrl,
    sourceUrl: row.sourceUrl,
    contactInfo: row.contactInfo,
    deadline: row.deadline,
    lastVerifiedDate: row.lastVerifiedDate,
    infoStatus:
      row.infoStatus === 'verified_official'
        ? 'verified_official'
        : row.infoStatus === 'expired'
        ? 'expired'
        : 'demo_sample',
    isActive: row.isActive,
    updatedByEmail: row.updatedByEmail,
  };
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string,
  allowAdminElevation = true
) {
  try {
    const isInitialAdmin = allowAdminElevation && ADMIN_EMAIL_ALLOWLIST.has(email.toLowerCase());
    const [existing] = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (existing) {
      const nextRole = isInitialAdmin ? 'admin' : existing.role;
      const [updated] = await db
        .update(users)
        .set({ email, displayName: displayName ?? existing.displayName, role: nextRole })
        .where(eq(users.uid, uid))
        .returning();
      return updated;
    }

    const [created] = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName ?? null,
        role: isInitialAdmin ? 'admin' : 'citizen',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, displayName: displayName ?? null },
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Unable to verify user account right now.', { cause: error });
  }
}

export async function listOpportunities(options: {
  includeInactive?: boolean;
  category?: string;
  kind?: string;
  search?: string;
  state?: string;
} = {}): Promise<OpportunityRecord[]> {
  try {
    const rows = await db
      .select()
      .from(opportunities)
      .orderBy(desc(opportunities.lastVerifiedDate), opportunities.name);

    return rows
      .filter((row) => {
        if (!options.includeInactive && !row.isActive) return false;
        if (options.category && options.category !== 'all' && row.category !== options.category) {
          return false;
        }
        if (options.kind && options.kind !== 'all' && row.kind !== options.kind) {
          return false;
        }
        if (options.state && options.state !== 'all') {
          if (
            row.scope === 'state' &&
            Array.isArray(row.states) &&
            !row.states.some((s) => s.toLowerCase() === options.state!.toLowerCase())
          ) {
            return false;
          }
        }
        if (options.search && options.search.trim()) {
          const q = options.search.trim().toLowerCase();
          const haystack = [
            row.name,
            row.nameTe ?? '',
            row.nameHi ?? '',
            row.description,
            row.department,
            row.beneficiaryCategory,
            row.subCategory ?? '',
            row.category,
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .map(mapOpportunityRow);
  } catch (error) {
    console.error('Failed to list opportunities:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getOpportunityById(id: number): Promise<OpportunityRecord | null> {
  try {
    const [row] = await db.select().from(opportunities).where(eq(opportunities.id, id)).limit(1);
    return row ? mapOpportunityRow(row) : null;
  } catch (error) {
    console.error('Failed to fetch opportunity by id:', error);
    throw new Error('Database query failed.', { cause: error });
  }
}

export async function upsertSeedData(): Promise<{ opportunitiesSeeded: number; languagesSeeded: number }> {
  try {
    let opportunitiesSeeded = 0;
    for (const item of SEED_OPPORTUNITIES) {
      await db
        .insert(opportunities)
        .values({
          slug: item.slug,
          name: item.name,
          nameTe: item.nameTe ?? null,
          nameHi: item.nameHi ?? null,
          kind: item.kind,
          category: item.category,
          subCategory: item.subCategory,
          description: item.description,
          descriptionTe: item.descriptionTe ?? null,
          descriptionHi: item.descriptionHi ?? null,
          department: item.department,
          scope: item.scope,
          states: item.states,
          beneficiaryCategory: item.beneficiaryCategory,
          eligibilityRules: item.eligibilityRules,
          eligibilitySummary: item.eligibilitySummary,
          requiredDocuments: item.requiredDocuments,
          mandatorySkills: item.mandatorySkills,
          recommendedSkills: item.recommendedSkills,
          applicationSteps: item.applicationSteps,
          commonMistakes: item.commonMistakes,
          officialUrl: item.officialUrl,
          sourceUrl: item.sourceUrl,
          contactInfo: item.contactInfo,
          deadline: item.deadline,
          lastVerifiedDate: item.lastVerifiedDate,
          infoStatus: item.infoStatus,
          isActive: true,
          updatedByEmail: 'system-seed',
        })
        .onConflictDoNothing({ target: opportunities.slug });
      opportunitiesSeeded += 1;
    }

    let languagesSeeded = 0;
    for (const lang of SEED_LANGUAGES) {
      await db
        .insert(supportedLanguages)
        .values(lang)
        .onConflictDoNothing({ target: supportedLanguages.code });
      languagesSeeded += 1;
    }

    return { opportunitiesSeeded, languagesSeeded };
  } catch (error) {
    console.error('Seed failed:', error);
    throw new Error('Failed to initialize demonstration records.', { cause: error });
  }
}

export async function listLanguages() {
  try {
    return await db.select().from(supportedLanguages).orderBy(supportedLanguages.id);
  } catch (error) {
    console.error('Failed to list languages:', error);
    throw new Error('Database query failed.', { cause: error });
  }
}

export async function getUserBundle(userId: number) {
  try {
    const [profileRow] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.userId, userId))
      .limit(1);

    const savedRows = await db
      .select({ opportunityId: savedItems.opportunityId })
      .from(savedItems)
      .where(eq(savedItems.userId, userId));

    const progressRows = await db
      .select({ stepId: roadmapProgress.stepId, completed: roadmapProgress.completed })
      .from(roadmapProgress)
      .where(eq(roadmapProgress.userId, userId));

    const convoRows = await db
      .select()
      .from(conversations)
      .where(eq(conversations.userId, userId))
      .orderBy(desc(conversations.updatedAt))
      .limit(12);

    const progressMap: Record<string, boolean> = {};
    for (const p of progressRows) {
      progressMap[p.stepId] = p.completed;
    }

    const profile: CitizenProfile | null = profileRow
      ? {
          persona: (profileRow.persona as CitizenProfile['persona']) || 'general',
          preferredLanguage: (profileRow.preferredLanguage as CitizenProfile['preferredLanguage']) || 'en',
          fullName: profileRow.fullName,
          age: profileRow.age,
          gender: (profileRow.gender as CitizenProfile['gender']) || '',
          state: profileRow.state,
          district: profileRow.district,
          educationLevel: (profileRow.educationLevel as CitizenProfile['educationLevel']) || '',
          currentCourse: profileRow.currentCourse,
          academicScore: profileRow.academicScore,
          annualIncome: profileRow.annualIncome,
          occupation: profileRow.occupation,
          landAcres: profileRow.landAcres ? Number(profileRow.landAcres) : null,
          cropInsured: (profileRow.cropInsured as CitizenProfile['cropInsured']) || 'unknown',
          technicalSkills: Array.isArray(profileRow.technicalSkills) ? profileRow.technicalSkills : [],
          nonTechnicalSkills: Array.isArray(profileRow.nonTechnicalSkills) ? profileRow.nonTechnicalSkills : [],
          certifications: Array.isArray(profileRow.certifications) ? profileRow.certifications : [],
          workExperience: profileRow.workExperience,
          projects: Array.isArray(profileRow.projects) ? profileRow.projects : [],
          careerInterests: Array.isArray(profileRow.careerInterests) ? profileRow.careerInterests : [],
          preferredCategories: (Array.isArray(profileRow.preferredCategories)
            ? profileRow.preferredCategories
            : []) as CitizenProfile['preferredCategories'],
          consentGiven: profileRow.consentGiven,
        }
      : null;

    return {
      profile,
      savedIds: savedRows.map((s) => s.opportunityId),
      roadmapProgress: progressMap,
      conversations: convoRows.map((c) => ({
        id: c.id,
        language: c.language,
        title: c.title,
        intent: c.intent,
        category: c.category,
        messages: Array.isArray(c.messages) ? c.messages : [],
        matchedIds: Array.isArray(c.matchedIds) ? c.matchedIds : [],
        createdAt: c.createdAt.toISOString(),
        updatedAt: c.updatedAt.toISOString(),
      })),
    };
  } catch (error) {
    console.error('Failed to load user bundle:', error);
    throw new Error('Failed to load account data.', { cause: error });
  }
}

export async function saveUserProfile(userId: number, data: CitizenProfile) {
  try {
    const payload = {
      userId,
      persona: data.persona,
      preferredLanguage: data.preferredLanguage,
      fullName: data.fullName.slice(0, 120),
      age: data.age !== null && Number.isFinite(data.age) ? Math.max(0, Math.min(120, Math.round(data.age))) : null,
      gender: data.gender,
      state: data.state.slice(0, 80),
      district: data.district.slice(0, 80),
      educationLevel: data.educationLevel,
      currentCourse: data.currentCourse.slice(0, 120),
      academicScore:
        data.academicScore !== null && Number.isFinite(data.academicScore)
          ? Math.max(0, Math.min(100, Math.round(data.academicScore)))
          : null,
      annualIncome:
        data.annualIncome !== null && Number.isFinite(data.annualIncome)
          ? Math.max(0, Math.round(data.annualIncome))
          : null,
      occupation: data.occupation.slice(0, 80),
      landAcres: data.landAcres !== null && Number.isFinite(data.landAcres) ? String(data.landAcres) : null,
      cropInsured: data.cropInsured,
      technicalSkills: data.technicalSkills.slice(0, 30),
      nonTechnicalSkills: data.nonTechnicalSkills.slice(0, 30),
      certifications: data.certifications.slice(0, 20),
      workExperience: data.workExperience.slice(0, 400),
      projects: data.projects.slice(0, 20),
      careerInterests: data.careerInterests.slice(0, 20),
      preferredCategories: data.preferredCategories.slice(0, 10),
      consentGiven: Boolean(data.consentGiven),
      updatedAt: new Date(),
    };

    const [saved] = await db
      .insert(profiles)
      .values(payload)
      .onConflictDoUpdate({
        target: profiles.userId,
        set: {
          persona: payload.persona,
          preferredLanguage: payload.preferredLanguage,
          fullName: payload.fullName,
          age: payload.age,
          gender: payload.gender,
          state: payload.state,
          district: payload.district,
          educationLevel: payload.educationLevel,
          currentCourse: payload.currentCourse,
          academicScore: payload.academicScore,
          annualIncome: payload.annualIncome,
          occupation: payload.occupation,
          landAcres: payload.landAcres,
          cropInsured: payload.cropInsured,
          technicalSkills: payload.technicalSkills,
          nonTechnicalSkills: payload.nonTechnicalSkills,
          certifications: payload.certifications,
          workExperience: payload.workExperience,
          projects: payload.projects,
          careerInterests: payload.careerInterests,
          preferredCategories: payload.preferredCategories,
          consentGiven: payload.consentGiven,
          updatedAt: payload.updatedAt,
        },
      })
      .returning();
    return saved;
  } catch (error) {
    console.error('Failed to save profile:', error);
    throw new Error('Could not save profile.', { cause: error });
  }
}

export async function toggleSavedItem(userId: number, opportunityId: number, save: boolean) {
  try {
    if (save) {
      await db
        .insert(savedItems)
        .values({ userId, opportunityId })
        .onConflictDoNothing({ target: [savedItems.userId, savedItems.opportunityId] });
    } else {
      await db
        .delete(savedItems)
        .where(and(eq(savedItems.userId, userId), eq(savedItems.opportunityId, opportunityId)));
    }
  } catch (error) {
    console.error('Failed to update saved item:', error);
    throw new Error('Could not update saved opportunity.', { cause: error });
  }
}

export async function upsertRoadmapStep(userId: number, stepId: string, completed: boolean) {
  try {
    await db
      .insert(roadmapProgress)
      .values({ userId, stepId, completed, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: [roadmapProgress.userId, roadmapProgress.stepId],
        set: { completed, updatedAt: new Date() },
      });
  } catch (error) {
    console.error('Failed to update roadmap step:', error);
    throw new Error('Could not update roadmap progress.', { cause: error });
  }
}

export async function saveConversation(params: {
  userId: number;
  language: string;
  title: string;
  intent: string;
  category: string;
  messages: ChatMessage[];
  matchedIds: number[];
}) {
  try {
    const [row] = await db
      .insert(conversations)
      .values({
        userId: params.userId,
        language: params.language,
        title: params.title.slice(0, 120),
        intent: params.intent,
        category: params.category,
        messages: params.messages.slice(-24),
        matchedIds: params.matchedIds.slice(0, 12),
        updatedAt: new Date(),
      })
      .returning();
    return row;
  } catch (error) {
    console.error('Failed to save conversation:', error);
    return null;
  }
}

export async function deleteConversation(userId: number, conversationId: number) {
  try {
    await db
      .delete(conversations)
      .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)));
  } catch (error) {
    console.error('Failed to delete conversation:', error);
    throw new Error('Could not delete conversation.', { cause: error });
  }
}

export async function createFeedbackReport(opportunityId: number, userEmail: string, issueNote: string) {
  try {
    const [row] = await db
      .insert(feedbackReports)
      .values({
        opportunityId,
        userEmail: userEmail.slice(0, 120),
        issueNote: issueNote.slice(0, 1000),
        status: 'open',
      })
      .returning();
    return row;
  } catch (error) {
    console.error('Failed to submit feedback:', error);
    throw new Error('Could not submit report.', { cause: error });
  }
}

export async function listFeedbackReports() {
  try {
    return await db
      .select({
        id: feedbackReports.id,
        opportunityId: feedbackReports.opportunityId,
        opportunityName: opportunities.name,
        userEmail: feedbackReports.userEmail,
        issueNote: feedbackReports.issueNote,
        status: feedbackReports.status,
        createdAt: feedbackReports.createdAt,
      })
      .from(feedbackReports)
      .innerJoin(opportunities, eq(feedbackReports.opportunityId, opportunities.id))
      .orderBy(desc(feedbackReports.createdAt));
  } catch (error) {
    console.error('Failed to list feedback reports:', error);
    throw new Error('Could not load feedback queue.', { cause: error });
  }
}

export async function resolveFeedbackReport(id: number, status: 'open' | 'resolved') {
  try {
    const [row] = await db
      .update(feedbackReports)
      .set({ status })
      .where(eq(feedbackReports.id, id))
      .returning();
    return row;
  } catch (error) {
    console.error('Failed to update feedback report:', error);
    throw new Error('Could not update report status.', { cause: error });
  }
}
