import { Bookmark, Trash2, ArrowRight, UserRound } from 'lucide-react';
import { useMemo } from 'react';
import { calculateProfileCompletion, evaluateEligibility, generateLearningRoadmap } from '../lib/eligibility';
import { PortalEligibilityGate } from './PortalEligibilityGate';
import type { CitizenProfile, ConversationSummary, OpportunityRecord } from '../lib/types';
import type { PageRoute } from './Navbar';

interface DashboardViewProps {
  user: { email: string; displayName: string | null; role: string } | null;
  profile: CitizenProfile;
  records: OpportunityRecord[];
  savedIds: number[];
  confirmedPortalKeys: string[];
  onTogglePortalConfirmed: (key: string) => void;
  roadmapProgress: Record<string, boolean>;
  conversations: ConversationSummary[];
  onDeleteConversation: (id: number) => void;
  onSelectRecord: (record: OpportunityRecord) => void;
  onNavigate: (page: PageRoute) => void;
  onOpenAuth: () => void;
}

export function DashboardView({
  user,
  profile,
  records,
  savedIds,
  confirmedPortalKeys,
  onTogglePortalConfirmed,
  roadmapProgress,
  conversations,
  onDeleteConversation,
  onSelectRecord,
  onNavigate,
  onOpenAuth,
}: DashboardViewProps) {
  const completion = useMemo(() => calculateProfileCompletion(profile), [profile]);
  const eligibleCount = useMemo(
    () => records.filter((r) => evaluateEligibility(profile, r).status === 'ELIGIBLE_NOW').length,
    [records, profile]
  );
  const savedRecords = records.filter((r) => savedIds.includes(r.id));
  const roadmapSteps = useMemo(() => {
    const careerRecords = records.filter(
      (r) => r.category === 'internships' || r.category === 'jobs' || r.category === 'skills'
    );
    return generateLearningRoadmap(profile, careerRecords);
  }, [profile, records]);
  const doneSteps = roadmapSteps.filter((s) => roadmapProgress[s.id]).length;

  return (
    <div className="max-w-[920px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="w-12 h-12 rounded-2xl bg-[#0F2744] text-white inline-flex items-center justify-center shrink-0">
            <UserRound className="w-6 h-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-display font-bold text-2xl text-[#0F2744]">
              {user ? user.displayName || 'My Profile' : 'My Saved Items'}
            </h1>
            <p className="text-xs text-slate-500">
              {user ? user.email : 'Sign in to keep your saved items across devices.'}
            </p>
          </div>
        </div>
        {!user && (
          <button
            type="button"
            onClick={onOpenAuth}
            className="min-h-[44px] px-5 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white text-sm font-semibold cursor-pointer"
          >
            Sign In
          </button>
        )}
      </div>

      {/* 3 Simple Summary Cards */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 text-center space-y-1">
          <div className="font-mono text-2xl sm:text-3xl font-bold text-[#0F766E] tabular-nums">
            {eligibleCount}
          </div>
          <div className="text-xs font-medium text-slate-600">Eligible now</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 text-center space-y-1">
          <div className="font-mono text-2xl sm:text-3xl font-bold text-[#0F2744] tabular-nums">
            {savedRecords.length}
          </div>
          <div className="text-xs font-medium text-slate-600">Saved</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 text-center space-y-1">
          <div className="font-mono text-2xl sm:text-3xl font-bold text-[#0F2744] tabular-nums">
            {doneSteps}/{roadmapSteps.length}
          </div>
          <div className="text-xs font-medium text-slate-600">Skills done</div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('opportunities')}
          className="min-h-[56px] px-5 rounded-2xl bg-[#F0FDFA] border border-[#0F766E]/30 hover:bg-[#CCFBF1]/60 flex items-center justify-between text-left cursor-pointer"
        >
          <span className="font-display font-semibold text-sm text-[#0F2744]">
            Update My Details ({completion.percent}% ready)
          </span>
          <ArrowRight className="w-4 h-4 text-[#0F766E]" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('skills')}
          className="min-h-[56px] px-5 rounded-2xl bg-[#F3F6F9] border border-slate-200 hover:border-[#0F766E] flex items-center justify-between text-left cursor-pointer"
        >
          <span className="font-display font-semibold text-sm text-[#0F2744]">
            View My Learning Roadmap
          </span>
          <ArrowRight className="w-4 h-4 text-[#0F766E]" />
        </button>
      </div>

      {/* Saved Items */}
      <section className="space-y-3">
        <h2 className="font-display font-bold text-lg text-[#0F2744] flex items-center gap-2">
          <Bookmark className="w-5 h-5 text-[#0F766E]" aria-hidden="true" />
          Saved Services &amp; Portals
        </h2>
        {savedRecords.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 text-sm text-slate-600 text-center">
            No saved items yet. Tap the bookmark icon on any card to save it here.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {savedRecords.map((rec) => (
              <div
                key={rec.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <h3 className="font-display font-bold text-sm text-[#0F2744]">{rec.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{rec.department}</p>
                </div>
                <div className="space-y-2">
                  <PortalEligibilityGate
                    idKey={`saved-${rec.id}`}
                    criteriaText={rec.eligibilitySummary}
                    checked={confirmedPortalKeys.includes(`opp-${rec.id}`)}
                    onToggleChecked={() => onTogglePortalConfirmed(`opp-${rec.id}`)}
                    portalUrl={rec.officialUrl}
                    portalLabel="Open Portal"
                    compact
                  />
                  <button
                    type="button"
                    onClick={() => onSelectRecord(rec)}
                    className="w-full min-h-[38px] rounded-xl bg-[#F3F6F9] text-xs font-semibold text-[#0F2744] cursor-pointer"
                  >
                    View Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Chats */}
      {conversations.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display font-bold text-lg text-[#0F2744]">Recent Questions</h2>
          <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
            {conversations.map((c) => (
              <div key={c.id} className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#0F2744] truncate">{c.title}</div>
                  <div className="text-xs text-slate-500">
                    {c.language.toUpperCase()} · {new Date(c.updatedAt).toLocaleDateString('en-IN')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteConversation(c.id)}
                  aria-label="Delete"
                  className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
