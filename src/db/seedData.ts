import type { EligibilityRules, InfoStatus, RecordKind, CategoryId } from '../lib/types.ts';

export interface SeedOpportunity {
  slug: string;
  name: string;
  nameTe?: string;
  nameHi?: string;
  kind: RecordKind;
  category: CategoryId;
  subCategory: string;
  description: string;
  descriptionTe?: string;
  descriptionHi?: string;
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
  contactInfo: string;
  deadline: string | null;
  lastVerifiedDate: string;
  infoStatus: InfoStatus;
}

export const SEED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', status: 'active', speechCode: 'en-IN' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', status: 'active', speechCode: 'te-IN' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', status: 'active', speechCode: 'hi-IN' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', status: 'planned_bhashini', speechCode: 'ta-IN' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', status: 'planned_bhashini', speechCode: 'kn-IN' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', status: 'planned_bhashini', speechCode: 'mr-IN' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', status: 'planned_bhashini', speechCode: 'bn-IN' },
];

export const SEED_OPPORTUNITIES: SeedOpportunity[] = [
  {
    slug: 'pmfby-crop-insurance-claim',
    name: 'Pradhan Mantri Fasal Bima Yojana (PMFBY) — Crop Loss Claim',
    nameTe: 'ప్రధాన మంత్రి ఫసల్ బీమా యోజన (PMFBY) — పంట నష్టం బీమా క్లెయిమ్',
    nameHi: 'प्रधानमंत्री फसल बीमा योजना (PMFBY) — फसल नुकसान दावा',
    kind: 'service',
    category: 'agriculture',
    subCategory: 'Crop Insurance',
    description:
      'Government-supported crop insurance scheme providing financial coverage against notified crop loss due to heavy rainfall, cyclones, floods, drought, or post-harvest localized calamities for enrolled farmers.',
    descriptionTe:
      'భారీ వర్షాలు, వరదలు, తుఫాన్లు లేదా కరువు వల్ల బీమా చేసిన పంటలకు నష్టం జరిగినప్పుడు రైతులకు ఆర్థిక రక్షణ అందించే కేంద్ర ప్రభుత్వ పంట బీమా పథకం.',
    descriptionHi:
      'भारी बारिश, बाढ़, चक्रवात या सूखे जैसी अधिसूचित आपदाओं से बीमित फसल को नुकसान होने पर किसानों को वित्तीय सुरक्षा प्रदान करने वाली योजना।',
    department: 'Ministry of Agriculture & Farmers Welfare',
    scope: 'national',
    states: [],
    beneficiaryCategory: 'Enrolled Farmers (Loanee & Non-Loanee)',
    eligibilityRules: {
      allowedOccupations: ['farmer'],
      requireCropInsurance: true,
      notes: 'Only covers crops notified in the farmer’s district/block with active enrollment prior to the cut-off date.',
    },
    eligibilitySummary:
      'Farmer must have enrolled the affected notified crop under PMFBY before the seasonal cut-off date. Report localized calamity loss promptly (typically within 72 hours per standard guidelines).',
    requiredDocuments: [
      'PMFBY Policy / Enrollment Receipt Number',
      'Land Record (Pahani / RoR / Adangal / Patta)',
      'Sowing Certificate or Crop Details',
      'Bank Passbook Copy (for Direct Benefit Transfer)',
      'Timestamped Photographs of Damaged Crop',
    ],
    mandatorySkills: [],
    recommendedSkills: [],
    applicationSteps: [
      'Verify whether your crop is enrolled under PMFBY for the current Kharif/Rabi season.',
      'Report localized crop loss within the prescribed window via the Crop Insurance App, pmfby.gov.in, or helpline 14447.',
      'Keep your policy number, survey/khasra number, and damaged field photographs ready.',
      'Cooperate with the joint inspection by the insurance representative and local agriculture/revenue officer.',
      'Track claim assessment status on the official PMFBY portal; compensation is never automatic and depends on assessed loss.',
    ],
    commonMistakes: [
      'Waiting past the 72-hour localized calamity reporting window.',
      'Assuming disaster relief grants and PMFBY insurance claims are the same process.',
      'Submitting unreadable land survey numbers or mismatched bank account details.',
    ],
    officialUrl: 'https://pmfby.gov.in',
    sourceUrl: 'https://pmfby.gov.in',
    contactInfo: 'Krishi Rakshak Helpline: 14447 (verify regional timing on portal)',
    deadline: null,
    lastVerifiedDate: '2026-10-18',
    infoStatus: 'demo_sample',
  },
  {
    slug: 'sdrf-state-crop-damage-relief',
    name: 'State Disaster Relief & Crop Damage Assessment (SDRF / Revenue Dept)',
    nameTe: 'రాష్ట్ర విపత్తు సహాయ నిధి & పంట నష్టం అంచనా (రెవెన్యూ / వ్యవసాయ శాఖ)',
    nameHi: 'राज्य आपदा राहत एवं फसल क्षति आकलन (SDRF / राजस्व विभाग)',
    kind: 'service',
    category: 'agriculture',
    subCategory: 'Natural Disaster Relief',
    description:
      'Input-subsidy disaster relief procedure coordinated through the State Revenue Department and District Collectorate after notified floods, heavy rainfall, cyclones, or droughts. Separate from crop insurance claims.',
    descriptionTe:
      'వరదలు, భారీ వర్షాలు, తుఫాన్లు లేదా కరువును ప్రభుత్వం అధికారికంగా విపత్తుగా ప్రకటించినప్పుడు రెవెన్యూ మరియు వ్యవసాయ శాఖల ద్వారా పంట నష్టం అంచనా వేసి ఇన్‌పుట్ సబ్సిడీ అందించే విధానం.',
    descriptionHi:
      'बाढ़, भारी बारिश या सूखे के बाद राज्य राजस्व एवं कृषि विभाग द्वारा फसल क्षति का आकलन कर इनपुट सब्सिडी राहत देने की प्रक्रिया। यह फसल बीमा से अलग है।',
    department: 'State Revenue / Disaster Management & Agriculture Dept',
    scope: 'national',
    states: [],
    beneficiaryCategory: 'Disaster-Affected Farmers',
    eligibilityRules: {
      allowedOccupations: ['farmer'],
      notes: 'Requires official state notification of calamity and field inspection (panchanama / e-crop verification).',
    },
    eligibilitySummary:
      'Available when local damage reaches notified disaster-relief thresholds and is verified by Revenue/Agriculture field officers. Does not guarantee automatic payout.',
    requiredDocuments: [
      'Cultivation / Land Ownership or Lease Record (Adangal / 1B / RoR)',
      'Bank Account Passbook Details',
      'Crop Loss Grievance / Report Acknowledgement',
      'Tenant/Sharecropper Declaration (where state rules apply)',
      'Geotagged Field Photographs (optional supporting proof)',
    ],
    mandatorySkills: [],
    recommendedSkills: [],
    applicationSteps: [
      'Notify your village secretariat, Rythu Bharosa Kendra (AP), Patwari, or local Agriculture Officer about the crop damage.',
      'Request an official field inspection / crop-loss enumeration (panchanama) for your survey number.',
      'Confirm that your damaged crop area and bank account are recorded accurately on the state portal.',
      'Check state disaster management notices via NDMA/myScheme for notified relief eligibility and timelines.',
    ],
    commonMistakes: [
      'Leaving crop details unrecorded in the seasonal e-Crop / digital sowing register.',
      'Assuming every heavy rain event qualifies without official state disaster assessment.',
    ],
    officialUrl: 'https://ndma.gov.in',
    sourceUrl: 'https://www.myscheme.gov.in',
    contactInfo: 'Contact District Agriculture Office / Village Secretariat / Toll-free 1070 (State Disaster Helpline)',
    deadline: null,
    lastVerifiedDate: '2026-10-18',
    infoStatus: 'demo_sample',
  },
  {
    slug: 'pm-kisan-samman-nidhi',
    name: 'PM-KISAN Samman Nidhi (Income Support)',
    nameTe: 'పీఎం-కిసాన్ సమ్మాన్ నిధి (రైతుల ఆదాయ సహాయం)',
    nameHi: 'पीएम-किसान सम्मान निधि (किसान आय सहायता)',
    kind: 'service',
    category: 'agriculture',
    subCategory: 'Farmer Welfare',
    description:
      'Direct income support of ₹6,000 per year in three equal installments to eligible landholding farmer families across India, subject to exclusion criteria.',
    department: 'Ministry of Agriculture & Farmers Welfare',
    scope: 'national',
    states: [],
    beneficiaryCategory: 'Landholding Farmer Families',
    eligibilityRules: {
      allowedOccupations: ['farmer'],
      notes: 'Subject to institutional landholder and income-tax payee exclusions.',
    },
    eligibilitySummary:
      'Small and marginal / eligible landholding farmer families with verified land records and completed e-KYC on the official portal.',
    requiredDocuments: [
      'Updated Landholding Papers (RoR / Khatauni)',
      'Seeded Bank Account Details',
      'Active Mobile Number for e-KYC Verification',
    ],
    mandatorySkills: [],
    recommendedSkills: [],
    applicationSteps: [
      'Visit pmkisan.gov.in and open the Farmers Corner section.',
      'Complete registration via self-service or nearest Common Service Centre (CSC).',
      'Finish mandatory e-KYC verification and land seeding check.',
    ],
    commonMistakes: [
      'Skipping mandatory e-KYC updates, which can pause installments.',
      'Using an inactive bank account or mismatched land record name.',
    ],
    officialUrl: 'https://pmkisan.gov.in',
    sourceUrl: 'https://pmkisan.gov.in',
    contactInfo: 'PM-KISAN Helpline: 155261',
    deadline: null,
    lastVerifiedDate: '2026-10-12',
    infoStatus: 'demo_sample',
  },
  {
    slug: 'kisan-credit-card-pmksy',
    name: 'PMKSY Micro-Irrigation & Kisan Credit Support',
    nameTe: 'పీఎంకేఎస్‌వై సూక్ష్మ నీటిపారుదల & కిసాన్ క్రెడిట్ కార్డ్',
    nameHi: 'पीएमकेएसवाई सूक्ष्म सिंचाई एवं किसान क्रेडिट कार्ड सहायता',
    kind: 'service',
    category: 'agriculture',
    subCategory: 'Irrigation & Equipment',
    description:
      'Subsidized micro-irrigation (drip and sprinkler) assistance alongside short-term crop credit and agricultural equipment guidance through official state agriculture channels.',
    department: 'Ministry of Agriculture & Farmers Welfare',
    scope: 'national',
    states: [],
    beneficiaryCategory: 'Farmers & Tenant Cultivators',
    eligibilityRules: {
      allowedOccupations: ['farmer'],
    },
    eligibilitySummary:
      'Cultivating farmers seeking irrigation efficiency subsidies or working capital crop loans through scheduled banks.',
    requiredDocuments: [
      'Land Record / Lease Document',
      'Bank Passbook',
      'Quotation from Approved Irrigation Vendor (for micro-irrigation)',
    ],
    mandatorySkills: [],
    recommendedSkills: [],
    applicationSteps: [
      'Check district-level micro-irrigation allocation via your state horticulture/agriculture portal.',
      'Apply for KCC through your bank branch or CSC using official Kisan Credit Card forms.',
    ],
    commonMistakes: [
      'Installing equipment prior to formal departmental sanction letter.',
    ],
    officialUrl: 'https://pmksy.gov.in',
    sourceUrl: 'https://pmksy.gov.in',
    contactInfo: 'State Horticulture / District Agriculture Office',
    deadline: null,
    lastVerifiedDate: '2026-10-10',
    infoStatus: 'demo_sample',
  },
  {
    slug: 'nsp-central-sector-scholarship',
    name: 'Central Sector Scholarship Scheme (National Scholarship Portal)',
    nameTe: 'సెంట్రల్ సెక్టార్ స్కాలర్‌షిప్ పథకం (NSP)',
    nameHi: 'केंद्रीय क्षेत्र छात्रवृत्ति योजना (NSP)',
    kind: 'opportunity',
    category: 'education',
    subCategory: 'Merit & Income Scholarship',
    description:
      'National Scholarship Portal (NSP) financial support for meritorious undergraduate and postgraduate students from low- and middle-income families pursuing recognized degree courses.',
    department: 'Ministry of Education (Dept. of Higher Education)',
    scope: 'national',
    states: [],
    beneficiaryCategory: 'College & University Students',
    eligibilityRules: {
      minEducation: '12th',
      maxAnnualIncome: 450000,
      allowedOccupations: ['student'],
      minAcademicScore: 60,
    },
    eligibilitySummary:
      'Students enrolled in regular UG/PG courses with family income up to ₹4.5 lakh/year and qualifying board/academic merit.',
    requiredDocuments: [
      'Previous Academic Marksheet / Transcript',
      'Valid Family Income Certificate',
      'College Bonafide / Enrollment Certificate',
      'Bank Account Passbook (student’s own account)',
      'Institution AISHE Code Verification',
    ],
    mandatorySkills: [],
    recommendedSkills: [],
    applicationSteps: [
      'Complete One-Time Registration (OTR) on scholarships.gov.in.',
      'Select the eligible Central Sector / Post-Matric scheme and enter academic & income details.',
      'Upload required certificates and submit before your institution verification deadline.',
      'Coordinate with your college nodal officer for timely institute-level verification.',
    ],
    commonMistakes: [
      'Submitting an expired income certificate from a prior financial year.',
      'Missing the institute-level nodal officer verification deadline.',
    ],
    officialUrl: 'https://scholarships.gov.in',
    sourceUrl: 'https://scholarships.gov.in',
    contactInfo: 'NSP Helpdesk: 0120-6619540',
    deadline: '2026-12-31',
    lastVerifiedDate: '2026-10-20',
    infoStatus: 'demo_sample',
  },
  {
    slug: 'ap-jnanabhumi-fee-reimbursement',
    name: 'Andhra Pradesh Post-Matric Tuition Fee Reimbursement (Jnanabhumi)',
    nameTe: 'ఆంధ్రప్రదేశ్ పోస్ట్-మెట్రిక్ ఫీజు రీయింబర్స్‌మెంట్ (జ్ఞానభూమి)',
    nameHi: 'आंध्र प्रदेश पोस्ट-मैट्रिक शुल्क प्रतिपूर्ति (ज्ञानभूमि)',
    kind: 'opportunity',
    category: 'education',
    subCategory: 'Fee Reimbursement',
    description:
      'State-level tuition fee reimbursement and maintenance support for eligible Andhra Pradesh students enrolled in B.Tech, Degree, Polytechnic, and Postgraduate programmes.',
    department: 'Department of Social Welfare, Government of Andhra Pradesh',
    scope: 'state',
    states: ['Andhra Pradesh'],
    beneficiaryCategory: 'Andhra Pradesh Students',
    eligibilityRules: {
      minEducation: '12th',
      maxAnnualIncome: 250000,
      allowedOccupations: ['student'],
    },
    eligibilitySummary:
      'Permanent residents of Andhra Pradesh enrolled in recognized post-matric courses (B.Tech/Degree/PG) with annual family income up to ₹2.5 lakh.',
    requiredDocuments: [
      'College Admission / Bonafide Certificate',
      'AP Income Certificate / Rice Card (as applicable)',
      'Residence / Nativity Certificate',
      'Community Certificate (if applicable)',
      'Attendance Record (minimum required per state norms)',
    ],
    mandatorySkills: [],
    recommendedSkills: [],
    applicationSteps: [
      'Register or verify your student profile on the official Jnanabhumi portal.',
      'Confirm attendance and institution details through your college scholarship desk.',
      'Track verification status directly on jnanabhumi.ap.gov.in.',
    ],
    commonMistakes: [
      'Failing to meet mandatory academic attendance percentages.',
      'Using incorrect college course or branch mapping during verification.',
    ],
    officialUrl: 'https://jnanabhumi.ap.gov.in',
    sourceUrl: 'https://jnanabhumi.ap.gov.in',
    contactInfo: 'AP State Scholarship Desk via jnanabhumi.ap.gov.in',
    deadline: '2027-01-31',
    lastVerifiedDate: '2026-10-16',
    infoStatus: 'demo_sample',
  },
  {
    slug: 'aicte-indiaai-undergrad-internship',
    name: 'IndiaAI / AICTE Applied AI & Data Internship (Demo)',
    nameTe: 'ఇండియా AI / AICTE అప్లైడ్ AI & డేటా ఇంటర్న్‌షిప్ (డెమో)',
    nameHi: 'इंडियाएआई / एआईसीटीई एप्लाइड AI एवं डेटा इंटर्नशिप (डेमो)',
    kind: 'opportunity',
    category: 'internships',
    subCategory: 'AI & Technology Internship',
    description:
      'Project-based undergraduate internship connecting engineering and science students with public-interest AI, data analysis, and digital governance prototypes hosted on AICTE / IndiaAI channels.',
    department: 'AICTE / Ministry of Electronics & IT (IndiaAI)',
    scope: 'national',
    states: [],
    beneficiaryCategory: 'B.Tech / Undergraduate Students (2nd Year+)',
    eligibilityRules: {
      allowedEducation: ['ug_2', 'ug_3', 'ug_4', 'graduate'],
      allowedOccupations: ['student'],
      mandatorySkills: ['Python'],
    },
    eligibilitySummary:
      'Students in 2nd year B.Tech or higher (or recent graduates) with Python fundamentals. Machine Learning and Git are recommended to strengthen selection.',
    requiredDocuments: [
      'College ID / Enrollment Proof',
      'Updated One-Page Resume',
      'Project Portfolio Link (Recommended)',
      'Faculty Recommendation / NOC (when requested by mentor)',
    ],
    mandatorySkills: ['Python'],
    recommendedSkills: ['Machine Learning Fundamentals', 'Model Evaluation', 'Data Analysis', 'Git'],
    applicationSteps: [
      'Create a verified student profile on internship.aicte-india.org.',
      'Highlight Python coursework and any practical web/data mini-projects.',
      'Filter open AI/ML or Digital Public Infrastructure listings and submit your statement of interest.',
    ],
    commonMistakes: [
      'Applying without demonstrating hands-on Python code or a brief project summary.',
      'Confusing recommended strengthening skills with mandatory eligibility cut-offs.',
    ],
    officialUrl: 'https://internship.aicte-india.org',
    sourceUrl: 'https://indiaai.gov.in',
    contactInfo: 'AICTE Internship Cell via internship.aicte-india.org',
    deadline: '2027-02-15',
    lastVerifiedDate: '2026-10-21',
    infoStatus: 'demo_sample',
  },
  {
    slug: 'meity-digital-india-internship',
    name: 'Digital India Internship Scheme (MeitY)',
    nameTe: 'డిజిటల్ ఇండియా ఇంటర్న్‌షిప్ పథకం (MeitY)',
    nameHi: 'डिजिटल इंडिया इंटर्नशिप योजना (MeitY)',
    kind: 'opportunity',
    category: 'internships',
    subCategory: 'Government Internship',
    description:
      'Structured short-term internship under the Ministry of Electronics and Information Technology giving students hands-on exposure to digital public infrastructure, cybersecurity, AI, and e-governance.',
    department: 'Ministry of Electronics & Information Technology (MeitY)',
    scope: 'national',
    states: [],
    beneficiaryCategory: 'Indian Students (UG / PG)',
    eligibilityRules: {
      minEducation: 'ug_2',
      allowedOccupations: ['student'],
      minAcademicScore: 60,
      mandatorySkills: ['Python'],
    },
    eligibilitySummary:
      'Indian students pursuing B.E./B.Tech (2nd year onwards), M.E./M.Tech, or MCA with minimum 60% marks in last qualifying exam.',
    requiredDocuments: [
      'Latest Marksheet / Transcript',
      'Institution Recommendation Letter',
      'Statement of Purpose (Brief Area of Interest)',
      'Updated CV',
    ],
    mandatorySkills: ['Python'],
    recommendedSkills: ['SQL', 'Data Analysis', 'Communication'],
    applicationSteps: [
      'Check active Summer/Winter internship notification cycles on meity.gov.in.',
      'Submit online application with institution endorsement before the closing date.',
    ],
    commonMistakes: [
      'Submitting applications without the mandatory college forwarding letter.',
    ],
    officialUrl: 'https://www.meity.gov.in',
    sourceUrl: 'https://www.meity.gov.in',
    contactInfo: 'MeitY Internship Portal via meity.gov.in',
    deadline: '2027-03-10',
    lastVerifiedDate: '2026-10-19',
    infoStatus: 'demo_sample',
  },
  {
    slug: 'national-apprenticeship-naps',
    name: 'National Apprenticeship Promotion Scheme (NAPS)',
    kind: 'opportunity',
    category: 'internships',
    subCategory: 'Apprenticeship',
    description:
      'On-the-job industrial and technical apprenticeship pathway pairing classroom learning with paid practical training across participating public and private establishments.',
    department: 'Ministry of Skill Development & Entrepreneurship',
    scope: 'national',
    states: [],
    beneficiaryCategory: 'ITI / Diploma / Graduate Youth',
    eligibilityRules: {
      minAge: 18,
      minEducation: '10th',
    },
    eligibilitySummary:
      'Youth aged 18+ who have completed minimum 10th/ITI/Diploma/Degree depending on the specific trade notification.',
    requiredDocuments: [
      'Education Qualification Certificate',
      'Bank Passbook for Stipend DBT',
      'Passport-Size Photograph',
    ],
    mandatorySkills: [],
    recommendedSkills: ['Communication'],
    applicationSteps: [
      'Register as a candidate on apprenticeshipindia.gov.in.',
      'Complete e-KYC and browse district or remote opportunities matching your trade.',
    ],
    commonMistakes: [
      'Skipping profile completion percentage requirements on the NAPS portal.',
    ],
    officialUrl: 'https://www.apprenticeshipindia.gov.in',
    sourceUrl: 'https://www.apprenticeshipindia.gov.in',
    contactInfo: 'NAPS Helpdesk via apprenticeshipindia.gov.in',
    deadline: null,
    lastVerifiedDate: '2026-10-14',
    infoStatus: 'demo_sample',
  },
  {
    slug: 'ssc-combined-graduate-level',
    name: 'SSC Combined Graduate Level (CGL) Recruitment Information',
    nameTe: 'ఎస్‌ఎస్‌సీ కంబైన్డ్ గ్రాడ్యుయేట్ లెవల్ (CGL) ప్రభుత్వ ఉద్యోగాలు',
    nameHi: 'एसएससी संयुक्त स्नातक स्तर (CGL) सरकारी भर्ती',
    kind: 'opportunity',
    category: 'jobs',
    subCategory: 'Central Government Recruitment',
    description:
      'Annual national recruitment examination conducted by the Staff Selection Commission for Group B and Group C posts across Central Government ministries and departments.',
    department: 'Staff Selection Commission (SSC)',
    scope: 'national',
    states: [],
    beneficiaryCategory: 'Graduates',
    eligibilityRules: {
      minAge: 18,
      maxAge: 32,
      minEducation: 'graduate',
    },
    eligibilitySummary:
      'Bachelor’s degree holders aged 18–32 years (post-wise age limits and official category relaxations apply — check annual notification).',
    requiredDocuments: [
      'Bachelor’s Degree Certificate / Final Marksheet',
      'Photo ID Proof',
      'Category Certificate (if claiming reservation/age relaxation)',
    ],
    mandatorySkills: [],
    recommendedSkills: ['SQL', 'Data Analysis', 'Communication'],
    applicationSteps: [
      'Complete One-Time Registration (OTR) on ssc.gov.in.',
      'Monitor the annual SSC examination calendar for official opening/closing dates.',
      'Submit application form, live photo, and applicable examination fee.',
    ],
    commonMistakes: [
      'Uploading blurred photographs or signatures that lead to rejection.',
      'Ignoring post-specific age cut-off dates listed in the official notice.',
    ],
    officialUrl: 'https://ssc.gov.in',
    sourceUrl: 'https://ssc.gov.in',
    contactInfo: 'SSC Regional Offices via ssc.gov.in',
    deadline: '2027-04-30',
    lastVerifiedDate: '2026-10-11',
    infoStatus: 'demo_sample',
  },
  {
    slug: 'ncs-national-career-service',
    name: 'National Career Service (NCS) — Jobs & Career Guidance',
    kind: 'opportunity',
    category: 'jobs',
    subCategory: 'Employment Assistance',
    description:
      'Government-backed employment portal connecting job seekers with verified public & private vacancies, career counselling, job fairs, and soft-skills guidance.',
    department: 'Ministry of Labour & Employment',
    scope: 'national',
    states: [],
    beneficiaryCategory: 'Job Seekers & Unemployed Youth',
    eligibilityRules: {
      minAge: 18,
    },
    eligibilitySummary:
      'Open to all Indian citizens aged 18+ seeking employment matching 10th, 12th, Diploma, or Graduate qualifications.',
    requiredDocuments: [
      'Education Certificates',
      'Resume / Skill Profile',
      'Valid Mobile Number & Email',
    ],
    mandatorySkills: [],
    recommendedSkills: ['Communication'],
    applicationSteps: [
      'Sign up on ncs.gov.in as a Jobseeker.',
      'Filter vacancies by state, sector, qualification, and active job fairs.',
    ],
    commonMistakes: [
      'Paying fees to unauthorized intermediaries — NCS registration is free.',
    ],
    officialUrl: 'https://www.ncs.gov.in',
    sourceUrl: 'https://www.ncs.gov.in',
    contactInfo: 'NCS Helpline: 1514 (verify active hours on portal)',
    deadline: null,
    lastVerifiedDate: '2026-10-15',
    infoStatus: 'demo_sample',
  },
  {
    slug: 'swayam-nptel-ai-ml-training',
    name: 'SWAYAM / NPTEL — Free AI, ML & Python Certification Courses',
    nameTe: 'స్వయం (SWAYAM / NPTEL) — ఉచిత AI, ML & పైథాన్ శిక్షణ కోర్సులు',
    nameHi: 'स्वयं (SWAYAM / NPTEL) — निःशुल्क AI, ML एवं पायथन प्रशिक्षण',
    kind: 'opportunity',
    category: 'skills',
    subCategory: 'Technical Training',
    description:
      'Government-supported MOOC platform offering free video lectures and optional proctored certification exams taught by IIT, NIT, and central university faculty in Python, Machine Learning, Data Science, and SQL.',
    department: 'Ministry of Education (SWAYAM / NPTEL)',
    scope: 'national',
    states: [],
    beneficiaryCategory: 'Students, Youth & Professionals',
    eligibilityRules: {
      minEducation: '12th',
    },
    eligibilitySummary:
      'Open to learners worldwide with free course enrollment; optional university credit transfer exams carry a nominal registration fee.',
    requiredDocuments: [
      'Valid Email ID',
      'College ID (only for credit transfer/fee waivers where applicable)',
    ],
    mandatorySkills: [],
    recommendedSkills: ['Python', 'Machine Learning Fundamentals', 'Statistics'],
    applicationSteps: [
      'Browse the Computer Science & AI catalog on swayam.gov.in.',
      'Enroll in upcoming 8- or 12-week cohorts before enrollment closes.',
      'Complete weekly assignments and optionally register for the proctored exam.',
    ],
    commonMistakes: [
      'Confusing free course enrollment deadlines with separate exam registration deadlines.',
    ],
    officialUrl: 'https://swayam.gov.in',
    sourceUrl: 'https://swayam.gov.in',
    contactInfo: 'SWAYAM Support via swayam.gov.in',
    deadline: '2027-01-25',
    lastVerifiedDate: '2026-10-20',
    infoStatus: 'demo_sample',
  },
  {
    slug: 'pmkvy-skill-india-digital',
    name: 'PMKVY 4.0 / Skill India Digital Hub Training',
    kind: 'opportunity',
    category: 'skills',
    subCategory: 'Vocational & Digital Skills',
    description:
      'Short-term vocational and digital readiness training programmes across IT, electronics, healthcare, agriculture tech, and green jobs with industry-aligned certification.',
    department: 'Ministry of Skill Development & Entrepreneurship (MSDE)',
    scope: 'national',
    states: [],
    beneficiaryCategory: 'Youth & Job Seekers',
    eligibilityRules: {
      minAge: 15,
      maxAge: 45,
    },
    eligibilitySummary:
      'Indian citizens aged 15–45 seeking practical employability and emerging-tech training through accredited centers or online modules.',
    requiredDocuments: [
      'Proof of Identity & Age',
      'Bank Account Details (where applicable)',
      'Basic Education Marksheet',
    ],
    mandatorySkills: [],
    recommendedSkills: ['Communication'],
    applicationSteps: [
      'Visit skillindiadigital.gov.in and browse online or nearby physical centers.',
      'Select a verified Skill India course matching your preferred district and sector.',
    ],
    commonMistakes: [
      'Enrolling at unverified private centers claiming affiliation without listing on the official portal.',
    ],
    officialUrl: 'https://www.skillindiadigital.gov.in',
    sourceUrl: 'https://www.skillindiadigital.gov.in',
    contactInfo: 'Skill India Helpline: 08800055555',
    deadline: null,
    lastVerifiedDate: '2026-10-12',
    infoStatus: 'demo_sample',
  },
  {
    slug: 'ayushman-bharat-pmjay',
    name: 'Ayushman Bharat — PM Jan Arogya Yojana (PM-JAY)',
    kind: 'service',
    category: 'health',
    subCategory: 'Health Coverage',
    description:
      'Public health assurance scheme providing cashless secondary and tertiary hospitalization coverage up to ₹5 lakh per eligible family per year at empanelled hospitals.',
    department: 'National Health Authority (NHA)',
    scope: 'national',
    states: [],
    beneficiaryCategory: 'Eligible Low-Income & Senior Citizen Families (70+)',
    eligibilityRules: {
      notes: 'Eligibility determined by SECC/state database criteria or senior citizen (70+) coverage rules.',
    },
    eligibilitySummary:
      'Check family eligibility directly via the official NHA Beneficiary Portal using your state and ration/family ID.',
    requiredDocuments: [
      'Ration Card / Family ID',
      'Government Photo Identity Card',
    ],
    mandatorySkills: [],
    recommendedSkills: [],
    applicationSteps: [
      'Visit beneficiary.nha.gov.in and check family eligibility by state and district.',
      'Generate your Ayushman Card via self-eKYC or nearest empanelled hospital Ayushman Mitra desk.',
    ],
    commonMistakes: [
      'Visiting non-empanelled private clinics expecting cashless coverage.',
    ],
    officialUrl: 'https://pmjay.gov.in',
    sourceUrl: 'https://beneficiary.nha.gov.in',
    contactInfo: 'PM-JAY Toll-free: 14555',
    deadline: null,
    lastVerifiedDate: '2026-10-14',
    infoStatus: 'demo_sample',
  },
  {
    slug: 'pmay-housing-assistance',
    name: 'Pradhan Mantri Awas Yojana (PMAY) — Housing Assistance',
    kind: 'service',
    category: 'housing',
    subCategory: 'Affordable Housing',
    description:
      'Housing financial assistance for eligible Economically Weaker Section (EWS), Low Income Group (LIG), and rural households without a pucca house.',
    department: 'Ministry of Housing & Urban Affairs / Ministry of Rural Development',
    scope: 'national',
    states: [],
    beneficiaryCategory: 'Eligible Households Without Pucca House',
    eligibilityRules: {
      maxAnnualIncome: 600000,
    },
    eligibilitySummary:
      'Beneficiary family should not own a pucca house anywhere in India and must satisfy EWS/LIG income norms on official urban or rural lists.',
    requiredDocuments: [
      'Income Proof / Self-Declaration (per portal rules)',
      'Bank Account Details',
      'Land Ownership Proof (for Beneficiary-Led Construction)',
    ],
    mandatorySkills: [],
    recommendedSkills: [],
    applicationSteps: [
      'Verify PMAY-Urban or PMAY-Gramin eligibility through pmaymis.gov.in or local municipal/panchayat office.',
      'Track beneficiary verification status online before construction milestones.',
    ],
    commonMistakes: [
      'Sharing sensitive OTPs or paying unofficial agents for PMAY registration.',
    ],
    officialUrl: 'https://pmaymis.gov.in',
    sourceUrl: 'https://pmaymis.gov.in',
    contactInfo: 'Local Urban Body / Gram Panchayat / PMAY Portal',
    deadline: null,
    lastVerifiedDate: '2026-10-08',
    infoStatus: 'demo_sample',
  },
  {
    slug: 'digilocker-edistrict-certificates',
    name: 'DigiLocker & State e-District Certificates (Income, Caste, Residence)',
    kind: 'service',
    category: 'certificates',
    subCategory: 'Identity & Public Certificates',
    description:
      'Official digital wallet and state MeeSeva/e-District service portals for applying, verifying, and securely storing income, caste, nativity, and academic certificates.',
    department: 'Ministry of Electronics & IT / State e-Governance Agencies',
    scope: 'national',
    states: [],
    beneficiaryCategory: 'All Citizens',
    eligibilityRules: {},
    eligibilitySummary:
      'Available to all Indian citizens requiring official revenue certificates or digital copies of board marksheets and documents.',
    requiredDocuments: [
      'Supporting Address/Residence Proof',
      'Previous Family Certificate (where applicable for renewals)',
      'Active Mobile Number',
    ],
    mandatorySkills: [],
    recommendedSkills: [],
    applicationSteps: [
      'Use your state portal (e.g., MeeSeva in AP/Telangana or e-District) to apply for Income/Caste/Nativity certificates.',
      'Download issued certificates into DigiLocker (digilocker.gov.in) for verified reuse across scholarships and exams.',
    ],
    commonMistakes: [
      'Applying with an outdated certificate when schemes specify current financial year validity.',
    ],
    officialUrl: 'https://www.digilocker.gov.in',
    sourceUrl: 'https://www.umang.gov.in',
    contactInfo: 'UMANG / DigiLocker Helpdesk via official portal',
    deadline: null,
    lastVerifiedDate: '2026-10-19',
    infoStatus: 'demo_sample',
  },
  {
    slug: 'pm-mudra-yojana-credit',
    name: 'PM MUDRA Yojana — Micro-Enterprise Credit Support',
    kind: 'opportunity',
    category: 'finance',
    subCategory: 'Entrepreneurship Loans',
    description:
      'Collateral-free institutional credit categories (Shishu, Kishor, Tarun) supporting small businesses, rural artisans, and micro-entrepreneurs through banks and MFIs.',
    department: 'Department of Financial Services, Ministry of Finance',
    scope: 'national',
    states: [],
    beneficiaryCategory: 'Small Business Owners & Aspiring Entrepreneurs',
    eligibilityRules: {
      minAge: 18,
      allowedOccupations: ['self_employed', 'unemployed', 'woman_entrepreneur', 'farmer'],
    },
    eligibilitySummary:
      'Indian citizens aged 18+ with a viable non-farm small business plan eligible under participating bank appraisal norms.',
    requiredDocuments: [
      'Identity & Address Proof',
      'Brief Business Plan / Project Estimate',
      'Existing Business Registration or Quotation (if applicable)',
    ],
    mandatorySkills: [],
    recommendedSkills: ['Communication'],
    applicationSteps: [
      'Compare loan categories (Shishu / Kishor / Tarun) on mudra.org.in or jansamarth.in.',
      'Submit application directly to a participating public/private bank or JanSamarth portal.',
    ],
    commonMistakes: [
      'Assuming MUDRA is a non-repayable grant — it is a formal credit loan requiring repayment.',
    ],
    officialUrl: 'https://www.mudra.org.in',
    sourceUrl: 'https://www.jansamarth.in',
    contactInfo: 'Participating Bank Branch / JanSamarth Portal',
    deadline: null,
    lastVerifiedDate: '2026-10-09',
    infoStatus: 'demo_sample',
  },
  {
    slug: 'sukanya-samriddhi-women-welfare',
    name: 'Sukanya Samriddhi Yojana & Women Welfare Directory',
    kind: 'service',
    category: 'women_child',
    subCategory: 'Girl Child & Women Welfare',
    description:
      'Small-savings scheme designed for a girl child’s future higher education and well-being, alongside myScheme discovery for maternity and women entrepreneur programmes.',
    department: 'Ministry of Finance / Ministry of Women & Child Development',
    scope: 'national',
    states: [],
    beneficiaryCategory: 'Girl Child Families & Women Citizens',
    eligibilityRules: {
      genderRequirement: 'female',
    },
    eligibilitySummary:
      'Families with a girl child below age 10 (for account opening) or women citizens exploring WCD support schemes via myScheme.',
    requiredDocuments: [
      'Birth Certificate of Girl Child (for SSY)',
      'Parent/Guardian Identity & Address Proof',
      'Passport-Size Photographs',
    ],
    mandatorySkills: [],
    recommendedSkills: [],
    applicationSteps: [
      'Visit an authorized India Post Office or participating public/private sector bank.',
      'Browse additional maternity, safety, and women entrepreneurship schemes on myscheme.gov.in.',
    ],
    commonMistakes: [
      'Not keeping minimum annual deposit active to avoid account dormancy.',
    ],
    officialUrl: 'https://www.myscheme.gov.in',
    sourceUrl: 'https://wcd.gov.in',
    contactInfo: 'India Post / WCD Helpline via official portal',
    deadline: null,
    lastVerifiedDate: '2026-10-13',
    infoStatus: 'demo_sample',
  },
];
