import {
  Sprout,
  CloudRain,
  Waves,
  Sun,
  ShieldCheck,
  Landmark,
  Mic,
  MicOff,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { SPEECH_LANG_MAP } from '../lib/language';
import { PortalEligibilityGate } from './PortalEligibilityGate';
import {
  INDIAN_STATES,
  type FarmerAssessmentInput,
  type FarmerAssessmentResult,
  type LanguageCode,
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

interface FarmerAssistantViewProps {
  language: LanguageCode;
  confirmedPortalKeys: string[];
  onTogglePortalConfirmed: (key: string) => void;
  onBack: () => void;
}

const STEP1_OPTIONS: {
  id: string;
  label: string;
  disasterType: FarmerAssessmentInput['disasterType'];
  defaultInsured?: FarmerAssessmentInput['insuredUnderPMFBY'];
  icon: typeof CloudRain;
}[] = [
  { id: 'heavy_rainfall', label: 'Heavy rain', disasterType: 'heavy_rainfall', icon: CloudRain },
  { id: 'flood', label: 'Flood', disasterType: 'flood', icon: Waves },
  { id: 'drought', label: 'Drought', disasterType: 'drought', icon: Sun },
  { id: 'crop_damage', label: 'Crop damage', disasterType: 'heavy_rainfall', icon: Sprout },
  { id: 'crop_insurance', label: 'Crop insurance', disasterType: 'heavy_rainfall', defaultInsured: 'yes', icon: ShieldCheck },
  { id: 'financial_help', label: 'Financial assistance', disasterType: 'drought', defaultInsured: 'unsure', icon: Landmark },
];

export function FarmerAssistantView({
  language,
  confirmedPortalKeys,
  onTogglePortalConfirmed,
  onBack,
}: FarmerAssistantViewProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedOption, setSelectedOption] = useState<string>('heavy_rainfall');
  const [form, setForm] = useState<FarmerAssessmentInput>({
    state: 'Andhra Pradesh',
    district: '',
    village: '',
    crop: '',
    disasterType: 'heavy_rainfall',
    damageDate: new Date().toISOString().slice(0, 10),
    landAcres: '',
    insuredUnderPMFBY: 'unsure',
    hasLandDocs: 'yes',
  });
  const [result, setResult] = useState<FarmerAssessmentResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handleVoiceHelper = () => {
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
      setVoiceNote('Voice is not supported here. Please tap the buttons below.');
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = SPEECH_LANG_MAP[language];
      rec.interimResults = false;
      rec.continuous = false;
      rec.onresult = (ev) => {
        const text = ev.results[0]?.[0]?.transcript?.toLowerCase() ?? '';
        setVoiceNote(`Heard: "${text}"`);
        if (text.includes('flood') || text.includes('వరద') || text.includes('बाढ़')) {
          setSelectedOption('flood');
          setForm((f) => ({ ...f, disasterType: 'flood' }));
          setStep(2);
        } else if (text.includes('drought') || text.includes('కరువు') || text.includes('सूखा')) {
          setSelectedOption('drought');
          setForm((f) => ({ ...f, disasterType: 'drought' }));
          setStep(2);
        } else if (text.includes('insurance') || text.includes('భీమా') || text.includes('బీమా') || text.includes('बीमा')) {
          setSelectedOption('crop_insurance');
          setForm((f) => ({ ...f, insuredUnderPMFBY: 'yes' }));
          setStep(2);
        } else if (text.includes('rain') || text.includes('వర్ష') || text.includes('बारिश')) {
          setSelectedOption('heavy_rainfall');
          setForm((f) => ({ ...f, disasterType: 'heavy_rainfall' }));
          setStep(2);
        }
      };
      rec.onerror = () => {
        setIsListening(false);
        setVoiceNote('Could not hear clearly. Please tap an option below.');
      };
      rec.onend = () => setIsListening(false);
      recognitionRef.current = rec;
      setVoiceNote('Listening… say Heavy rain, Flood, Drought, or Crop insurance');
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
      setVoiceNote('Voice is not supported here. Please tap an option below.');
    }
  };

  const runAssessment = async (overrideForm?: FarmerAssessmentInput) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/farmer/assess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(overrideForm ?? form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load farmer guidance.');
      setResult(data.assessment);
      setStep(4);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const resetFlow = () => {
    setStep(1);
    setResult(null);
    setError(null);
    setVoiceNote(null);
  };

  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F2744] hover:text-[#0F766E] min-h-[40px] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back
        </button>
        {step > 1 && (
          <button
            type="button"
            onClick={resetFlow}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F2744] min-h-[40px] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Start Over
          </button>
        )}
      </div>

      {/* Simple Header with Farmer Icon + Mic */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-4">
        <span className="w-16 h-16 rounded-2xl bg-[#F0FDFA] text-[#0F766E] inline-flex items-center justify-center mx-auto">
          <Sprout className="w-9 h-9" strokeWidth={1.8} aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#0F2744]">
            Farmer Help
          </h1>
          <p className="text-sm text-slate-600">
            Answer 3 quick questions. No scheme name needed.
          </p>
        </div>

        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={handleVoiceHelper}
            className={`min-h-[48px] px-6 rounded-full font-semibold text-sm text-white inline-flex items-center gap-2 cursor-pointer transition-colors ${
              isListening ? 'bg-red-600' : 'bg-[#0F766E] hover:bg-[#0D9488]'
            }`}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            {isListening ? 'Stop Listening' : 'Speak your problem'}
          </button>
          {voiceNote && <p className="text-xs text-[#0F766E] font-medium">{voiceNote}</p>}
        </div>

        {/* Simple Progress Dots */}
        {step < 4 && (
          <div className="flex items-center justify-center gap-2 pt-2">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={`h-2 rounded-full transition-all ${
                  n === step ? 'w-8 bg-[#0F766E]' : n < step ? 'w-4 bg-[#0F766E]/40' : 'w-4 bg-slate-200'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Step 1: What happened? */}
      {step === 1 && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <h2 className="font-display font-bold text-xl text-[#0F2744] text-center">
            1. What happened?
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {STEP1_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const selected = selectedOption === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setSelectedOption(opt.id);
                    setForm((f) => ({
                      ...f,
                      disasterType: opt.disasterType,
                      insuredUnderPMFBY: opt.defaultInsured ?? f.insuredUnderPMFBY,
                    }));
                    setStep(2);
                  }}
                  className={`min-h-[112px] p-4 rounded-2xl border-2 flex flex-col items-center justify-center text-center gap-2.5 transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#0F766E] bg-[#F0FDFA]'
                      : 'border-slate-200 bg-[#F3F6F9] hover:border-[#0F766E] hover:bg-white'
                  }`}
                >
                  <Icon className="w-7 h-7 text-[#0F766E]" aria-hidden="true" />
                  <span className="font-display font-semibold text-sm sm:text-[15px] text-[#0F2744]">
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Step 2: Where did it happen? */}
      {step === 2 && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <h2 className="font-display font-bold text-xl text-[#0F2744] text-center">
            2. Where did it happen?
          </h2>
          <div className="space-y-4 max-w-md mx-auto">
            <div>
              <label htmlFor="farm-state" className="block text-sm font-semibold text-[#0F2744] mb-1.5">
                State
              </label>
              <select
                id="farm-state"
                value={form.state}
                onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
                className="w-full h-12 px-3 rounded-xl border border-slate-300 text-base bg-white text-[#0F2744]"
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="farm-district" className="block text-sm font-semibold text-[#0F2744] mb-1.5">
                District (optional)
              </label>
              <input
                id="farm-district"
                type="text"
                value={form.district}
                onChange={(e) => setForm((f) => ({ ...f, district: e.target.value }))}
                placeholder="e.g., Guntur"
                className="w-full h-12 px-3.5 rounded-xl border border-slate-300 text-base text-[#0F2744]"
              />
            </div>
            <div>
              <label htmlFor="farm-crop" className="block text-sm font-semibold text-[#0F2744] mb-1.5">
                Crop name (optional)
              </label>
              <input
                id="farm-crop"
                type="text"
                value={form.crop}
                onChange={(e) => setForm((f) => ({ ...f, crop: e.target.value }))}
                placeholder="e.g., Paddy, Cotton"
                className="w-full h-12 px-3.5 rounded-xl border border-slate-300 text-base text-[#0F2744]"
              />
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="h-12 px-5 rounded-xl border border-slate-300 text-sm font-semibold text-[#0F2744] cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="flex-1 h-12 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                Next
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Step 3: What help do you need? */}
      {step === 3 && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <h2 className="font-display font-bold text-xl text-[#0F2744] text-center">
            3. Do you have crop insurance (PMFBY)?
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl mx-auto">
            {(
              [
                { value: 'yes', label: 'Yes, insured' },
                { value: 'no', label: 'No insurance' },
                { value: 'unsure', label: 'Not sure' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setForm((f) => ({ ...f, insuredUnderPMFBY: opt.value }))}
                className={`min-h-[64px] px-4 rounded-xl border-2 text-sm font-semibold transition-colors cursor-pointer ${
                  form.insuredUnderPMFBY === opt.value
                    ? 'border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]'
                    : 'border-slate-200 bg-[#F3F6F9] text-[#0F2744] hover:border-[#0F766E]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="max-w-xl mx-auto pt-2 space-y-3">
            <h3 className="font-display font-semibold text-base text-[#0F2744] text-center">
              Do you have land papers ready?
            </h3>
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  { value: 'yes', label: 'Yes' },
                  { value: 'partial', label: 'Some' },
                  { value: 'no', label: 'No' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, hasLandDocs: opt.value }))}
                  className={`min-h-[52px] rounded-xl border-2 text-sm font-semibold transition-colors cursor-pointer ${
                    form.hasLandDocs === opt.value
                      ? 'border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]'
                      : 'border-slate-200 bg-[#F3F6F9] text-[#0F2744] hover:border-[#0F766E]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-center">
              {error}
            </p>
          )}

          <div className="flex items-center gap-3 max-w-md mx-auto pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="h-12 px-5 rounded-xl border border-slate-300 text-sm font-semibold text-[#0F2744] cursor-pointer"
            >
              Back
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => void runAssessment()}
              className="flex-1 h-12 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
            >
              {loading ? 'Finding help…' : 'Show Matching Help'}
            </button>
          </div>
        </section>
      )}

      {/* Step 4: Simple Assistance Cards */}
      {step === 4 && result && (
        <section className="space-y-4">
          <h2 className="font-display font-bold text-xl text-[#0F2744]">
            Your Assistance Options
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Crop Insurance Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div
                  className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-lg ${
                    result.insurancePath.applicable
                      ? 'bg-[#DCFCE7] text-[#166534]'
                      : 'bg-[#FEF9C3] text-[#854D0E]'
                  }`}
                >
                  {result.insurancePath.applicable ? 'Check now' : 'Only if insured'}
                </div>
                <h3 className="font-display font-bold text-lg text-[#0F2744]">
                  {result.insurancePath.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {result.insurancePath.detail}
                </p>
              </div>
              <PortalEligibilityGate
                idKey="farmer-pmfby"
                criteriaText="Enrolled under PMFBY crop insurance for the current season and reporting crop damage within the prescribed window."
                checked={confirmedPortalKeys.includes('farmer-pmfby')}
                onToggleChecked={() => onTogglePortalConfirmed('farmer-pmfby')}
                portalUrl={result.insurancePath.officialUrl}
                portalLabel={result.insurancePath.officialLabel}
                compact
              />
            </div>

            {/* State Disaster Relief Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="inline-block text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#DCFCE7] text-[#166534]">
                  State relief channel
                </div>
                <h3 className="font-display font-bold text-lg text-[#0F2744]">
                  {result.disasterReliefPath.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {result.disasterReliefPath.detail}
                </p>
              </div>
              <PortalEligibilityGate
                idKey="farmer-sdrf"
                criteriaText="Crop affected by a notified weather calamity with land or cultivation proof ready for field inspection."
                checked={confirmedPortalKeys.includes('farmer-sdrf')}
                onToggleChecked={() => onTogglePortalConfirmed('farmer-sdrf')}
                portalUrl={result.disasterReliefPath.officialUrl}
                portalLabel={result.disasterReliefPath.officialLabel}
                compact
                buttonClassName="w-full min-h-[42px] rounded-xl bg-[#0F2744] hover:bg-[#17365D] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              />
            </div>
          </div>

          {/* Simple Checklist Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h3 className="font-display font-bold text-base text-[#0F2744]">
              What to keep ready
            </h3>
            <ul className="space-y-2 text-sm text-[#0F2744]">
              {result.requiredDocuments.map((doc) => (
                <li key={doc} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                  <span>{doc}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
              Local office: <strong>{result.localOffice}</strong>
            </p>
          </div>

          <p className="text-xs text-slate-500">{result.disclaimer}</p>
        </section>
      )}
    </div>
  );
}
