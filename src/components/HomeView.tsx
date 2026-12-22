import {
  Sprout,
  GraduationCap,
  Briefcase,
  Award,
  BookOpen,
  HeartPulse,
  Home,
  FileText,
  Handshake,
  Mic,
  MicOff,
  Send,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { HOME_CATEGORIES, SPEECH_LANG_MAP, UI_TEXT, detectLanguage } from '../lib/language';
import { VoiceAssistantPanel } from './VoiceAssistantPanel';
import type { CategoryId, CitizenProfile, LanguageCode, OpportunityRecord } from '../lib/types';
import type { PageRoute } from './Navbar';

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
}

interface HomeViewProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  profile: CitizenProfile;
  onNavigate: (page: PageRoute, category?: CategoryId) => void;
  onOpenOpportunityFilter: (filter: 'ALL' | 'education' | 'jobs' | 'internships' | 'skills') => void;
  onSelectRecord: (record: OpportunityRecord) => void;
  confirmedPortalKeys: string[];
  onTogglePortalConfirmed: (key: string) => void;
  onConversationSaved?: () => void;
}

const HOME_ICON_MAP = {
  farmer: Sprout,
  education: GraduationCap,
  jobs: Briefcase,
  scholarships: Award,
  skills: BookOpen,
  health: HeartPulse,
  housing: Home,
  certificates: FileText,
  assistance: Handshake,
};

export function HomeView({
  language,
  onLanguageChange,
  profile,
  onNavigate,
  onOpenOpportunityFilter,
  onSelectRecord,
  confirmedPortalKeys,
  onTogglePortalConfirmed,
  onConversationSaved,
}: HomeViewProps) {
  const t = UI_TEXT[language];
  const [queryText, setQueryText] = useState('');
  const [queuedPrompt, setQueuedPrompt] = useState<{ text: string; fromVoice: boolean; nonce: number } | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const launchPrompt = (text: string, fromVoice = false) => {
    const clean = text.trim();
    if (!clean) return;
    setChatOpen(true);
    setQueuedPrompt({ text: clean, fromVoice, nonce: Date.now() });
    setQueryText('');
    setVoiceNote(null);
    setTimeout(() => {
      document.getElementById('assistant-workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    launchPrompt(queryText, false);
  };

  const handleSpeakClick = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceNote(t.voiceUnsupported);
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = SPEECH_LANG_MAP[language];
      rec.interimResults = true;
      rec.continuous = false;
      let latest = '';

      rec.onresult = (ev) => {
        let transcript = '';
        for (let i = 0; i < ev.results.length; i++) {
          transcript += ev.results[i][0].transcript;
        }
        latest = transcript.trim();
        setQueryText(latest);
        const autoLang = detectLanguage(latest);
        if (autoLang !== language && autoLang !== 'en') {
          onLanguageChange(autoLang);
        }
      };

      rec.onerror = (ev) => {
        setIsListening(false);
        if (ev.error === 'not-allowed') {
          setVoiceNote('Please allow microphone access or type your question below.');
        } else {
          setVoiceNote('Could not hear clearly. Please try again or type below.');
        }
      };

      rec.onend = () => {
        setIsListening(false);
        if (latest) {
          setVoiceNote(t.editTranscriptHint);
        }
      };

      recognitionRef.current = rec;
      setVoiceNote(t.listeningLabel);
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
      setVoiceNote(t.voiceUnsupported);
    }
  };

  const handleCategoryClick = (
    id: (typeof HOME_CATEGORIES)[number]['id']
  ) => {
    switch (id) {
      case 'farmer':
        onNavigate('farmer');
        break;
      case 'education':
        onNavigate('services', 'education');
        break;
      case 'jobs':
        onOpenOpportunityFilter('jobs');
        break;
      case 'scholarships':
        onOpenOpportunityFilter('education');
        break;
      case 'skills':
        onNavigate('skills');
        break;
      case 'health':
        onNavigate('services', 'health');
        break;
      case 'housing':
        onNavigate('services', 'housing');
        break;
      case 'certificates':
        onNavigate('services', 'certificates');
        break;
      case 'assistance':
        onNavigate('services');
        break;
    }
  };

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-12 space-y-12">
      {/* Main Citizen Action Section */}
      <section className="flex flex-col items-center text-center space-y-6">
        <h1 className="font-display font-bold text-[clamp(2rem,5vw,3rem)] leading-[1.15] tracking-tight text-[#0F2744]">
          {t.heroTitle}
        </h1>

        <p className="text-base text-slate-600">
          {t.heroSubtitle}
        </p>

        {/* Prominent Microphone Button */}
        <div className="flex flex-col items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleSpeakClick}
            aria-label={isListening ? t.listeningLabel : t.speakButton}
            className={`group inline-flex flex-col items-center justify-center w-36 h-36 sm:w-40 sm:h-40 rounded-full text-white transition-all cursor-pointer shadow-sm focus-visible:outline-4 focus-visible:outline-offset-4 ${
              isListening
                ? 'bg-red-600 hover:bg-red-700 ring-8 ring-red-100'
                : 'bg-[#0F766E] hover:bg-[#0D9488] ring-8 ring-[#F0FDFA]'
            }`}
          >
            {isListening ? (
              <MicOff className="w-11 h-11 mb-2" aria-hidden="true" />
            ) : (
              <Mic className="w-11 h-11 mb-2" aria-hidden="true" />
            )}
            <span className="text-xs sm:text-[13px] font-semibold leading-tight px-3 text-center">
              {isListening ? t.listeningLabel : t.speakButton}
            </span>
          </button>
          {voiceNote && (
            <p className={`text-xs font-medium ${isListening ? 'text-red-700' : 'text-[#0F766E]'}`}>
              {voiceNote}
            </p>
          )}
        </div>

        {/* Simple Text Input with Send Icon */}
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-xl flex items-center gap-2 bg-white border-2 border-slate-200 focus-within:border-[#0F766E] rounded-2xl p-2 shadow-sm"
        >
          <label htmlFor="home-question-input" className="sr-only">
            {t.inputPlaceholder}
          </label>
          <input
            id="home-question-input"
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder={t.inputPlaceholder}
            className="flex-1 h-12 px-3 bg-transparent text-base text-[#0F2744] placeholder:text-slate-400 focus:outline-none min-w-0"
          />
          <button
            type="submit"
            disabled={!queryText.trim()}
            aria-label={t.sendLabel}
            className="h-12 w-12 sm:w-auto sm:px-5 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] disabled:bg-slate-200 disabled:text-slate-500 text-white font-semibold inline-flex items-center justify-center gap-2 shrink-0 transition-colors cursor-pointer"
          >
            <Send className="w-5 h-5" aria-hidden="true" />
            <span className="hidden sm:inline text-sm">{t.askButton}</span>
          </button>
        </form>
      </section>

      {/* Live Messaging Assistant (Expands cleanly when used or tapped) */}
      {(chatOpen || queuedPrompt) && (
        <section>
          <VoiceAssistantPanel
            language={language}
            onLanguageChange={onLanguageChange}
            profile={profile}
            queuedPrompt={queuedPrompt}
            onSelectRecord={onSelectRecord}
            confirmedPortalKeys={confirmedPortalKeys}
            onTogglePortalConfirmed={onTogglePortalConfirmed}
            onOpenFarmerModule={() => onNavigate('farmer')}
            onOpenOpportunities={() => onOpenOpportunityFilter('ALL')}
            onConversationSaved={onConversationSaved}
          />
        </section>
      )}

      {/* 9 Large Icon-Based Category Cards (2 cols mobile, 3 cols desktop) */}
      <section className="space-y-4">
        <h2 className="font-display font-bold text-xl text-[#0F2744] text-center sm:text-left">
          {t.categoriesTitle}
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 sm:gap-4">
          {HOME_CATEGORIES.map((cat) => {
            const Icon = HOME_ICON_MAP[cat.id];
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryClick(cat.id)}
                className="group bg-[#F3F6F9] hover:bg-white border border-slate-200 hover:border-[#0F766E] rounded-2xl p-5 sm:p-6 flex flex-col items-center justify-center text-center gap-3 min-h-[124px] transition-colors cursor-pointer shadow-xs"
              >
                <span className="w-12 h-12 rounded-xl bg-white border border-slate-200 group-hover:bg-[#F0FDFA] group-hover:border-[#0F766E]/30 text-[#0F2744] group-hover:text-[#0F766E] inline-flex items-center justify-center transition-colors">
                  <Icon className="w-6 h-6" strokeWidth={1.9} aria-hidden="true" />
                </span>
                <span className="font-display font-semibold text-[15px] sm:text-base text-[#0F2744] leading-snug">
                  {cat.labels[language]}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Demo Buttons — Easy 1-tap access to AI chat scenarios */}
      {!chatOpen && (
        <section className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setChatOpen(true);
              setQueuedPrompt({
                text: language === 'hi' ? UI_TEXT.hi.demoFarmerQuery : UI_TEXT.te.demoFarmerQuery,
                fromVoice: false,
                nonce: Date.now(),
              });
              setTimeout(() => {
                document.getElementById('assistant-workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 60);
            }}
            className="min-h-[48px] px-5 py-3 rounded-xl bg-white border border-slate-200 hover:border-[#0F766E] text-sm font-medium text-[#0F2744] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sprout className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
            {t.demoFarmerLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              setChatOpen(true);
              setQueuedPrompt({
                text: t.demoStudentQuery,
                fromVoice: false,
                nonce: Date.now(),
              });
              setTimeout(() => {
                document.getElementById('assistant-workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 60);
            }}
            className="min-h-[48px] px-5 py-3 rounded-xl bg-white border border-slate-200 hover:border-[#0F766E] text-sm font-medium text-[#0F2744] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <GraduationCap className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
            {t.demoStudentLabel}
          </button>
        </section>
      )}
    </div>
  );
}
