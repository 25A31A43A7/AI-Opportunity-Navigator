import {
  CheckSquare,
  Square,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  XCircle,
  ArrowDown,
  BookOpen,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { analyzeSkillGap, generateLearningRoadmap } from '../lib/eligibility';
import { isSafeExternalUrl } from '../lib/language';
import type { CitizenProfile, OpportunityRecord } from '../lib/types';

interface SkillNavigatorViewProps {
  records: OpportunityRecord[];
  profile: CitizenProfile;
  initialRecordId?: number | null;
  roadmapProgress: Record<string, boolean>;
  onToggleRoadmapStep: (stepId: string, completed: boolean) => void;
  onLoadDemoStudent: () => void;
}

export function SkillNavigatorView({
  records,
  profile,
  initialRecordId,
  roadmapProgress,
  onToggleRoadmapStep,
  onLoadDemoStudent,
}: SkillNavigatorViewProps) {
  const defaultId = useMemo(() => {
    if (initialRecordId) return initialRecordId;
    const intern = records.find((r) => r.slug === 'aicte-indiaai-undergrad-internship');
    return intern?.id ?? records[0]?.id ?? 0;
  }, [initialRecordId, records]);

  const [selectedId, setSelectedId] = useState<number>(defaultId);
  const roadmapRef = useRef<HTMLElement | null>(null);

  const selectedRecord = useMemo(
    () => records.find((r) => r.id === selectedId) ?? records[0] ?? null,
    [records, selectedId]
  );

  const gap = useMemo(
    () => (selectedRecord ? analyzeSkillGap(profile, selectedRecord) : null),
    [profile, selectedRecord]
  );

  const roadmapSteps = useMemo(() => {
    const careerRecords = records.filter(
      (r) => r.category === 'internships' || r.category === 'jobs' || r.category === 'skills'
    );
    return generateLearningRoadmap(profile, careerRecords);
  }, [profile, records]);

  const completedCount = roadmapSteps.filter((s) => roadmapProgress[s.id]).length;
  const progressPct =
    roadmapSteps.length > 0 ? Math.round((completedCount / roadmapSteps.length) * 100) : 0;

  return (
    <div className="max-w-[920px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#0F2744]">
            Skills &amp; Learning Plan
          </h1>
          <p className="text-sm text-slate-600">
            See what skills you have and what to learn next.
          </p>
        </div>
        {profile.technicalSkills.length === 0 && (
          <button
            type="button"
            onClick={onLoadDemoStudent}
            className="min-h-[44px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            Try Sample Student
          </button>
        )}
      </div>

      {/* Simple Skill Checklist / Progress Bars */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="space-y-2">
          <label htmlFor="skill-opp-select" className="block text-sm font-semibold text-[#0F2744]">
            Choose a job, internship, or scheme
          </label>
          <select
            id="skill-opp-select"
            value={selectedRecord?.id ?? ''}
            onChange={(e) => setSelectedId(Number(e.target.value))}
            className="w-full h-12 px-3 rounded-xl border border-slate-300 text-sm bg-white text-[#0F2744]"
          >
            {records.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        {gap && (
          <div className="space-y-4">
            {gap.isScholarshipWithoutSkills ? (
              <div className="bg-[#F3F6F9] border border-slate-200 rounded-xl p-4 text-sm text-[#0F2744]">
                No special technical skills are required for this scholarship.
              </div>
            ) : (
              <div className="space-y-3">
                {gap.items.map((item) => {
                  const isAvailable = item.status === 'available';
                  const isMissingRequired = item.status === 'missing_mandatory';
                  const statusLabel = isAvailable
                    ? 'Available'
                    : isMissingRequired
                    ? 'Missing requirement'
                    : 'Learn more';
                  const barColor = isAvailable
                    ? 'bg-[#16A34A]'
                    : isMissingRequired
                    ? 'bg-[#DC2626]'
                    : 'bg-[#D97706]';
                  const barWidth = isAvailable ? '100%' : isMissingRequired ? '20%' : '45%';
                  const badgeTone = isAvailable
                    ? 'text-[#166534]'
                    : isMissingRequired
                    ? 'text-[#991B1B]'
                    : 'text-[#854D0E]';
                  const Icon = isAvailable ? CheckCircle2 : isMissingRequired ? XCircle : AlertCircle;

                  return (
                    <div
                      key={item.skill}
                      className="p-4 rounded-xl bg-[#F3F6F9] border border-slate-200 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 font-display font-semibold text-[15px] text-[#0F2744]">
                          <Icon className={`w-5 h-5 shrink-0 ${badgeTone}`} aria-hidden="true" />
                          <span>{item.skill}</span>
                        </div>
                        <span className={`text-xs font-semibold ${badgeTone}`}>
                          {statusLabel}
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${barColor}`} style={{ width: barWidth }} />
                      </div>
                    </div>
                  );
                })}

                {gap.missingExperienceNote && (
                  <div className="p-4 rounded-xl bg-[#FEF9C3]/60 border border-[#D97706]/25 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#854D0E]">
                      <BookOpen className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>Project experience</span>
                    </div>
                    <span className="text-xs font-semibold text-[#854D0E]">Recommended</span>
                  </div>
                )}
              </div>
            )}

            {/* One clear primary action */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => roadmapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className="w-full sm:w-auto min-h-[48px] px-6 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                View My Learning Roadmap
                <ArrowDown className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Simple Learning Roadmap Checklist */}
      <section ref={roadmapRef} className="space-y-4 scroll-mt-32">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display font-bold text-xl sm:text-2xl text-[#0F2744]">
            My Learning Roadmap
          </h2>
          <div className="flex items-center gap-3">
            <div className="w-36 h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div className="h-full bg-[#0F766E]" style={{ width: `${progressPct}%` }} />
            </div>
            <span className="font-mono text-sm font-semibold text-[#0F2744] tabular-nums">
              {completedCount}/{roadmapSteps.length}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          {roadmapSteps.map((step) => {
            const done = Boolean(roadmapProgress[step.id]);
            return (
              <article
                key={step.id}
                className={`bg-white border rounded-2xl p-5 space-y-3 transition-colors ${
                  done ? 'border-[#16A34A]/40 bg-[#F0FDFA]/40' : 'border-slate-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleRoadmapStep(step.id, !done)}
                    aria-label={done ? `Mark ${step.title} not done` : `Mark ${step.title} done`}
                    className="mt-0.5 text-[#0F766E] shrink-0 cursor-pointer"
                  >
                    {done ? (
                      <CheckSquare className="w-6 h-6 text-[#16A34A]" />
                    ) : (
                      <Square className="w-6 h-6 text-slate-400" />
                    )}
                  </button>
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="text-xs font-medium text-[#0F766E]">
                      Step {step.order} · {step.estimatedDuration}
                    </div>
                    <h3
                      className={`font-display font-bold text-base ${
                        done ? 'line-through text-slate-500' : 'text-[#0F2744]'
                      }`}
                    >
                      {step.title}
                    </h3>
                    <p className="text-sm text-slate-600">{step.beginnerExplanation}</p>
                  </div>
                </div>

                {step.resources.length > 0 && (
                  <div className="pl-9 flex flex-wrap gap-2">
                    {step.resources.map((res) =>
                      isSafeExternalUrl(res.url) ? (
                        <a
                          key={res.label}
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[36px] px-3 rounded-lg bg-[#F3F6F9] hover:bg-[#F0FDFA] border border-slate-200 text-xs font-semibold text-[#0F766E] inline-flex items-center gap-1"
                        >
                          {res.label}
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      ) : null
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
