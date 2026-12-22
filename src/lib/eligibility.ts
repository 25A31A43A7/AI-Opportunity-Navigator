import {
  EDUCATION_LABELS,
  EDUCATION_RANK,
  type CitizenProfile,
  type EducationLevel,
  type EligibilityEvaluation,
  type EligibilityStatus,
  type OpportunityRecord,
  type RoadmapStep,
  type SkillGapItem,
  type SkillGapResult,
} from './types';

function normalizeToken(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9+#.\s]/g, '');
}

function getAllUserSkills(profile: CitizenProfile): string[] {
  return [
    ...profile.technicalSkills,
    ...profile.nonTechnicalSkills,
    ...profile.certifications,
  ]
    .map((s) => s.trim())
    .filter(Boolean);
}

export function profileHasSkill(profile: CitizenProfile, targetSkill: string): boolean {
  const target = normalizeToken(targetSkill);
  const userTokens = getAllUserSkills(profile).map(normalizeToken);
  if (userTokens.some((u) => u === target)) return true;

  // Handle direct synonyms only (never fabricate cross-domain mastery)
  const aliases: Record<string, string[]> = {
    'python': ['python3', 'py'],
    'machine learning fundamentals': ['machine learning', 'ml', 'scikit-learn', 'sklearn'],
    'machine learning': ['ml', 'machine learning fundamentals', 'scikit-learn'],
    'data analysis': ['pandas', 'numpy', 'data analytics'],
    'html': ['html5'],
    'css': ['css3'],
    'javascript': ['js', 'ecmascript'],
    'sql': ['postgresql', 'mysql', 'sqlite', 'postgres'],
    'git': ['github', 'version control'],
    'deep learning': ['pytorch', 'tensorflow', 'neural networks'],
    'model evaluation': ['model validation', 'cross-validation', 'ml metrics'],
    'statistics': ['probability', 'applied statistics'],
    'communication': ['public speaking', 'presentation'],
  };

  const accepted = aliases[target] ?? [];
  return userTokens.some((u) => accepted.includes(u));
}

export function calculateProfileCompletion(profile: CitizenProfile): {
  percent: number;
  completedFields: number;
  totalFields: number;
  missingFields: string[];
} {
  const checks: { label: string; ok: boolean }[] = [
    { label: 'Name', ok: Boolean(profile.fullName.trim()) },
    { label: 'State & District', ok: Boolean(profile.state.trim()) },
    { label: 'Age', ok: typeof profile.age === 'number' && profile.age > 0 },
    { label: 'Occupation', ok: Boolean(profile.occupation.trim()) },
    { label: 'Education level', ok: Boolean(profile.educationLevel) },
    {
      label: 'Skills or interests',
      ok: profile.technicalSkills.length > 0 || profile.careerInterests.length > 0,
    },
    {
      label: 'Annual income (for income-linked schemes)',
      ok: profile.annualIncome !== null && profile.annualIncome >= 0,
    },
  ];

  const completedFields = checks.filter((c) => c.ok).length;
  const totalFields = checks.length;
  return {
    percent: Math.round((completedFields / totalFields) * 100),
    completedFields,
    totalFields,
    missingFields: checks.filter((c) => !c.ok).map((c) => c.label),
  };
}

function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function evaluateEligibility(
  profile: CitizenProfile,
  opportunity: OpportunityRecord
): EligibilityEvaluation {
  const rules = opportunity.eligibilityRules ?? {};
  const satisfiedConditions: string[] = [];
  const missingInfo: string[] = [];
  const unmetConditions: string[] = [];
  const futureConditions: string[] = [];
  const matchingHighlights: string[] = [];

  // 1. State vs National scope check
  if (opportunity.scope === 'national') {
    satisfiedConditions.push('Open nationwide across all Indian states and UTs');
  } else {
    if (!profile.state.trim()) {
      missingInfo.push(`State of residence (required: ${opportunity.states.join(', ')})`);
    } else if (
      opportunity.states.some((s) => normalizeToken(s) === normalizeToken(profile.state))
    ) {
      satisfiedConditions.push(`State matches: ${profile.state}`);
      matchingHighlights.push(profile.state);
    } else {
      unmetConditions.push(
        `Limited to residents of ${opportunity.states.join(', ')} (your profile shows ${profile.state})`
      );
    }
  }

  // 2. Age range check
  if (rules.minAge !== undefined || rules.maxAge !== undefined) {
    if (profile.age === null || profile.age <= 0) {
      const rangeText =
        rules.minAge !== undefined && rules.maxAge !== undefined
          ? `${rules.minAge}–${rules.maxAge} years`
          : rules.minAge !== undefined
          ? `${rules.minAge}+ years`
          : `up to ${rules.maxAge} years`;
      missingInfo.push(`Age (eligibility range: ${rangeText})`);
    } else {
      const belowMin = rules.minAge !== undefined && profile.age < rules.minAge;
      const aboveMax = rules.maxAge !== undefined && profile.age > rules.maxAge;
      if (belowMin) {
        if (rules.minAge! - profile.age <= 3) {
          futureConditions.push(
            `Minimum age is ${rules.minAge} years (you are ${profile.age}; eligible in ${rules.minAge! - profile.age} year(s))`
          );
        } else {
          unmetConditions.push(
            `Age must be at least ${rules.minAge} years (your profile shows ${profile.age})`
          );
        }
      } else if (aboveMax) {
        unmetConditions.push(
          `Age must be ${rules.maxAge} years or below (your profile shows ${profile.age})`
        );
      } else {
        satisfiedConditions.push(`Age ${profile.age} is within the eligible range`);
      }
    }
  }

  // 3. Occupation check
  if (rules.allowedOccupations && rules.allowedOccupations.length > 0) {
    if (!profile.occupation.trim()) {
      missingInfo.push(`Occupation (eligible: ${rules.allowedOccupations.join(', ')})`);
    } else {
      const normOcc = normalizeToken(profile.occupation);
      const matched = rules.allowedOccupations.some(
        (o) => normalizeToken(o) === normOcc || normOcc.includes(normalizeToken(o))
      );
      if (matched) {
        satisfiedConditions.push(`Occupation matches: ${profile.occupation}`);
        matchingHighlights.push(profile.occupation);
      } else {
        unmetConditions.push(
          `Targeted for ${rules.allowedOccupations.join(' / ')} (your profile shows ${profile.occupation})`
        );
      }
    }
  }

  // 4. Gender requirement (only where officially mandated, e.g., women & child schemes)
  if (rules.genderRequirement === 'female') {
    if (!profile.gender || profile.gender === 'prefer_not') {
      missingInfo.push('Gender confirmation (scheme applies to women/girl beneficiaries)');
    } else if (profile.gender === 'female') {
      satisfiedConditions.push('Meets beneficiary gender criterion');
    } else {
      unmetConditions.push('Scheme is restricted to women/girl child beneficiaries');
    }
  }

  // 5. Education level check (supports exact list, min, max, and future opportunity target)
  const hasEduRule =
    Boolean(rules.minEducation) ||
    Boolean(rules.maxEducation) ||
    Boolean(rules.allowedEducation && rules.allowedEducation.length > 0);

  if (hasEduRule) {
    if (!profile.educationLevel) {
      missingInfo.push('Current education level');
    } else {
      const userRank = EDUCATION_RANK[profile.educationLevel];
      if (rules.allowedEducation && rules.allowedEducation.length > 0) {
        if (rules.allowedEducation.includes(profile.educationLevel)) {
          satisfiedConditions.push(
            `Education qualifies: ${EDUCATION_LABELS[profile.educationLevel]}`
          );
          matchingHighlights.push(EDUCATION_LABELS[profile.educationLevel]);
        } else {
          const minAllowedRank = Math.min(
            ...rules.allowedEducation.map((e) => EDUCATION_RANK[e])
          );
          const maxAllowedRank = Math.max(
            ...rules.allowedEducation.map((e) => EDUCATION_RANK[e])
          );
          if (userRank < minAllowedRank && minAllowedRank - userRank <= 3) {
            const targetLabel = EDUCATION_LABELS[rules.allowedEducation[0]];
            futureConditions.push(
              `Requires ${targetLabel} (currently ${EDUCATION_LABELS[profile.educationLevel]})`
            );
          } else if (userRank > maxAllowedRank) {
            unmetConditions.push(
              `Intended for earlier academic stage (${rules.allowedEducation.map((e) => EDUCATION_LABELS[e]).join(', ')})`
            );
          } else {
            unmetConditions.push(
              `Education level ${EDUCATION_LABELS[profile.educationLevel]} does not match stated cohort`
            );
          }
        }
      } else {
        let eduOk = true;
        if (rules.minEducation) {
          const minRank = EDUCATION_RANK[rules.minEducation];
          if (userRank < minRank) {
            eduOk = false;
            if (minRank - userRank <= 3) {
              futureConditions.push(
                `Requires ${EDUCATION_LABELS[rules.minEducation]} (currently ${EDUCATION_LABELS[profile.educationLevel]})`
              );
            } else {
              unmetConditions.push(
                `Requires at least ${EDUCATION_LABELS[rules.minEducation]} (currently ${EDUCATION_LABELS[profile.educationLevel]})`
              );
            }
          }
        }
        if (rules.maxEducation) {
          const maxRank = EDUCATION_RANK[rules.maxEducation];
          if (userRank > maxRank) {
            eduOk = false;
            unmetConditions.push(
              `Open up to ${EDUCATION_LABELS[rules.maxEducation]} (currently ${EDUCATION_LABELS[profile.educationLevel]})`
            );
          }
        }
        if (eduOk) {
          satisfiedConditions.push(
            `Education qualifies: ${EDUCATION_LABELS[profile.educationLevel]}`
          );
          matchingHighlights.push(EDUCATION_LABELS[profile.educationLevel]);
        }
      }
    }
  }

  // 6. Family annual income check
  if (rules.maxAnnualIncome !== undefined) {
    if (profile.annualIncome === null) {
      missingInfo.push(
        `Annual family income (official ceiling: ${formatINR(rules.maxAnnualIncome)})`
      );
    } else if (profile.annualIncome <= rules.maxAnnualIncome) {
      satisfiedConditions.push(
        `Annual income (${formatINR(profile.annualIncome)}) is within ${formatINR(rules.maxAnnualIncome)} limit`
      );
    } else {
      unmetConditions.push(
        `Annual income (${formatINR(profile.annualIncome)}) exceeds the ${formatINR(rules.maxAnnualIncome)} ceiling`
      );
    }
  }

  // 7. Academic score check
  if (rules.minAcademicScore !== undefined) {
    if (profile.academicScore === null) {
      missingInfo.push(`Academic percentage / score (minimum: ${rules.minAcademicScore}%)`);
    } else if (profile.academicScore >= rules.minAcademicScore) {
      satisfiedConditions.push(
        `Academic score (${profile.academicScore}%) meets minimum ${rules.minAcademicScore}%`
      );
    } else {
      unmetConditions.push(
        `Academic score (${profile.academicScore}%) is below required ${rules.minAcademicScore}%`
      );
    }
  }

  // 8. Crop insurance prerequisite check
  if (rules.requireCropInsurance) {
    if (profile.cropInsured === 'unknown') {
      missingInfo.push('Crop insurance enrollment status (PMFBY)');
    } else if (profile.cropInsured === 'yes') {
      satisfiedConditions.push('Enrolled in crop insurance');
    } else {
      unmetConditions.push(
        'Crop insurance claim requires active PMFBY policy enrollment (check State Disaster Relief instead)'
      );
    }
  }

  // 9. Official mandatory skills check (ONLY if rules.mandatorySkills is populated)
  if (rules.mandatorySkills && rules.mandatorySkills.length > 0) {
    const userSkills = getAllUserSkills(profile);
    if (userSkills.length === 0) {
      missingInfo.push(
        `Mandatory technical/functional skill(s): ${rules.mandatorySkills.join(', ')}`
      );
    } else {
      const missingMand = rules.mandatorySkills.filter(
        (skill) => !profileHasSkill(profile, skill)
      );
      if (missingMand.length === 0) {
        satisfiedConditions.push(
          `Has all mandatory skill(s): ${rules.mandatorySkills.join(', ')}`
        );
        matchingHighlights.push(...rules.mandatorySkills);
      } else {
        // Missing a mandatory skill makes this a Future Opportunity rather than ineligible forever
        futureConditions.push(
          `Missing mandatory skill(s): ${missingMand.join(', ')}`
        );
      }
    }
  }

  // Determine strict rule-based classification (never based on similarity score alone!)
  let status: EligibilityStatus;
  if (unmetConditions.length > 0) {
    status = 'NOT_CURRENTLY_ELIGIBLE';
  } else if (futureConditions.length > 0) {
    status = 'FUTURE_OPPORTUNITY';
  } else if (missingInfo.length > 0) {
    status = 'MORE_INFO_REQUIRED';
  } else {
    status = 'ELIGIBLE_NOW';
  }

  // Build transparent plain-language explanation
  let explanation = '';
  if (status === 'ELIGIBLE_NOW') {
    explanation =
      satisfiedConditions.length > 0
        ? `Your profile meets all recorded mandatory conditions (${satisfiedConditions.slice(0, 2).join('; ')}). Confirm latest notification on the official portal before applying.`
        : 'Open to eligible citizens based on recorded criteria. Check official portal guidelines before applying.';
  } else if (status === 'MORE_INFO_REQUIRED') {
    explanation = `We cannot determine eligibility yet because the following information is missing: ${missingInfo.join('; ')}.`;
  } else if (status === 'FUTURE_OPPORTUNITY') {
    explanation = `You may qualify after completing: ${futureConditions.join('; ')}.`;
  } else {
    const positivePrefix =
      satisfiedConditions.length > 0
        ? `You meet ${satisfiedConditions[0].toLowerCase()}, but `
        : '';
    explanation = `${positivePrefix}${unmetConditions[0]}.`;
  }

  return {
    opportunity,
    status,
    satisfiedConditions,
    missingInfo,
    unmetConditions,
    futureConditions,
    explanation,
    matchingHighlights: Array.from(new Set(matchingHighlights)),
  };
}

export function analyzeSkillGap(
  profile: CitizenProfile,
  opportunity: OpportunityRecord
): SkillGapResult {
  const mandatory = opportunity.mandatorySkills ?? [];
  const recommended = opportunity.recommendedSkills ?? [];
  const isScholarshipWithoutSkills =
    opportunity.category === 'education' && mandatory.length === 0 && recommended.length === 0;

  if (mandatory.length === 0 && recommended.length === 0) {
    return {
      opportunity,
      hasOfficialSkillRequirement: false,
      isScholarshipWithoutSkills,
      availableSkills: [],
      needsImprovement: [],
      missingMandatorySkills: [],
      recommendedMissingSkills: [],
      missingExperienceNote: null,
      items: [],
      explanation: isScholarshipWithoutSkills
        ? 'This scholarship or education assistance scheme does not list any official technical skill prerequisites. Learning extra skills will not change your official scholarship eligibility.'
        : 'No mandatory or recommended technical skills are listed for this service or scheme. Focus on official eligibility documents and deadlines.',
    };
  }

  const items: SkillGapItem[] = [];
  const availableSkills: string[] = [];
  const missingMandatorySkills: string[] = [];
  const recommendedMissingSkills: string[] = [];

  for (const skill of mandatory) {
    if (profileHasSkill(profile, skill)) {
      availableSkills.push(skill);
      items.push({
        skill,
        status: 'available',
        isMandatory: true,
        note: 'Mandatory official requirement — present in your profile.',
      });
    } else {
      missingMandatorySkills.push(skill);
      items.push({
        skill,
        status: 'missing_mandatory',
        isMandatory: true,
        note: 'Mandatory official skill requirement — not yet listed in your profile.',
      });
    }
  }

  for (const skill of recommended) {
    if (mandatory.some((m) => normalizeToken(m) === normalizeToken(skill))) {
      continue;
    }
    if (profileHasSkill(profile, skill)) {
      availableSkills.push(skill);
      items.push({
        skill,
        status: 'available',
        isMandatory: false,
        note: 'Recommended strengthening skill — already available.',
      });
    } else {
      recommendedMissingSkills.push(skill);
      items.push({
        skill,
        status: 'needs_improvement',
        isMandatory: false,
        note: 'Recommended to strengthen your application (not a strict eligibility blocker).',
      });
    }
  }

  const hasProjects = profile.projects.length > 0;
  const missingExperienceNote =
    !hasProjects && (opportunity.category === 'internships' || opportunity.category === 'jobs')
      ? 'Practical project experience is recommended to strengthen your portfolio for selection.'
      : null;

  let explanation = '';
  if (missingMandatorySkills.length > 0) {
    explanation = `Missing mandatory skill requirement(s): ${missingMandatorySkills.join(', ')}.`;
    if (recommendedMissingSkills.length > 0) {
      explanation += ` Building ${recommendedMissingSkills.join(', ')} is also recommended to strengthen your profile.`;
    }
  } else if (recommendedMissingSkills.length > 0) {
    explanation = `Your current profile meets the recorded mandatory skill criteria for this opportunity. However, improving ${recommendedMissingSkills.join(', ')}${missingExperienceNote ? ' and completing a practical project' : ''} could strengthen your profile.`;
  } else {
    explanation =
      'Your profile lists all recorded mandatory and recommended skills for this opportunity.';
  }

  return {
    opportunity,
    hasOfficialSkillRequirement: mandatory.length > 0,
    isScholarshipWithoutSkills,
    availableSkills,
    needsImprovement: recommendedMissingSkills,
    missingMandatorySkills,
    recommendedMissingSkills,
    missingExperienceNote,
    items,
    explanation,
  };
}

interface SkillGuideEntry {
  title: string;
  whyRelevant: string;
  beginnerExplanation: string;
  projectIdea: string;
  estimatedDuration: string;
  resources: { label: string; provider: string; url: string; isGovernment: boolean }[];
}

const SKILL_GUIDE_LIBRARY: Record<string, SkillGuideEntry> = {
  'machine learning fundamentals': {
    title: 'Machine Learning Fundamentals',
    whyRelevant: 'Forms the foundation for AI/ML internships, data science roles, and research fellowships.',
    beginnerExplanation:
      'Learn how computers spot patterns in labeled and unlabeled data using regression, classification, and clustering.',
    projectIdea: 'Build a district crop-yield prediction notebook using open government agriculture CSV datasets.',
    estimatedDuration: 'Estimate: 3–4 weeks (6–8 hrs/week)',
    resources: [
      {
        label: 'Introduction to Machine Learning (NPTEL)',
        provider: 'SWAYAM / IIT Madras',
        url: 'https://swayam.gov.in',
        isGovernment: true,
      },
      {
        label: 'IndiaAI Learn & Fellowship Hub',
        provider: 'MeitY — IndiaAI',
        url: 'https://indiaai.gov.in',
        isGovernment: true,
      },
    ],
  },
  'model evaluation': {
    title: 'Model Evaluation & Validation',
    whyRelevant: 'Helps you prove that an ML model works reliably on unseen real-world data instead of memorizing examples.',
    beginnerExplanation:
      'Understand train/test splits, accuracy, precision, recall, F1 score, and confusion matrices.',
    projectIdea: 'Evaluate a classification model on imbalanced public health records and document trade-offs.',
    estimatedDuration: 'Estimate: 1–2 weeks (4–5 hrs/week)',
    resources: [
      {
        label: 'Foundations of Data Science & AI',
        provider: 'SWAYAM',
        url: 'https://swayam.gov.in',
        isGovernment: true,
      },
      {
        label: 'scikit-learn Model Evaluation Guide',
        provider: 'Open Documentation',
        url: 'https://scikit-learn.org/stable/modules/model_evaluation.html',
        isGovernment: false,
      },
    ],
  },
  'data analysis': {
    title: 'Data Analysis with Pandas & NumPy',
    whyRelevant: 'Essential for cleaning real-world spreadsheets, census data, and research datasets.',
    beginnerExplanation:
      'Load CSV files, handle missing values, group records, and plot summary charts with Python libraries.',
    projectIdea: 'Analyze state scholarship disbursement trends from Open Government Data (data.gov.in).',
    estimatedDuration: 'Estimate: 2–3 weeks (5 hrs/week)',
    resources: [
      {
        label: 'Open Government Data Platform',
        provider: 'NIC India',
        url: 'https://data.gov.in',
        isGovernment: true,
      },
      {
        label: 'Data Analytics Courses',
        provider: 'Skill India Digital Hub',
        url: 'https://www.skillindiadigital.gov.in',
        isGovernment: true,
      },
    ],
  },
  'sql': {
    title: 'SQL & Relational Databases',
    whyRelevant: 'Required in government digital infrastructure, data engineering, and software internships.',
    beginnerExplanation:
      'Write SELECT, JOIN, GROUP BY, and filtering queries to retrieve structured information accurately.',
    projectIdea: 'Design a simple citizen service catalog schema in PostgreSQL and write eligibility filter queries.',
    estimatedDuration: 'Estimate: 2 weeks (5 hrs/week)',
    resources: [
      {
        label: 'Database Management Systems',
        provider: 'SWAYAM / NPTEL',
        url: 'https://swayam.gov.in',
        isGovernment: true,
      },
      {
        label: 'Skill India Digital Hub',
        provider: 'MSDE',
        url: 'https://www.skillindiadigital.gov.in',
        isGovernment: true,
      },
    ],
  },
  'git': {
    title: 'Git & Collaborative Version Control',
    whyRelevant: 'Used across nearly all technical internships to track code changes and submit work cleanly.',
    beginnerExplanation:
      'Learn repositories, commits, branches, pull requests, and clear README documentation.',
    projectIdea: 'Publish one clean Python mini-project with a README, setup steps, and sample output screenshots.',
    estimatedDuration: 'Estimate: 1 week (3–4 hrs)',
    resources: [
      {
        label: 'FutureSkills Prime Digital Modules',
        provider: 'MeitY / NASSCOM',
        url: 'https://www.futureskillsprime.in',
        isGovernment: true,
      },
    ],
  },
  'statistics': {
    title: 'Applied Statistics & Probability',
    whyRelevant: 'Helps interpret data distributions, uncertainty, and hypothesis tests behind AI models.',
    beginnerExplanation:
      'Review mean, median, variance, normal distribution, correlation, and basic probability.',
    projectIdea: 'Compute descriptive statistics and visualize rainfall variance across districts.',
    estimatedDuration: 'Estimate: 2 weeks (4–5 hrs/week)',
    resources: [
      {
        label: 'Probability and Statistics (NPTEL)',
        provider: 'SWAYAM',
        url: 'https://swayam.gov.in',
        isGovernment: true,
      },
    ],
  },
  'communication': {
    title: 'Professional Communication & Resume Clarity',
    whyRelevant: 'Improves interview readiness and helps present project outcomes clearly.',
    beginnerExplanation:
      'Practice summarizing your project problem, approach, and result in 60 seconds.',
    projectIdea: 'Write a concise one-page CV highlighting verified coursework and 1–2 practical projects.',
    estimatedDuration: 'Estimate: 1 week (2–3 hrs)',
    resources: [
      {
        label: 'Soft Skills & Career Prep',
        provider: 'National Career Service (NCS)',
        url: 'https://www.ncs.gov.in',
        isGovernment: true,
      },
    ],
  },
  'python': {
    title: 'Python Programming Core',
    whyRelevant: 'Primary language for AI/ML, automation, and digital governance tools.',
    beginnerExplanation: 'Practice functions, lists, dictionaries, file handling, and clean error handling.',
    projectIdea: 'Build a CLI tool that reads a CSV of deadlines and lists upcoming applications.',
    estimatedDuration: 'Estimate: 3 weeks (5 hrs/week)',
    resources: [
      {
        label: 'Programming in Python',
        provider: 'SWAYAM / NPTEL',
        url: 'https://swayam.gov.in',
        isGovernment: true,
      },
    ],
  },
};

export function generateLearningRoadmap(
  profile: CitizenProfile,
  opportunities: OpportunityRecord[]
): RoadmapStep[] {
  const skillToOpps = new Map<string, { label: string; slugs: Set<string>; isMandatory: boolean }>();

  for (const opp of opportunities) {
    // Skip scholarships without skill requirements (never suggest skills for scholarships!)
    const gap = analyzeSkillGap(profile, opp);
    if (!gap.hasOfficialSkillRequirement && gap.recommendedMissingSkills.length === 0) {
      continue;
    }

    for (const missing of gap.missingMandatorySkills) {
      const key = normalizeToken(missing);
      const entry = skillToOpps.get(key) ?? {
        label: missing,
        slugs: new Set<string>(),
        isMandatory: true,
      };
      entry.isMandatory = true;
      entry.slugs.add(opp.slug);
      skillToOpps.set(key, entry);
    }

    for (const rec of gap.recommendedMissingSkills) {
      const key = normalizeToken(rec);
      const entry = skillToOpps.get(key) ?? {
        label: rec,
        slugs: new Set<string>(),
        isMandatory: false,
      };
      entry.slugs.add(opp.slug);
      skillToOpps.set(key, entry);
    }
  }

  // Sort mandatory first, then by number of unlocked opportunities
  const sorted = Array.from(skillToOpps.entries()).sort((a, b) => {
    if (a[1].isMandatory !== b[1].isMandatory) return a[1].isMandatory ? -1 : 1;
    return b[1].slugs.size - a[1].slugs.size;
  });

  const steps: RoadmapStep[] = sorted.slice(0, 6).map(([key, meta], index) => {
    const template = SKILL_GUIDE_LIBRARY[key];
    return {
      id: `step-${key.replace(/\s+/g, '-')}`,
      skillKey: key,
      title: template?.title ?? meta.label,
      whyRelevant:
        template?.whyRelevant ??
        `Builds capability directly linked to ${meta.slugs.size} matched opportunity record(s).`,
      beginnerExplanation:
        template?.beginnerExplanation ??
        `Start with foundational concepts and practice small guided exercises in ${meta.label}.`,
      resources:
        template?.resources ?? [
          {
            label: 'Skill India Digital Hub',
            provider: 'MSDE',
            url: 'https://www.skillindiadigital.gov.in',
            isGovernment: true,
          },
          {
            label: 'SWAYAM Free Online Courses',
            provider: 'Ministry of Education',
            url: 'https://swayam.gov.in',
            isGovernment: true,
          },
        ],
      projectIdea:
        template?.projectIdea ??
        `Complete a small practical mini-project applying ${meta.label} to a local civic or student problem.`,
      estimatedDuration: template?.estimatedDuration ?? 'Estimate: 2 weeks (4–6 hrs/week)',
      relatedOpportunitySlugs: Array.from(meta.slugs),
      order: index + 1,
    };
  });

  // Always offer a practical portfolio project milestone if student has no projects yet
  if (
    profile.projects.length === 0 &&
    opportunities.some((o) => o.category === 'internships' || o.category === 'jobs')
  ) {
    steps.push({
      id: 'step-practical-portfolio-project',
      skillKey: 'practical-project',
      title: 'Build & Document a Practical Project',
      whyRelevant:
        'Internship reviewers often look for demonstrated problem-solving beyond classroom coursework.',
      beginnerExplanation:
        'Combine your existing skills with one newly learned concept to solve a focused, real problem and explain your results clearly.',
      resources: [
        {
          label: 'IndiaAI Use Cases & Open Datasets',
          provider: 'MeitY',
          url: 'https://indiaai.gov.in',
          isGovernment: true,
        },
        {
          label: 'Open Government Data (India)',
          provider: 'NIC',
          url: 'https://data.gov.in',
          isGovernment: true,
        },
      ],
      projectIdea:
        'Publish a working prototype (e.g., crop advisory lookup or scholarship tracker) with clean documentation before applying.',
      estimatedDuration: 'Estimate: 2–3 weeks (self-paced)',
      relatedOpportunitySlugs: opportunities
        .filter((o) => o.category === 'internships' || o.category === 'jobs')
        .slice(0, 3)
        .map((o) => o.slug),
      order: steps.length + 1,
    });
  }

  return steps;
}
