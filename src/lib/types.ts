export type LanguageCode = 'en' | 'te' | 'hi';

export type PersonaType = 'student' | 'farmer' | 'job_seeker' | 'general';

export type CategoryId =
  | 'agriculture'
  | 'education'
  | 'jobs'
  | 'internships'
  | 'skills'
  | 'health'
  | 'housing'
  | 'certificates'
  | 'finance'
  | 'women_child';

export type RecordKind = 'service' | 'opportunity';

export type InfoStatus = 'verified_official' | 'demo_sample' | 'expired';

export type EligibilityStatus =
  | 'ELIGIBLE_NOW'
  | 'MORE_INFO_REQUIRED'
  | 'NOT_CURRENTLY_ELIGIBLE'
  | 'FUTURE_OPPORTUNITY';

export type EducationLevel =
  | 'none'
  | '10th'
  | '12th'
  | 'diploma'
  | 'ug_1'
  | 'ug_2'
  | 'ug_3'
  | 'ug_4'
  | 'graduate'
  | 'postgraduate';

export const EDUCATION_RANK: Record<EducationLevel, number> = {
  none: 0,
  '10th': 1,
  '12th': 2,
  diploma: 3,
  ug_1: 4,
  ug_2: 5,
  ug_3: 6,
  ug_4: 7,
  graduate: 8,
  postgraduate: 9,
};

export const EDUCATION_LABELS: Record<EducationLevel, string> = {
  none: 'Not specified',
  '10th': '10th Pass (SSC)',
  '12th': '12th Pass (Intermediate)',
  diploma: 'Polytechnic / Diploma',
  ug_1: 'Undergraduate — 1st Year (B.Tech / Degree)',
  ug_2: 'Undergraduate — 2nd Year (B.Tech / Degree)',
  ug_3: 'Undergraduate — 3rd Year (B.Tech / Degree)',
  ug_4: 'Undergraduate — Final Year (B.Tech / Degree)',
  graduate: 'Graduate (Degree Completed)',
  postgraduate: 'Postgraduate (PG / M.Tech / MSc)',
};

export const INDIAN_STATES: string[] = [
  'Andhra Pradesh',
  'Telangana',
  'Karnataka',
  'Tamil Nadu',
  'Kerala',
  'Maharashtra',
  'Uttar Pradesh',
  'Bihar',
  'Rajasthan',
  'Gujarat',
  'West Bengal',
  'Odisha',
  'Madhya Pradesh',
  'Punjab',
  'Haryana',
  'Assam',
  'Delhi',
  'Jharkhand',
  'Chhattisgarh',
  'Uttarakhand',
];

export interface EligibilityRules {
  minAge?: number;
  maxAge?: number;
  minEducation?: EducationLevel;
  maxEducation?: EducationLevel;
  allowedEducation?: EducationLevel[];
  maxAnnualIncome?: number; // INR
  allowedOccupations?: string[]; // 'student', 'farmer', 'unemployed', 'salaried', 'self_employed', 'senior_citizen', 'woman_entrepreneur'
  minAcademicScore?: number; // Percentage 0-100
  requireCropInsurance?: boolean;
  mandatorySkills?: string[]; // ONLY official mandatory skills — never set for scholarships unless official
  futureEducationTarget?: EducationLevel; // Allows flagging "Future Opportunity" if user is 1-2 steps below
  genderRequirement?: 'female' | 'any';
  notes?: string;
}

export interface OpportunityRecord {
  id: number;
  slug: string;
  name: string;
  nameTe?: string | null;
  nameHi?: string | null;
  kind: RecordKind;
  category: CategoryId;
  subCategory?: string | null;
  description: string;
  descriptionTe?: string | null;
  descriptionHi?: string | null;
  department: string;
  scope: 'national' | 'state';
  states: string[];
  beneficiaryCategory: string;
  eligibilityRules: EligibilityRules;
  eligibilitySummary: string;
  requiredDocuments: string[];
  mandatorySkills: string[];
  recommendedSkills: string[];
  applicationSteps: string[];
  commonMistakes: string[];
  officialUrl: string;
  sourceUrl: string;
  contactInfo?: string | null;
  deadline?: string | null; // YYYY-MM-DD or null for rolling
  lastVerifiedDate: string; // YYYY-MM-DD
  infoStatus: InfoStatus;
  isActive: boolean;
  updatedByEmail?: string | null;
}

export interface CitizenProfile {
  persona: PersonaType;
  preferredLanguage: LanguageCode;
  fullName: string;
  age: number | null;
  gender: '' | 'female' | 'male' | 'other' | 'prefer_not';
  state: string;
  district: string;
  educationLevel: EducationLevel | '';
  currentCourse: string;
  academicScore: number | null;
  annualIncome: number | null;
  occupation: string;
  landAcres: number | null;
  cropInsured: 'unknown' | 'yes' | 'no';
  technicalSkills: string[];
  nonTechnicalSkills: string[];
  certifications: string[];
  workExperience: string;
  projects: string[];
  careerInterests: string[];
  preferredCategories: CategoryId[];
  consentGiven: boolean;
}

export const EMPTY_PROFILE: CitizenProfile = {
  persona: 'general',
  preferredLanguage: 'en',
  fullName: '',
  age: null,
  gender: '',
  state: '',
  district: '',
  educationLevel: '',
  currentCourse: '',
  academicScore: null,
  annualIncome: null,
  occupation: '',
  landAcres: null,
  cropInsured: 'unknown',
  technicalSkills: [],
  nonTechnicalSkills: [],
  certifications: [],
  workExperience: '',
  projects: [],
  careerInterests: [],
  preferredCategories: [],
  consentGiven: false,
};

export interface EligibilityEvaluation {
  opportunity: OpportunityRecord;
  status: EligibilityStatus;
  satisfiedConditions: string[];
  missingInfo: string[];
  unmetConditions: string[];
  futureConditions: string[];
  explanation: string;
  matchingHighlights: string[];
}

export interface SkillGapItem {
  skill: string;
  status: 'available' | 'needs_improvement' | 'missing_mandatory';
  isMandatory: boolean;
  note: string;
}

export interface SkillGapResult {
  opportunity: OpportunityRecord;
  hasOfficialSkillRequirement: boolean;
  isScholarshipWithoutSkills: boolean;
  availableSkills: string[];
  needsImprovement: string[];
  missingMandatorySkills: string[];
  recommendedMissingSkills: string[];
  missingExperienceNote: string | null;
  items: SkillGapItem[];
  explanation: string;
}

export interface RoadmapStep {
  id: string;
  skillKey: string;
  title: string;
  whyRelevant: string;
  beginnerExplanation: string;
  resources: { label: string; provider: string; url: string; isGovernment: boolean }[];
  projectIdea: string;
  estimatedDuration: string; // Clearly labeled as an estimate
  relatedOpportunitySlugs: string[];
  order: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  language: LanguageCode;
  timestamp: string;
  recognizedFromVoice?: boolean;
  intent?: string;
  category?: CategoryId | 'general';
  followUpQuestions?: string[];
  matchedSlugs?: string[];
  disclaimer?: string;
}

export interface ConversationSummary {
  id: number;
  language: LanguageCode;
  title: string;
  intent: string | null;
  category: string | null;
  messages: ChatMessage[];
  matchedIds: number[];
  createdAt: string;
  updatedAt: string;
}

export interface LanguageConfig {
  id?: number;
  code: string;
  name: string;
  nativeName: string;
  status: 'active' | 'planned_bhashini';
  speechCode: string;
}

export interface FeedbackReport {
  id: number;
  opportunityId: number;
  opportunityName?: string;
  userEmail: string;
  issueNote: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

export interface FarmerAssessmentInput {
  state: string;
  district: string;
  village: string;
  crop: string;
  disasterType: 'heavy_rainfall' | 'flood' | 'drought' | 'cyclone' | 'hailstorm' | 'pest';
  damageDate: string;
  landAcres: string;
  insuredUnderPMFBY: 'yes' | 'no' | 'unsure';
  hasLandDocs: 'yes' | 'no' | 'partial';
}

export interface FarmerAssessmentResult {
  summary: string;
  insurancePath: {
    applicable: boolean;
    title: string;
    detail: string;
    reportingNote: string;
    officialUrl: string;
    officialLabel: string;
  };
  disasterReliefPath: {
    title: string;
    detail: string;
    department: string;
    officialUrl: string;
    officialLabel: string;
  };
  followUpMissing: string[];
  requiredDocuments: string[];
  nextSteps: string[];
  localOffice: string;
  disclaimer: string;
}
