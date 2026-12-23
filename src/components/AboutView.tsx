import { ArrowLeft, Globe, ShieldCheck, CheckCircle2, ExternalLink } from 'lucide-react';
import type { LanguageConfig } from '../lib/types';

interface AboutViewProps {
  languages: LanguageConfig[];
  showOfficialPortals?: boolean;
  onBackToSignIn?: () => void;
}

export function AboutView({
  languages,
  showOfficialPortals = true,
  onBackToSignIn,
}: AboutViewProps) {
  const langs =
    languages.length > 0
      ? languages
      : [
          { code: 'en', name: 'English', nativeName: 'English', status: 'active', speechCode: 'en-IN' },
          { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', status: 'active', speechCode: 'te-IN' },
          { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', status: 'active', speechCode: 'hi-IN' },
          { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', status: 'planned_bhashini', speechCode: 'ta-IN' },
        ];

  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {onBackToSignIn && (
        <button
          type="button"
          onClick={onBackToSignIn}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Sign In
        </button>
      )}
      <div className="space-y-2">
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#0F2744]">
          Help &amp; Privacy
        </h1>
        <p className="text-sm sm:text-base text-slate-600">
          Speak your problem. Find verified government help and apply on official portals.
        </p>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <CheckCircle2 className="w-6 h-6 text-[#0F766E]" aria-hidden="true" />
          <h2 className="font-display font-bold text-base text-[#0F2744]">Simple &amp; Clear</h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Eligibility is checked with clear rules, never guesswork.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <ShieldCheck className="w-6 h-6 text-[#0F766E]" aria-hidden="true" />
          <h2 className="font-display font-bold text-base text-[#0F2744]">Safe &amp; Private</h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Never asks for Aadhaar, OTP, or bank passwords. Voice is never saved.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
          <Globe className="w-6 h-6 text-[#0F766E]" aria-hidden="true" />
          <h2 className="font-display font-bold text-base text-[#0F2744]">Your Language</h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Works in Telugu, Hindi, and English. Ready for BHASHINI expansion.
          </p>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
        <h2 className="font-display font-bold text-lg text-[#0F2744]">Supported Languages</h2>
        <div className="divide-y divide-slate-100">
          {langs.map((lang) => (
            <div key={lang.code} className="py-3 flex items-center justify-between text-sm">
              <span className="font-semibold text-[#0F2744]">
                {lang.name} <span className="font-normal text-slate-500">({lang.nativeName})</span>
              </span>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                  lang.status === 'active'
                    ? 'bg-[#DCFCE7] text-[#166534]'
                    : 'bg-[#F3F6F9] text-slate-600'
                }`}
              >
                {lang.status === 'active' ? 'Active' : 'Coming soon'}
              </span>
            </div>
          ))}
        </div>
      </section>

      {showOfficialPortals && (
        <section className="bg-[#F3F6F9] border border-slate-200 rounded-2xl p-5 space-y-3">
          <h2 className="font-display font-bold text-base text-[#0F2744]">Official Portals</h2>
          <p className="text-xs text-slate-600">
            This demo links directly to official websites. Always apply only on government portals.
          </p>
          <div className="flex flex-wrap gap-3 text-sm font-semibold text-[#0F766E]">
            {[
              { label: 'myScheme', url: 'https://www.myscheme.gov.in' },
              { label: 'UMANG', url: 'https://www.umang.gov.in' },
              { label: 'PMFBY', url: 'https://pmfby.gov.in' },
              { label: 'BHASHINI', url: 'https://bhashini.gov.in' },
            ].map((p) => (
              <a
                key={p.label}
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 inline-flex items-center gap-1.5 hover:border-[#0F766E]"
              >
                {p.label}
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
