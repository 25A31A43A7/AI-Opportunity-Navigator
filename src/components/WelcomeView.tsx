import { useState } from 'react';
import { AuthForm, type AuthModalMode } from './AuthForm';
import type { LanguageCode } from '../lib/types';

interface WelcomeViewProps {
  language: LanguageCode;
  initialMode?: AuthModalMode;
  onGoogleSignIn: () => Promise<void>;
  onOtpSuccess: () => Promise<void>;
}

const WELCOME_COPY: Record<
  LanguageCode,
  {
    title: string;
    subtitle: string;
    highlights: [string, string, string];
    imageAlt: string;
    footnote: string;
  }
> = {
  en: {
    title: 'Welcome to AI Opportunity Navigator',
    subtitle:
      'Sign in or register to access government schemes, scholarships, jobs, and step-by-step guidance in your own language.',
    highlights: ['Telugu, Hindi & English', 'Mobile OTP verification', 'Guided eligibility checks'],
    imageAlt: 'Citizens visiting a bright modern public service center in India',
    footnote: 'Portal details open only after you sign in or register.',
  },
  te: {
    title: 'AI Opportunity Navigator కు స్వాగతం',
    subtitle:
      'మీ భాషలో ప్రభుత్వ పథకాలు, స్కాలర్‌షిప్‌లు, ఉద్యోగాలు మరియు మార్గదర్శకత్వం పొందడానికి సైన్ ఇన్ లేదా రిజిస్టర్ చేసుకోండి.',
    highlights: ['తెలుగు, హిందీ & ఇంగ్లీష్', 'మొబైల్ OTP ధృవీకరణ', 'సరళమైన అర్హత తనిఖీ'],
    imageAlt: 'ఆధునిక ప్రజా సేవా కేంద్రంలో పౌరులు',
    footnote: 'పోర్టల్ వివరాలు లాగిన్ అయిన తర్వాతే కనిపిస్తాయి.',
  },
  hi: {
    title: 'AI Opportunity Navigator में आपका स्वागत है',
    subtitle:
      'अपनी भाषा में सरकारी योजनाओं, छात्रवृत्तियों, नौकरियों और मार्गदर्शन के लिए साइन इन या रजिस्टर करें।',
    highlights: ['तेलुगु, हिंदी और अंग्रेज़ी', 'मोबाइल OTP सत्यापन', 'सरल पात्रता जाँच'],
    imageAlt: 'आधुनिक जन सेवा केंद्र में नागरिक',
    footnote: 'पोर्टल विवरण साइन इन करने के बाद ही खुलेंगे।',
  },
};

export function WelcomeView({
  language,
  initialMode = 'login',
  onGoogleSignIn,
  onOtpSuccess,
}: WelcomeViewProps) {
  const copy = WELCOME_COPY[language];
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 sm:py-12 lg:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Welcome Visual Panel */}
        <section className="lg:col-span-7 relative rounded-2xl overflow-hidden bg-[#0F2744] min-h-[260px] sm:min-h-[340px] lg:min-h-[560px] flex flex-col justify-end">
          {!imgFailed ? (
            <img
              src="/src/assets/images/hero_civic_platform_1797935816379.jpg"
              alt={copy.imageAlt}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-br from-[#0F2744] via-[#17365D] to-[#0F766E]"
            />
          )}

          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#091829]/92 via-[#091829]/72 to-[#091829]/52 lg:via-[#091829]/58 lg:to-[#091829]/15"
          />

          <div className="relative z-10 p-6 sm:p-8 lg:p-10 space-y-4">
            <h1 className="font-display font-bold text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.12] tracking-tight text-white max-w-xl">
              {copy.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-100 leading-relaxed max-w-lg">
              {copy.subtitle}
            </p>
            <div className="pt-2.5 border-t border-white/25 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-3 gap-y-1 text-xs sm:text-[13px] font-medium text-white/95">
              <span>{copy.highlights[0]}</span>
              <span aria-hidden="true" className="hidden sm:inline text-white/50">·</span>
              <span>{copy.highlights[1]}</span>
              <span aria-hidden="true" className="hidden sm:inline text-white/50">·</span>
              <span>{copy.highlights[2]}</span>
            </div>
          </div>
        </section>

        {/* Direct Login / Register Card */}
        <section
          aria-label="Citizen sign in and registration"
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 shadow-sm flex flex-col justify-center"
        >
          <AuthForm
            initialMode={initialMode}
            onGoogleSignIn={onGoogleSignIn}
            onOtpSuccess={onOtpSuccess}
            showHeader={true}
            showGuestOption={false}
          />
          <p className="mt-4 text-center text-xs text-slate-500">
            {copy.footnote}
          </p>
        </section>
      </div>
    </div>
  );
}
