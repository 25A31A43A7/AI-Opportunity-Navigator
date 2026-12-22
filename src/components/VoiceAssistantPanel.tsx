import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  RotateCcw,
  Loader2,
  Sprout,
  GraduationCap,
  Briefcase,
  Award,
  BookOpen,
  HeartPulse,
  Home,
  FileText,
  Landmark,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { optionalAuthFetch } from '../lib/firebase';
import {
  LANGUAGE_LABELS,
  SPEECH_LANG_MAP,
  UI_TEXT,
  detectLanguage,
} from '../lib/language';
import { PortalEligibilityGate } from './PortalEligibilityGate';
import type {
  CategoryId,
  ChatMessage,
  CitizenProfile,
  LanguageCode,
  OpportunityRecord,
} from '../lib/types';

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

interface VoiceAssistantPanelProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  profile: CitizenProfile;
  queuedPrompt?: { text: string; fromVoice: boolean; nonce: number } | null;
  onSelectRecord: (record: OpportunityRecord) => void;
  confirmedPortalKeys: string[];
  onTogglePortalConfirmed: (key: string) => void;
  onOpenFarmerModule: () => void;
  onOpenOpportunities: () => void;
  onConversationSaved?: () => void;
}

const CAT_ICON: Record<CategoryId, typeof Sprout> = {
  agriculture: Sprout,
  education: GraduationCap,
  jobs: Briefcase,
  internships: Award,
  skills: BookOpen,
  health: HeartPulse,
  housing: Home,
  certificates: FileText,
  finance: Landmark,
  women_child: Users,
};

export function VoiceAssistantPanel({
  language,
  onLanguageChange,
  profile,
  queuedPrompt,
  onSelectRecord,
  confirmedPortalKeys,
  onTogglePortalConfirmed,
  onOpenFarmerModule,
  onOpenOpportunities,
  onConversationSaved,
}: VoiceAssistantPanelProps) {
  const t = UI_TEXT[language];
  const [input, setInput] = useState('');
  const [recognizedFromVoice, setRecognizedFromVoice] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [matchedMap, setMatchedMap] = useState<Record<string, OpportunityRecord[]>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(true);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const lastNonceRef = useRef<number | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    if (!w.SpeechRecognition && !w.webkitSpeechRecognition) {
      setVoiceSupported(false);
    }
    return () => {
      recognitionRef.current?.stop();
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const sendMessage = useCallback(
    async (overrideText?: string, overrideLang?: LanguageCode, fromVoice = false) => {
      const query = (overrideText ?? input).trim();
      if (!query || loading) return;

      const detected = detectLanguage(query);
      const activeLang = overrideLang ?? (detected !== 'en' ? detected : language);
      if (activeLang !== language) {
        onLanguageChange(activeLang);
      }

      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        text: query,
        language: activeLang,
        timestamp: new Date().toISOString(),
        recognizedFromVoice: fromVoice || recognizedFromVoice,
      };

      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setRecognizedFromVoice(false);
      setError(null);
      setLoading(true);

      try {
        const res = await optionalAuthFetch('/api/assistant/chat', {
          method: 'POST',
          body: JSON.stringify({
            message: query,
            language: activeLang,
            history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
            profile,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Could not reach the AI helper.');
        }
        const assistantMsg: ChatMessage = data.message;
        setMessages((prev) => [...prev, assistantMsg]);
        if (Array.isArray(data.matchedOpportunities) && data.matchedOpportunities.length > 0) {
          setMatchedMap((prev) => ({ ...prev, [assistantMsg.id]: data.matchedOpportunities }));
        }
        onConversationSaved?.();
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to get a reply. Please try again.'
        );
      } finally {
        setLoading(false);
      }
    },
    [input, loading, language, messages, onLanguageChange, onConversationSaved, profile, recognizedFromVoice]
  );

  useEffect(() => {
    if (queuedPrompt && queuedPrompt.nonce !== lastNonceRef.current) {
      lastNonceRef.current = queuedPrompt.nonce;
      void sendMessage(queuedPrompt.text, undefined, queuedPrompt.fromVoice);
    }
  }, [queuedPrompt, sendMessage]);

  useEffect(() => {
    if (messages.length > 0) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages, loading]);

  const toggleListening = () => {
    if (!voiceSupported) {
      setError(t.voiceUnsupported);
      return;
    }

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
      setVoiceSupported(false);
      setError(t.voiceUnsupported);
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = SPEECH_LANG_MAP[language];
      rec.interimResults = true;
      rec.continuous = false;
      rec.onresult = (ev) => {
        let transcript = '';
        for (let i = 0; i < ev.results.length; i++) {
          transcript += ev.results[i][0].transcript;
        }
        setInput(transcript.trim());
        setRecognizedFromVoice(true);
        const autoLang = detectLanguage(transcript);
        if (autoLang !== language && autoLang !== 'en') {
          onLanguageChange(autoLang);
        }
      };
      rec.onerror = (ev) => {
        setIsListening(false);
        setError(
          ev.error === 'not-allowed'
            ? 'Allow microphone access or type your message.'
            : 'Speech stopped. You can edit the text or try again.'
        );
      };
      rec.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = rec;
      setError(null);
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
      setError(t.voiceUnsupported);
    }
  };

  const toggleSpeak = (msg: ChatMessage) => {
    if (!('speechSynthesis' in window)) {
      setError('Audio playback is not supported on this browser.');
      return;
    }
    if (speakingId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(msg.text);
    utter.lang = SPEECH_LANG_MAP[msg.language] ?? 'en-IN';
    utter.rate = 0.96;
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    setSpeakingId(msg.id);
    window.speechSynthesis.speak(utter);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage();
  };

  return (
    <section
      id="assistant-workspace"
      aria-labelledby="assistant-heading"
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs scroll-mt-24"
    >
      {/* Simple Header */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 bg-[#F3F6F9]">
        <div>
          <h2 id="assistant-heading" className="font-display font-bold text-base text-[#0F2744]">
            {t.assistantTitle}
          </h2>
          <p className="text-xs text-slate-600">{t.assistantSubtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center p-0.5 bg-white border border-slate-200 rounded-xl" role="group" aria-label="Language">
            {(['en', 'te', 'hi'] as LanguageCode[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onLanguageChange(code)}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  language === code
                    ? 'bg-[#0F766E] text-white font-semibold'
                    : 'text-[#0F2744] hover:bg-slate-100'
                }`}
              >
                {LANGUAGE_LABELS[code].native}
              </button>
            ))}
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setMatchedMap({});
                setError(null);
              }}
              aria-label="New chat"
              title="New chat"
              className="h-9 w-9 inline-flex items-center justify-center text-slate-600 hover:text-[#0F2744] hover:bg-white rounded-xl border border-transparent hover:border-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Messaging Thread */}
      <div className="px-4 sm:px-5 py-5 space-y-5 min-h-[200px] max-h-[560px] overflow-y-auto bg-white">
        {messages.map((msg) => {
          const matched = (matchedMap[msg.id] ?? []).slice(0, 3);
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} gap-3`}
            >
              <div
                className={`max-w-[90%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed whitespace-pre-line ${
                  isUser
                    ? 'bg-[#0F2744] text-white rounded-br-sm'
                    : 'bg-[#F3F6F9] text-[#0F2744] border border-slate-200 rounded-bl-sm'
                }`}
              >
                <div>{msg.text}</div>

                {!isUser && (
                  <div className="mt-2.5 pt-2 border-t border-slate-200/80 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleSpeak(msg)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer min-h-[32px]"
                    >
                      {speakingId === msg.id ? (
                        <>
                          <VolumeX className="w-4 h-4" />
                          {t.stopReading}
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-4 h-4" />
                          {t.readAloud}
                        </>
                      )}
                    </button>
                    <span className="text-[11px] text-slate-500">Demo guide</span>
                  </div>
                )}
              </div>

              {/* Clean Result Cards (up to 3) */}
              {!isUser && matched.length > 0 && (
                <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {matched.map((rec) => {
                    const Icon = CAT_ICON[rec.category] ?? Landmark;
                    const title =
                      language === 'te' && rec.nameTe
                        ? rec.nameTe
                        : language === 'hi' && rec.nameHi
                        ? rec.nameHi
                        : rec.name;
                    return (
                      <div
                        key={rec.id}
                        className="bg-white border border-slate-200 hover:border-[#0F766E] rounded-2xl p-4 flex flex-col justify-between gap-3 transition-colors"
                      >
                        <div className="space-y-2">
                          <span className="w-9 h-9 rounded-xl bg-[#F0FDFA] text-[#0F766E] inline-flex items-center justify-center">
                            <Icon className="w-5 h-5" aria-hidden="true" />
                          </span>
                          <div className="font-display font-semibold text-sm text-[#0F2744] leading-snug">
                            {title}
                          </div>
                        </div>

                        <div className="space-y-2 pt-2 border-t border-slate-100">
                          <PortalEligibilityGate
                            idKey={`chat-${msg.id}-${rec.id}`}
                            criteriaText={rec.eligibilitySummary}
                            checked={confirmedPortalKeys.includes(`opp-${rec.id}`)}
                            onToggleChecked={() => onTogglePortalConfirmed(`opp-${rec.id}`)}
                            portalUrl={rec.officialUrl}
                            portalLabel={t.applyPortal}
                            compact
                          />
                          <button
                            type="button"
                            onClick={() => onSelectRecord(rec)}
                            className="w-full min-h-[36px] px-3 rounded-lg bg-[#F3F6F9] hover:bg-slate-200 text-xs font-semibold text-[#0F2744] cursor-pointer"
                          >
                            {t.viewDetails}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Contextual Action Buttons */}
              {!isUser && msg.intent === 'farmer_disaster' && (
                <button
                  type="button"
                  onClick={onOpenFarmerModule}
                  className="min-h-[42px] px-4 rounded-xl bg-[#F0FDFA] border border-[#0F766E]/30 text-sm font-semibold text-[#0F766E] hover:bg-[#CCFBF1]/60 cursor-pointer"
                >
                  Open Step-by-Step Farmer Help →
                </button>
              )}
              {!isUser &&
                (msg.intent === 'internship_discovery' || msg.intent === 'scholarship_discovery') && (
                  <button
                    type="button"
                    onClick={onOpenOpportunities}
                    className="min-h-[42px] px-4 rounded-xl bg-[#F0FDFA] border border-[#0F766E]/30 text-sm font-semibold text-[#0F766E] hover:bg-[#CCFBF1]/60 cursor-pointer"
                  >
                    Enter Student Details &amp; Find Apply Portals →
                  </button>
                )}

              {/* Quick tap follow-up chips */}
              {!isUser && msg.followUpQuestions && msg.followUpQuestions.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {msg.followUpQuestions.slice(0, 3).map((fq) => (
                    <button
                      key={fq}
                      type="button"
                      onClick={() => void sendMessage(fq)}
                      className="text-left text-xs font-medium text-[#0F2744] bg-white border border-slate-200 hover:border-[#0F766E] rounded-xl px-3.5 py-2 cursor-pointer"
                    >
                      {fq}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {loading && (
          <div className="inline-flex items-center gap-2 text-sm text-[#0F2744] bg-[#F3F6F9] border border-slate-200 rounded-2xl px-4 py-3">
            <Loader2 className="w-4 h-4 animate-spin text-[#0F766E]" />
            Finding help…
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Bottom Input Bar */}
      <form onSubmit={handleSubmit} className="p-3 sm:p-4 border-t border-slate-200 bg-[#F3F6F9] space-y-2">
        {recognizedFromVoice && (
          <div className="text-xs text-[#0F766E] font-medium px-1">
            {t.editTranscriptHint}
          </div>
        )}
        {error && (
          <div className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
            {error}
          </div>
        )}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleListening}
            aria-label={isListening ? 'Stop voice' : t.speakButton}
            className={`shrink-0 h-12 w-12 rounded-xl inline-flex items-center justify-center transition-colors cursor-pointer ${
              isListening
                ? 'bg-red-600 text-white'
                : 'bg-[#0F766E] text-white hover:bg-[#0D9488]'
            }`}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <label htmlFor="assistant-chat-input" className="sr-only">
            {t.inputPlaceholder}
          </label>
          <input
            id="assistant-chat-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isListening ? t.listeningLabel : t.inputPlaceholder}
            className="flex-1 h-12 px-4 rounded-xl bg-white border border-slate-300 text-sm text-[#0F2744] placeholder:text-slate-400 focus:border-[#0F766E] min-w-0"
          />

          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label={t.sendLabel}
            className="shrink-0 h-12 w-12 sm:w-auto sm:px-5 rounded-xl bg-[#0F2744] hover:bg-[#17365D] disabled:opacity-40 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t.askButton}</span>
          </button>
        </div>
        <p className="text-[11px] text-slate-500 px-1">
          Audio is never stored. Never enter Aadhaar numbers, bank passwords, or OTPs.
        </p>
      </form>
    </section>
  );
}
