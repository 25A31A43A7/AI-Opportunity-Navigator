import type { CategoryId, LanguageCode } from './types';

export function detectLanguage(text: string): LanguageCode {
  if (/[\u0C00-\u0C7F]/.test(text)) {
    return 'te';
  }
  if (/[\u0900-\u097F]/.test(text)) {
    return 'hi';
  }
  return 'en';
}

export function classifyCitizenQuery(text: string): {
  intent: string;
  category: CategoryId | 'general';
} {
  const lower = text.toLowerCase();

  // Telugu / Hindi / English farmer crop damage & agriculture keywords
  const agriPatterns = [
    'crop',
    'rain',
    'flood',
    'drought',
    'farm',
    'farmer',
    'paddy',
    'insurance',
    'pmfby',
    'irrigation',
    'kisan',
    'పంట',
    'వర్ష',
    'రైతు',
    'వరద',
    'కరువు',
    'భీమా',
    'ఫసల్',
    'फसल',
    'बारिश',
    'किसान',
    'बाढ़',
    'सूखा',
    'बीमा',
  ];
  if (agriPatterns.some((k) => lower.includes(k))) {
    return {
      intent:
        lower.includes('destroy') ||
        lower.includes('damage') ||
        lower.includes('lost') ||
        lower.includes('rain') ||
        lower.includes('flood') ||
        lower.includes('నాశనం') ||
        lower.includes('వర్ష') ||
        lower.includes('నష్టం') ||
        lower.includes('खराब') ||
        lower.includes('बारिश') ||
        lower.includes('नुकसान')
          ? 'farmer_disaster'
          : 'agriculture_support',
      category: 'agriculture',
    };
  }

  // Internships & Apprenticeships (check before general education because queries often say "student")
  const internPatterns = [
    'intern',
    'apprentice',
    'fellowship',
    'ai ',
    'machine learning',
    'python',
    'ఇంటర్న్',
    'इंटर्नशिप',
  ];
  if (internPatterns.some((k) => lower.includes(k))) {
    return { intent: 'internship_discovery', category: 'internships' };
  }

  // Scholarships & Education
  const eduPatterns = [
    'scholarship',
    'fee',
    'reimbursement',
    'tuition',
    'college',
    'student',
    'study',
    'స్కాలర్',
    'విద్య',
    'ఫీజు',
    'छात्रवृत्ति',
    'फीस',
    'पढ़ाई',
  ];
  if (eduPatterns.some((k) => lower.includes(k))) {
    return { intent: 'scholarship_discovery', category: 'education' };
  }

  // Government Jobs
  const jobPatterns = [
    'job',
    'recruit',
    'ssc',
    'upsc',
    'exam',
    'unemployed',
    'employment',
    'ఉద్యోగ',
    'నౌకరి',
    'नौकरी',
    'भर्ती',
    'रोजगार',
  ];
  if (jobPatterns.some((k) => lower.includes(k))) {
    return { intent: 'job_discovery', category: 'jobs' };
  }

  // Skill Development
  const skillPatterns = [
    'skill',
    'training',
    'course',
    'swayam',
    'pmkvy',
    'learn',
    'నైపుణ్య',
    'శిక్షణ',
    'कौशल',
    'प्रशिक्षण',
  ];
  if (skillPatterns.some((k) => lower.includes(k))) {
    return { intent: 'skill_training', category: 'skills' };
  }

  // Health
  const healthPatterns = ['health', 'hospital', 'medical', 'ayushman', 'ఆరోగ్య', 'ఆసుపత్రి', 'स्वास्थ्य', 'इलाज'];
  if (healthPatterns.some((k) => lower.includes(k))) {
    return { intent: 'health_assistance', category: 'health' };
  }

  // Housing
  const housingPatterns = ['house', 'housing', 'home', 'pmay', 'ఇల్లు', 'గృహ', 'आवास', 'घर'];
  if (housingPatterns.some((k) => lower.includes(k))) {
    return { intent: 'housing_assistance', category: 'housing' };
  }

  // Certificates
  const certPatterns = ['certificate', 'caste', 'income cert', 'digilocker', 'residence', 'ధృవపత్ర', 'प्रमाणपत्र'];
  if (certPatterns.some((k) => lower.includes(k))) {
    return { intent: 'certificate_service', category: 'certificates' };
  }

  // Financial / Loans / Entrepreneurship
  const financePatterns = ['loan', 'mudra', 'business', 'startup', 'pension', 'రుణం', 'పెన్షన్', 'लोन', 'पेंशन', 'ऋण'];
  if (financePatterns.some((k) => lower.includes(k))) {
    return { intent: 'financial_assistance', category: 'finance' };
  }

  // Women & Child Welfare
  const womenPatterns = ['women', 'girl', 'child', 'maternity', 'sukanya', 'మహిళ', 'बालिका', 'महिला'];
  if (womenPatterns.some((k) => lower.includes(k))) {
    return { intent: 'women_child_welfare', category: 'women_child' };
  }

  return { intent: 'general_guidance', category: 'general' };
}

export function isSafeExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const SPEECH_LANG_MAP: Record<LanguageCode, string> = {
  en: 'en-IN',
  te: 'te-IN',
  hi: 'hi-IN',
};

export const LANGUAGE_LABELS: Record<LanguageCode, { name: string; native: string }> = {
  en: { name: 'English', native: 'English' },
  te: { name: 'Telugu', native: 'తెలుగు' },
  hi: { name: 'Hindi', native: 'हिन्दी' },
};

export const UI_TEXT: Record<
  LanguageCode,
  {
    heroTitle: string;
    heroSubtitle: string;
    heroTagline: string;
    speakButton: string;
    inputPlaceholder: string;
    askButton: string;
    sendLabel: string;
    exploreServices: string;
    exploreOpportunities: string;
    assistantTitle: string;
    assistantSubtitle: string;
    demoFarmerLabel: string;
    demoFarmerQuery: string;
    demoStudentLabel: string;
    demoStudentQuery: string;
    howItWorksTitle: string;
    categoriesTitle: string;
    categoriesSubtitle: string;
    listeningLabel: string;
    voiceUnsupported: string;
    editTranscriptHint: string;
    readAloud: string;
    stopReading: string;
    viewDetails: string;
    applyPortal: string;
    back: string;
    help: string;
    signIn: string;
    profile: string;
    home: string;
    services: string;
    opportunities: string;
    skills: string;
    dashboard: string;
    statusEligible: string;
    statusMoreInfo: string;
    statusMissing: string;
    statusRecommended: string;
  }
> = {
  en: {
    heroTitle: 'How can we help you?',
    heroSubtitle: 'Speak or type in Telugu, Hindi, or English.',
    heroTagline: 'Speak your problem. Find the right government help.',
    speakButton: 'Speak your problem',
    inputPlaceholder: 'Type your question here...',
    askButton: 'Send',
    sendLabel: 'Send message',
    exploreServices: 'Government Help',
    exploreOpportunities: 'Find Opportunities',
    assistantTitle: 'AI Helper',
    assistantSubtitle: 'Ask in your own language.',
    demoFarmerLabel: 'Farmer Help (Telugu)',
    demoFarmerQuery: 'నా పంట భారీ వర్షాల వల్ల నాశనం అయింది. నాకు ప్రభుత్వం నుంచి సహాయం కావాలి.',
    demoStudentLabel: 'Student Portals (AI & Scholarships)',
    demoStudentQuery:
      'I am a B.Tech 2nd year student in Andhra Pradesh with Python, HTML, and CSS skills interested in AI internships and scholarships.',
    howItWorksTitle: 'How it works',
    categoriesTitle: 'Choose a service',
    categoriesSubtitle: 'Tap any icon below.',
    listeningLabel: 'Listening… tap to stop',
    voiceUnsupported: 'Voice is not supported here. Please type below.',
    editTranscriptHint: 'Check or edit your words, then send',
    readAloud: 'Listen',
    stopReading: 'Stop',
    viewDetails: 'View Details',
    applyPortal: 'Open Portal',
    back: 'Back',
    help: 'Help',
    signIn: 'Sign In',
    profile: 'Profile',
    home: 'Home',
    services: 'Services',
    opportunities: 'Opportunities',
    skills: 'Skills',
    dashboard: 'My Saved',
    statusEligible: 'Eligible now',
    statusMoreInfo: 'More details needed',
    statusMissing: 'Missing requirement',
    statusRecommended: 'Recommended for you',
  },
  te: {
    heroTitle: 'మేము మీకు ఎలా సహాయం చేయగలము?',
    heroSubtitle: 'తెలుగు, హిందీ లేదా ఇంగ్లీష్‌లో మాట్లాడండి లేదా టైప్ చేయండి.',
    heroTagline: 'మీ సమస్య చెప్పండి. సరైన ప్రభుత్వ సహాయం పొందండి.',
    speakButton: 'మీ సమస్యను మాట్లాడండి',
    inputPlaceholder: 'మీ ప్రశ్నను ఇక్కడ టైప్ చేయండి...',
    askButton: 'పంపండి',
    sendLabel: 'పంపండి',
    exploreServices: 'ప్రభుత్వ సేవలు',
    exploreOpportunities: 'అవకాశాలు',
    assistantTitle: 'AI సహాయకుడు',
    assistantSubtitle: 'మీ భాషలో అడగండి.',
    demoFarmerLabel: 'రైతు సహాయం',
    demoFarmerQuery: 'నా పంట భారీ వర్షాల వల్ల నాశనం అయింది. నాకు ప్రభుత్వం నుంచి సహాయం కావాలి.',
    demoStudentLabel: 'విద్యార్థి పోర్టల్స్',
    demoStudentQuery:
      'నేను ఆంధ్రప్రదేశ్‌లో B.Tech రెండవ సంవత్సరం చదువుతున్నాను. నాకు Python, HTML, CSS వచ్చు. AI ఇంటర్న్‌షిప్‌లు మరియు స్కాలర్‌షిప్‌ల గురించి తెలియజేయండి.',
    howItWorksTitle: 'ఎలా పనిచేస్తుంది',
    categoriesTitle: 'సేవను ఎంచుకోండి',
    categoriesSubtitle: 'ఏదైనా ఒక కార్డుపై నొక్కండి.',
    listeningLabel: 'వింటున్నాము… ఆపడానికి నొక్కండి',
    voiceUnsupported: 'ఇక్కడ వాయిస్ పనిచేయదు. దయచేసి టైప్ చేయండి.',
    editTranscriptHint: 'సరిచూసి పంపండి',
    readAloud: 'వినండి',
    stopReading: 'ఆపండి',
    viewDetails: 'వివరాలు చూడండి',
    applyPortal: 'పోర్టల్ తెరవండి',
    back: 'వెనుకకు',
    help: 'సహాయం',
    signIn: 'సైన్ ఇన్',
    profile: 'ప్రొఫైల్',
    home: 'హోమ్',
    services: 'సేవలు',
    opportunities: 'అవకాశాలు',
    skills: 'నైపుణ్యాలు',
    dashboard: 'నా సేవ్ చేసినవి',
    statusEligible: 'ఇప్పుడు అర్హులు',
    statusMoreInfo: 'మరిన్ని వివరాలు అవసరం',
    statusMissing: 'అర్హత లేదు',
    statusRecommended: 'మీకు సూచించినది',
  },
  hi: {
    heroTitle: 'हम आपकी क्या मदद कर सकते हैं?',
    heroSubtitle: 'तेलुगु, हिंदी या अंग्रेज़ी में बोलें या लिखें।',
    heroTagline: 'अपनी समस्या बोलें। सही सरकारी मदद पाएं।',
    speakButton: 'अपनी समस्या बोलें',
    inputPlaceholder: 'अपना प्रश्न यहाँ लिखें...',
    askButton: 'भेजें',
    sendLabel: 'संदेश भेजें',
    exploreServices: 'सरकारी सेवाएँ',
    exploreOpportunities: 'अवसर खोजें',
    assistantTitle: 'AI सहायक',
    assistantSubtitle: 'अपनी भाषा में पूछें।',
    demoFarmerLabel: 'किसान मदद',
    demoFarmerQuery: 'मेरी फसल भारी बारिश से खराब हो गई है। क्या मुझे सरकार से सहायता मिल सकती है?',
    demoStudentLabel: 'छात्र पोर्टल',
    demoStudentQuery:
      'मैं आंध्र प्रदेश में B.Tech द्वितीय वर्ष का छात्र हूं। मुझे Python, HTML, CSS आता है और AI इंटर्नशिप व छात्रवृत्ति की जानकारी चाहिए।',
    howItWorksTitle: 'यह कैसे काम करता है',
    categoriesTitle: 'सेवा चुनें',
    categoriesSubtitle: 'नीचे किसी भी कार्ड पर टैप करें।',
    listeningLabel: 'सुन रहे हैं… रोकने के लिए टैप करें',
    voiceUnsupported: 'यहाँ वॉइस उपलब्ध नहीं है। कृपया टाइप करें।',
    editTranscriptHint: 'जाँचें और फिर भेजें',
    readAloud: 'सुनें',
    stopReading: 'रोकें',
    viewDetails: 'विवरण देखें',
    applyPortal: 'पोर्टल खोलें',
    back: 'वापस',
    help: 'मदद',
    signIn: 'साइन इन',
    profile: 'प्रोफ़ाइल',
    home: 'होम',
    services: 'सेवाएँ',
    opportunities: 'अवसर',
    skills: 'कौशल',
    dashboard: 'मेरा सेव किया',
    statusEligible: 'अभी पात्र',
    statusMoreInfo: 'और जानकारी चाहिए',
    statusMissing: 'आवश्यक शर्त पूरी नहीं',
    statusRecommended: 'आपके लिए सुझाव',
  },
};

export const HOME_CATEGORIES: {
  id: 'farmer' | 'education' | 'jobs' | 'scholarships' | 'skills' | 'health' | 'housing' | 'certificates' | 'assistance';
  labels: Record<LanguageCode, string>;
}[] = [
  { id: 'farmer', labels: { en: 'Farmer Help', te: 'రైతు సహాయం', hi: 'किसान मदद' } },
  { id: 'education', labels: { en: 'Education', te: 'విద్య', hi: 'शिक्षा' } },
  { id: 'jobs', labels: { en: 'Jobs', te: 'ఉద్యోగాలు', hi: 'नौकरियाँ' } },
  { id: 'scholarships', labels: { en: 'Scholarships', te: 'స్కాలర్‌షిప్‌లు', hi: 'छात्रवृत्ति' } },
  { id: 'skills', labels: { en: 'Skill Development', te: 'నైపుణ్య అభివృద్ధి', hi: 'कौशल विकास' } },
  { id: 'health', labels: { en: 'Health', te: 'ఆరోగ్యం', hi: 'स्वास्थ्य' } },
  { id: 'housing', labels: { en: 'Housing', te: 'గృహ నిర్మాణం', hi: 'आवास' } },
  { id: 'certificates', labels: { en: 'Certificates', te: 'సర్టిఫికెట్లు', hi: 'प्रमाणपत्र' } },
  { id: 'assistance', labels: { en: 'Government Assistance', te: 'ప్రభుత్వ సహాయం', hi: 'सरकारी सहायता' } },
];

export const CATEGORY_META: {
  id: CategoryId;
  label: string;
  shortDesc: string;
  image?: string;
}[] = [
  {
    id: 'agriculture',
    label: 'Farmer Help',
    shortDesc: 'Crop damage relief & insurance',
    image: '/src/assets/images/category_agriculture_1797935817946.jpg',
  },
  {
    id: 'education',
    label: 'Education & Scholarships',
    shortDesc: 'Student aid & fee support',
    image: '/src/assets/images/category_education_1797935815529.jpg',
  },
  {
    id: 'skills',
    label: 'Skill Development',
    shortDesc: 'Free training & courses',
    image: '/src/assets/images/category_skills_1797935818865.jpg',
  },
  {
    id: 'jobs',
    label: 'Government Jobs',
    shortDesc: 'Official job portals',
  },
  {
    id: 'internships',
    label: 'Internships',
    shortDesc: 'Student internships & fellowships',
  },
  {
    id: 'health',
    label: 'Health',
    shortDesc: 'Medical & hospital support',
  },
  {
    id: 'housing',
    label: 'Housing',
    shortDesc: 'Home & pension schemes',
  },
  {
    id: 'certificates',
    label: 'Certificates',
    shortDesc: 'Income, caste & DigiLocker',
  },
  {
    id: 'finance',
    label: 'Financial Help',
    shortDesc: 'Loans & credit schemes',
  },
  {
    id: 'women_child',
    label: 'Women & Child',
    shortDesc: 'Welfare & savings schemes',
  },
];
