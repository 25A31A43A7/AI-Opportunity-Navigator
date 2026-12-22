import {
  Award,
  Briefcase,
  GraduationCap,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Star,
  ArrowRight,
  Search,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { evaluateEligibility } from '../lib/eligibility';
import { PortalEligibilityGate } from './PortalEligibilityGate';
import {
  EDUCATION_LABELS,
  INDIAN_STATES,
  type CategoryId,
  type CitizenProfile,
  type EducationLevel,
  type EligibilityEvaluation,
  type EligibilityStatus,
  type OpportunityRecord,
} from '../lib/types';

interface OpportunitiesViewProps {
  records: OpportunityRecord[];
  profile: CitizenProfile;
  initialCategory?: 'ALL' | 'education' | 'jobs' | 'internships' | 'skills';
  onUpdateProfile: (profile: CitizenProfile) => void;
  onSaveProfile: (profile: CitizenProfile) => Promise<void>;
  savedIds: number[];
  confirmedPortalKeys: string[];
  onTogglePortalConfirmed: (key: string) => void;
  onToggleSave: (record: OpportunityRecord) => void;
  onSelectRecord: (record: OpportunityRecord, evaluation: EligibilityEvaluation) => void;
  onOpenSkillGap: (record: OpportunityRecord) => void;
  isSignedIn: boolean;
}

const FOUR_CARDS: {
  id: 'education' | 'jobs' | 'internships' | 'skills';
  label: string;
  icon: typeof Award;
}[] = [
  { id: 'education', label: 'Scholarships', icon: Award },
  { id: 'jobs', label: 'Government Jobs', icon: Briefcase },
  { id: 'internships', label: 'Internships', icon: GraduationCap },
  { id: 'skills', label: 'Training', icon: BookOpen },
];

const QUICK_SKILLS = ['Python', 'HTML', 'CSS', 'JavaScript', 'Java', 'SQL', 'Excel', 'AI'];

const STATUS_STYLE: Record<
  EligibilityStatus,
  { label: string; bg: string; text: string; icon: typeof CheckCircle2 }
> = {
  ELIGIBLE_NOW: {
    label: 'Eligible now',
    bg: 'bg-[#DCFCE7]',
    text: 'text-[#166534]',
    icon: CheckCircle2,
  },
  MORE_INFO_REQUIRED: {
    label: 'More details needed',
    bg: 'bg-[#FEF9C3]',
    text: 'text-[#854D0E]',
    icon: AlertCircle,
  },
  NOT_CURRENTLY_ELIGIBLE: {
    label: 'Missing requirement',
    bg: 'bg-[#FEE2E2]',
    text: 'text-[#991B1B]',
    icon: XCircle,
  },
  FUTURE_OPPORTUNITY: {
    label: 'Recommended for you',
    bg: 'bg-[#E0F2FE]',
    text: 'text-[#075985]',
    icon: Star,
  },
};

export function OpportunitiesView({
  records,
  profile,
  initialCategory = 'ALL',
  onUpdateProfile,
  onSaveProfile,
  savedIds,
  confirmedPortalKeys,
  onTogglePortalConfirmed,
  onToggleSave,
  onSelectRecord,
  onOpenSkillGap,
  isSignedIn,
}: OpportunitiesViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | 'education' | 'jobs' | 'internships' | 'skills'>(
    initialCategory
  );
  const [skillInput, setSkillInput] = useState(profile.technicalSkills.join(', '));
  const [interestInput, setInterestInput] = useState(profile.careerInterests.join(', '));
  const [statusFilter, setStatusFilter] = useState<EligibilityStatus | 'ALL'>('ALL');
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [showPortalsBanner, setShowPortalsBanner] = useState(false);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  const opportunityRecords = useMemo(() => {
    const allowedCats: CategoryId[] =
      selectedCategory === 'ALL'
        ? ['education', 'jobs', 'internships', 'skills', 'agriculture', 'health', 'housing', 'certificates', 'finance', 'women_child']
        : [selectedCategory];
    return records.filter((r) => allowedCats.includes(r.category));
  }, [records, selectedCategory]);

  const evaluations = useMemo(() => {
    return opportunityRecords.map((rec) => evaluateEligibility(profile, rec));
  }, [opportunityRecords, profile]);

  const counts = useMemo(() => {
    const c: Record<EligibilityStatus, number> = {
      ELIGIBLE_NOW: 0,
      MORE_INFO_REQUIRED: 0,
      FUTURE_OPPORTUNITY: 0,
      NOT_CURRENTLY_ELIGIBLE: 0,
    };
    for (const ev of evaluations) c[ev.status]++;
    return c;
  }, [evaluations]);

  const suggestedPortals = useMemo(() => {
    const order: Record<EligibilityStatus, number> = {
      ELIGIBLE_NOW: 0,
      FUTURE_OPPORTUNITY: 1,
      MORE_INFO_REQUIRED: 2,
      NOT_CURRENTLY_ELIGIBLE: 3,
    };
    return [...evaluations]
      .filter((e) => e.status === 'ELIGIBLE_NOW' || e.status === 'FUTURE_OPPORTUNITY')
      .sort((a, b) => order[a.status] - order[b.status])
      .slice(0, 6);
  }, [evaluations]);

  const visibleEvaluations = useMemo(() => {
    const list = statusFilter === 'ALL' ? evaluations : evaluations.filter((e) => e.status === statusFilter);
    const order: Record<EligibilityStatus, number> = {
      ELIGIBLE_NOW: 0,
      MORE_INFO_REQUIRED: 1,
      FUTURE_OPPORTUNITY: 2,
      NOT_CURRENTLY_ELIGIBLE: 3,
    };
    return [...list].sort((a, b) => order[a.status] - order[b.status]);
  }, [evaluations, statusFilter]);

  const applyListFields = (next: CitizenProfile): CitizenProfile => ({
    ...next,
    technicalSkills: skillInput.split(',').map((s) => s.trim()).filter(Boolean),
    careerInterests: interestInput.split(',').map((s) => s.trim()).filter(Boolean),
  });

  const handleQuickAddSkill = (skill: string) => {
    const current = skillInput.split(',').map((s) => s.trim()).filter(Boolean);
    if (current.some((c) => c.toLowerCase() === skill.toLowerCase())) return;
    const nextStr = [...current, skill].join(', ');
    setSkillInput(nextStr);
    onUpdateProfile({ ...profile, technicalSkills: [...current, skill] });
  };

  const loadDemoStudent = () => {
    const demo: CitizenProfile = {
      ...profile,
      persona: 'student',
      fullName: 'Student Demo Profile',
      age: 19,
      state: 'Andhra Pradesh',
      district: 'Visakhapatnam',
      educationLevel: 'ug_2',
      currentCourse: 'B.Tech CSE',
      academicScore: 82,
      annualIncome: 180000,
      occupation: 'student',
      technicalSkills: ['Python', 'HTML', 'CSS'],
      careerInterests: ['AI', 'Machine Learning'],
      consentGiven: true,
    };
    setSkillInput(demo.technicalSkills.join(', '));
    setInterestInput(demo.careerInterests.join(', '));
    onUpdateProfile(demo);
    setShowPortalsBanner(true);
    setSaveMsg('Sample student added. Suggested portals are ready below.');
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleFindPortals = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated = applyListFields({ ...profile, consentGiven: true });
    onUpdateProfile(updated);
    setShowPortalsBanner(true);
    setSaving(true);
    setSaveMsg(null);
    try {
      await onSaveProfile(updated);
      setSaveMsg(
        isSignedIn
          ? 'Saved! Here are the portals you can apply to.'
          : 'Matching portals found! Sign in anytime to save your details.'
      );
    } catch {
      setSaveMsg('Matching portals found below for your current session.');
    } finally {
      setSaving(false);
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Simple Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#0F2744]">
            Find Where to Apply
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Enter your student or job details to see the right official portals.
          </p>
        </div>
        <button
          type="button"
          onClick={loadDemoStudent}
          className="min-h-[44px] px-4 rounded-xl bg-[#F0FDFA] border border-[#0F766E]/30 hover:bg-[#CCFBF1]/60 text-[#0F766E] text-sm font-semibold whitespace-nowrap cursor-pointer"
        >
          Try Sample Student
        </button>
      </div>

      {/* 4 Main Icon Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {FOUR_CARDS.map((card) => {
          const Icon = card.icon;
          const active = selectedCategory === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setSelectedCategory(active ? 'ALL' : card.id)}
              className={`min-h-[104px] p-4 rounded-2xl border-2 flex flex-col items-center justify-center text-center gap-2 transition-colors cursor-pointer ${
                active
                  ? 'border-[#0F766E] bg-[#F0FDFA]'
                  : 'border-slate-200 bg-[#F3F6F9] hover:border-[#0F766E] hover:bg-white'
              }`}
            >
              <Icon className="w-6 h-6 text-[#0F766E]" aria-hidden="true" />
              <span className="font-display font-semibold text-sm sm:text-[15px] text-[#0F2744]">
                {card.label}
              </span>
            </button>
          );
        })}
      </section>

      {/* Simple Student / Job-Seeker Input Form */}
      <form
        onSubmit={handleFindPortals}
        className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5"
      >
        <h2 className="font-display font-bold text-lg text-[#0F2744]">
          Tell us about yourself
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="prof-persona" className="block text-sm font-semibold text-[#0F2744] mb-1.5">
              Who are you?
            </label>
            <select
              id="prof-persona"
              value={profile.persona}
              onChange={(e) => {
                const p = e.target.value as CitizenProfile['persona'];
                const occ =
                  p === 'student' ? 'student' : p === 'farmer' ? 'farmer' : p === 'job_seeker' ? 'unemployed' : profile.occupation;
                onUpdateProfile({ ...profile, persona: p, occupation: occ });
              }}
              className="w-full h-11 px-3 rounded-xl border border-slate-300 text-sm bg-white text-[#0F2744]"
            >
              <option value="student">Student</option>
              <option value="job_seeker">Job Seeker</option>
              <option value="farmer">Farmer</option>
              <option value="general">Other Citizen</option>
            </select>
          </div>

          <div>
            <label htmlFor="prof-state" className="block text-sm font-semibold text-[#0F2744] mb-1.5">
              Your State
            </label>
            <select
              id="prof-state"
              value={profile.state}
              onChange={(e) => onUpdateProfile({ ...profile, state: e.target.value })}
              className="w-full h-11 px-3 rounded-xl border border-slate-300 text-sm bg-white text-[#0F2744]"
            >
              <option value="">Choose state…</option>
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="prof-edu" className="block text-sm font-semibold text-[#0F2744] mb-1.5">
              Current Education
            </label>
            <select
              id="prof-edu"
              value={profile.educationLevel}
              onChange={(e) =>
                onUpdateProfile({
                  ...profile,
                  educationLevel: e.target.value as EducationLevel | '',
                })
              }
              className="w-full h-11 px-3 rounded-xl border border-slate-300 text-sm bg-white text-[#0F2744]"
            >
              <option value="">Choose level…</option>
              {(Object.keys(EDUCATION_LABELS) as EducationLevel[])
                .filter((k) => k !== 'none')
                .map((k) => (
                  <option key={k} value={k}>
                    {EDUCATION_LABELS[k]}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="prof-course" className="block text-sm font-semibold text-[#0F2744] mb-1.5">
              Course / Branch (optional)
            </label>
            <input
              id="prof-course"
              type="text"
              value={profile.currentCourse}
              onChange={(e) => onUpdateProfile({ ...profile, currentCourse: e.target.value })}
              placeholder="e.g., B.Tech CSE, B.Sc"
              className="w-full h-11 px-3 rounded-xl border border-slate-300 text-sm text-[#0F2744]"
            />
          </div>

          <div>
            <label htmlFor="prof-score" className="block text-sm font-semibold text-[#0F2744] mb-1.5">
              Marks % (optional)
            </label>
            <input
              id="prof-score"
              type="number"
              min={0}
              max={100}
              value={profile.academicScore ?? ''}
              onChange={(e) =>
                onUpdateProfile({
                  ...profile,
                  academicScore: e.target.value === '' ? null : Number(e.target.value),
                })
              }
              placeholder="e.g., 82"
              className="w-full h-11 px-3 rounded-xl border border-slate-300 text-sm text-[#0F2744]"
            />
          </div>

          <div>
            <label htmlFor="prof-income" className="block text-sm font-semibold text-[#0F2744] mb-1.5">
              Family Income ₹/yr (optional)
            </label>
            <input
              id="prof-income"
              type="number"
              min={0}
              step={10000}
              value={profile.annualIncome ?? ''}
              onChange={(e) =>
                onUpdateProfile({
                  ...profile,
                  annualIncome: e.target.value === '' ? null : Number(e.target.value),
                })
              }
              placeholder="e.g., 180000"
              className="w-full h-11 px-3 rounded-xl border border-slate-300 text-sm text-[#0F2744]"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="prof-skills" className="block text-sm font-semibold text-[#0F2744]">
            Your Skills (optional)
          </label>
          <input
            id="prof-skills"
            type="text"
            value={skillInput}
            onChange={(e) => {
              setSkillInput(e.target.value);
              onUpdateProfile({
                ...profile,
                technicalSkills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
              });
            }}
            placeholder="Python, HTML, CSS..."
            className="w-full h-11 px-3 rounded-xl border border-slate-300 text-sm text-[#0F2744]"
          />
          <div className="flex flex-wrap gap-2">
            {QUICK_SKILLS.map((sk) => (
              <button
                key={sk}
                type="button"
                onClick={() => handleQuickAddSkill(sk)}
                className="px-3 py-1.5 rounded-lg bg-[#F3F6F9] hover:bg-[#F0FDFA] border border-slate-200 hover:border-[#0F766E] text-xs font-medium text-[#0F2744] cursor-pointer"
              >
                + {sk}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={saving}
            className="min-h-[48px] px-6 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            {saving ? 'Finding Portals…' : 'Find Where I Can Apply'}
          </button>
          {saveMsg && <p className="text-xs font-medium text-[#0F766E]">{saveMsg}</p>}
        </div>
      </form>

      {/* Suggested Official Portals to Apply (direct answer to student request!) */}
      <div ref={resultsRef} className="space-y-6 scroll-mt-32">
        {(showPortalsBanner || profile.state || profile.educationLevel) && suggestedPortals.length > 0 && (
          <section className="bg-[#F0FDFA] border border-[#0F766E]/30 rounded-2xl p-5 space-y-4">
            <div>
              <h2 className="font-display font-bold text-lg text-[#0F2744]">
                Suggested Portals You Can Apply To
              </h2>
              <p className="text-xs text-slate-600">
                Matched from your details. Tap any portal to open the official website.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {suggestedPortals.map((ev) => {
                const rec = ev.opportunity;
                const st = STATUS_STYLE[ev.status];
                return (
                  <div
                    key={`portal-${rec.id}`}
                    className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <span className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-md ${st.bg} ${st.text}`}>
                        {st.label}
                      </span>
                      <div className="font-display font-bold text-sm text-[#0F2744] leading-snug">
                        {rec.name}
                      </div>
                      <div className="text-xs text-slate-500">{rec.department}</div>
                    </div>
                    <PortalEligibilityGate
                      idKey={`suggested-${rec.id}`}
                      criteriaText={rec.eligibilitySummary}
                      checked={confirmedPortalKeys.includes(`opp-${rec.id}`)}
                      onToggleChecked={() => onTogglePortalConfirmed(`opp-${rec.id}`)}
                      portalUrl={rec.officialUrl}
                      portalLabel="Apply on Official Portal"
                      compact
                    />
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Simple Status Filter Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(['ELIGIBLE_NOW', 'MORE_INFO_REQUIRED', 'FUTURE_OPPORTUNITY', 'NOT_CURRENTLY_ELIGIBLE'] as EligibilityStatus[]).map((status) => {
            const st = STATUS_STYLE[status];
            const Icon = st.icon;
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(active ? 'ALL' : status)}
                className={`p-3.5 rounded-2xl border-2 text-left transition-colors cursor-pointer ${
                  active ? 'border-[#0F2744] bg-white' : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-2xl font-bold text-[#0F2744] tabular-nums">
                    {counts[status]}
                  </span>
                  <Icon className={`w-5 h-5 ${st.text}`} aria-hidden="true" />
                </div>
                <div className={`text-xs font-semibold mt-1 ${st.text}`}>
                  {st.label}
                </div>
              </button>
            );
          })}
        </div>

        {/* All Matched Cards */}
        <div className="space-y-3">
          {visibleEvaluations.map((ev) => {
            const rec = ev.opportunity;
            const st = STATUS_STYLE[ev.status];
            const Icon = st.icon;
            const saved = savedIds.includes(rec.id);
            return (
              <article
                key={rec.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg ${st.bg} ${st.text}`}>
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                      {st.label}
                    </span>
                    <h3 className="font-display font-bold text-base sm:text-lg text-[#0F2744]">
                      {rec.name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {rec.scope === 'national' ? 'All India' : rec.states.join(', ')}
                      {rec.deadline ? ` · Deadline ${rec.deadline}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleSave(rec)}
                    aria-label={saved ? 'Remove bookmark' : 'Save'}
                    className={`h-10 w-10 rounded-xl inline-flex items-center justify-center shrink-0 cursor-pointer ${
                      saved ? 'bg-[#F0FDFA] text-[#0F766E]' : 'bg-[#F3F6F9] text-slate-500 hover:text-[#0F2744]'
                    }`}
                  >
                    {saved ? <BookmarkCheck className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
                  </button>
                </div>

                <p className="text-sm text-slate-600">{ev.explanation}</p>

                <PortalEligibilityGate
                  idKey={`card-${rec.id}`}
                  criteriaText={rec.eligibilitySummary}
                  criteriaList={ev.satisfiedConditions.length > 0 ? ev.satisfiedConditions : rec.requiredDocuments}
                  checked={confirmedPortalKeys.includes(`opp-${rec.id}`)}
                  onToggleChecked={() => onTogglePortalConfirmed(`opp-${rec.id}`)}
                  portalUrl={rec.officialUrl}
                  portalLabel="Open Official Portal"
                />

                <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onSelectRecord(rec, ev)}
                    className="min-h-[42px] px-4 rounded-xl bg-[#F3F6F9] hover:bg-slate-200 text-[#0F2744] text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSkillGap(rec)}
                    className="min-h-[42px] px-3 text-xs sm:text-sm font-semibold text-[#0F766E] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    Check Skills
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
