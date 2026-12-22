import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeSkillGap,
  calculateProfileCompletion,
  evaluateEligibility,
  generateLearningRoadmap,
} from './eligibility';
import { EMPTY_PROFILE, type CitizenProfile, type OpportunityRecord } from './types';

const scholarshipRecord: OpportunityRecord = {
  id: 1,
  slug: 'nsp-post-matric-sample',
  name: 'Post-Matric Scholarship (Demo)',
  kind: 'opportunity',
  category: 'education',
  description: 'Income-based higher education scholarship.',
  department: 'Ministry of Social Justice & Empowerment',
  scope: 'national',
  states: [],
  beneficiaryCategory: 'Students',
  eligibilityRules: {
    minEducation: '12th',
    maxAnnualIncome: 250000,
    allowedOccupations: ['student'],
    minAcademicScore: 50,
  },
  eligibilitySummary: 'Students with annual income up to ₹2.5L.',
  requiredDocuments: ['Income certificate', 'Marksheet'],
  mandatorySkills: [],
  recommendedSkills: [],
  applicationSteps: ['Register on NSP'],
  commonMistakes: [],
  officialUrl: 'https://scholarships.gov.in',
  sourceUrl: 'https://scholarships.gov.in',
  lastVerifiedDate: '2026-10-15',
  infoStatus: 'demo_sample',
  isActive: true,
};

const aiInternshipRecord: OpportunityRecord = {
  id: 2,
  slug: 'indiaai-student-internship-demo',
  name: 'AI & Data Science Student Internship (Demo)',
  kind: 'opportunity',
  category: 'internships',
  description: 'Applied AI internship for undergraduate students.',
  department: 'MeitY / AICTE',
  scope: 'national',
  states: [],
  beneficiaryCategory: 'Engineering Students',
  eligibilityRules: {
    allowedEducation: ['ug_2', 'ug_3', 'ug_4', 'graduate'],
    allowedOccupations: ['student'],
    mandatorySkills: ['Python'],
  },
  eligibilitySummary: 'B.Tech 2nd year+ with Python.',
  requiredDocuments: ['Student ID', 'Resume'],
  mandatorySkills: ['Python'],
  recommendedSkills: ['Machine Learning Fundamentals', 'Model Evaluation', 'Git'],
  applicationSteps: ['Apply on portal'],
  commonMistakes: [],
  officialUrl: 'https://internship.aicte-india.org',
  sourceUrl: 'https://indiaai.gov.in',
  lastVerifiedDate: '2026-10-15',
  infoStatus: 'demo_sample',
  isActive: true,
};

const graduateJobRecord: OpportunityRecord = {
  id: 3,
  slug: 'ssc-grad-role-demo',
  name: 'Central Graduate Recruitment Exam (Demo)',
  kind: 'opportunity',
  category: 'jobs',
  description: 'Recruitment examination for graduates.',
  department: 'Staff Selection Commission',
  scope: 'national',
  states: [],
  beneficiaryCategory: 'Graduates',
  eligibilityRules: {
    minAge: 18,
    maxAge: 30,
    minEducation: 'graduate',
  },
  eligibilitySummary: 'Graduates aged 18–30.',
  requiredDocuments: ['Degree Certificate'],
  mandatorySkills: [],
  recommendedSkills: ['SQL'],
  applicationSteps: ['Apply on ssc.gov.in'],
  commonMistakes: [],
  officialUrl: 'https://ssc.gov.in',
  sourceUrl: 'https://ssc.gov.in',
  lastVerifiedDate: '2026-10-15',
  infoStatus: 'demo_sample',
  isActive: true,
};

const stateFeeRecord: OpportunityRecord = {
  id: 4,
  slug: 'ap-fee-reimbursement-demo',
  name: 'AP Fee Reimbursement Scheme (Demo)',
  kind: 'service',
  category: 'education',
  description: 'Tuition reimbursement for Andhra Pradesh students.',
  department: 'AP Social Welfare Dept',
  scope: 'state',
  states: ['Andhra Pradesh'],
  beneficiaryCategory: 'AP Students',
  eligibilityRules: {
    minEducation: '12th',
    maxAnnualIncome: 250000,
    allowedOccupations: ['student'],
  },
  eligibilitySummary: 'AP residents with family income up to ₹2.5L.',
  requiredDocuments: ['Income certificate', 'Residence certificate'],
  mandatorySkills: [],
  recommendedSkills: [],
  applicationSteps: ['Submit via state portal'],
  commonMistakes: [],
  officialUrl: 'https://jnanabhumi.ap.gov.in',
  sourceUrl: 'https://jnanabhumi.ap.gov.in',
  lastVerifiedDate: '2026-10-15',
  infoStatus: 'demo_sample',
  isActive: true,
};

const demoStudentProfile: CitizenProfile = {
  ...EMPTY_PROFILE,
  persona: 'student',
  fullName: 'Ananya Rao',
  age: 19,
  state: 'Andhra Pradesh',
  district: 'Visakhapatnam',
  educationLevel: 'ug_2',
  occupation: 'student',
  academicScore: 82,
  annualIncome: 180000,
  technicalSkills: ['Python', 'HTML', 'CSS'],
  careerInterests: ['Artificial Intelligence'],
  consentGiven: true,
};

test('marks student ELIGIBLE_NOW when all mandatory scholarship rules pass', () => {
  const result = evaluateEligibility(demoStudentProfile, scholarshipRecord);
  assert.equal(result.status, 'ELIGIBLE_NOW');
  assert.equal(result.unmetConditions.length, 0);
  assert.equal(result.missingInfo.length, 0);
});

test('marks MORE_INFO_REQUIRED when family income is missing', () => {
  const noIncome = { ...demoStudentProfile, annualIncome: null };
  const result = evaluateEligibility(noIncome, scholarshipRecord);
  assert.equal(result.status, 'MORE_INFO_REQUIRED');
  assert.ok(result.missingInfo.some((m) => m.toLowerCase().includes('income')));
});

test('marks NOT_CURRENTLY_ELIGIBLE when state or age fails official rule', () => {
  const otherState = { ...demoStudentProfile, state: 'Karnataka' };
  const resState = evaluateEligibility(otherState, stateFeeRecord);
  assert.equal(resState.status, 'NOT_CURRENTLY_ELIGIBLE');
  assert.ok(resState.unmetConditions[0].includes('Andhra Pradesh'));

  const overAge = { ...demoStudentProfile, educationLevel: 'graduate' as const, age: 35 };
  const resAge = evaluateEligibility(overAge, graduateJobRecord);
  assert.equal(resAge.status, 'NOT_CURRENTLY_ELIGIBLE');
  assert.ok(resAge.unmetConditions[0].includes('30'));
});

test('marks FUTURE_OPPORTUNITY when student is progressing toward mandatory education or skill', () => {
  const resGrad = evaluateEligibility(demoStudentProfile, graduateJobRecord);
  assert.equal(resGrad.status, 'FUTURE_OPPORTUNITY');
  assert.ok(resGrad.futureConditions.length > 0);

  const noPython = { ...demoStudentProfile, technicalSkills: ['HTML', 'CSS'] };
  const resIntern = evaluateEligibility(noPython, aiInternshipRecord);
  assert.equal(resIntern.status, 'FUTURE_OPPORTUNITY');
  assert.ok(resIntern.futureConditions[0].includes('Python'));
});

test('never invents skill requirements for scholarships without official skill mandates', () => {
  const gap = analyzeSkillGap(demoStudentProfile, scholarshipRecord);
  assert.equal(gap.hasOfficialSkillRequirement, false);
  assert.equal(gap.isScholarshipWithoutSkills, true);
  assert.equal(gap.items.length, 0);
  assert.ok(gap.explanation.toLowerCase().includes('will not change'));
});

test('separates mandatory skills from recommended skills on AI internship', () => {
  const gap = analyzeSkillGap(demoStudentProfile, aiInternshipRecord);
  assert.equal(gap.hasOfficialSkillRequirement, true);
  assert.deepEqual(gap.missingMandatorySkills, []);
  assert.ok(gap.availableSkills.includes('Python'));
  assert.ok(gap.recommendedMissingSkills.includes('Machine Learning Fundamentals'));
  assert.ok(gap.missingExperienceNote !== null);
});

test('generates learning roadmap with estimates and without scholarship noise', () => {
  const steps = generateLearningRoadmap(demoStudentProfile, [
    scholarshipRecord,
    aiInternshipRecord,
  ]);
  assert.ok(steps.some((s) => s.title.includes('Machine Learning')));
  assert.ok(steps.every((s) => s.estimatedDuration.toLowerCase().includes('estimate')));
  assert.ok(steps.some((s) => s.skillKey === 'practical-project'));
});

test('calculates profile completion percentage accurately', () => {
  const emptyCompletion = calculateProfileCompletion(EMPTY_PROFILE);
  assert.equal(emptyCompletion.percent, 0);
  const fullCompletion = calculateProfileCompletion(demoStudentProfile);
  assert.equal(fullCompletion.percent, 100);
});
