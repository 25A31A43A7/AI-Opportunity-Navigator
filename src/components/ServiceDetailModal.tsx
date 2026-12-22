import { X, ExternalLink, Bookmark, BookmarkCheck, CheckSquare, Square, AlertTriangle, Flag, Lock } from 'lucide-react';
import { useState } from 'react';
import { isSafeExternalUrl } from '../lib/language';
import type { EligibilityEvaluation, LanguageCode, OpportunityRecord } from '../lib/types';

interface ServiceDetailModalProps {
  record: OpportunityRecord | null;
  evaluation?: EligibilityEvaluation;
  language: LanguageCode;
  isSaved: boolean;
  portalConfirmed: boolean;
  onTogglePortalConfirmed: (key: string) => void;
  onToggleSave: (record: OpportunityRecord) => void;
  onClose: () => void;
  onOpenSkillGap?: (record: OpportunityRecord) => void;
}

export function ServiceDetailModal({
  record,
  evaluation,
  language,
  isSaved,
  portalConfirmed,
  onTogglePortalConfirmed,
  onToggleSave,
  onClose,
  onOpenSkillGap,
}: ServiceDetailModalProps) {
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});
  const [showFeedback, setShowFeedback] = useState(false);
  const [issueNote, setIssueNote] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!record) return null;

  const displayName =
    language === 'te' && record.nameTe
      ? record.nameTe
      : language === 'hi' && record.nameHi
      ? record.nameHi
      : record.name;
  const displayDesc =
    language === 'te' && record.descriptionTe
      ? record.descriptionTe
      : language === 'hi' && record.descriptionHi
      ? record.descriptionHi
      : record.description;

  const toggleDoc = (doc: string) => {
    setCheckedDocs((prev) => ({ ...prev, [doc]: !prev[doc] }));
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (issueNote.trim().length < 5) {
      setFeedbackMsg('Please describe what appears incorrect or outdated (at least 5 characters).');
      return;
    }
    setSubmitting(true);
    setFeedbackMsg(null);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ opportunityId: record.id, issueNote }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Could not submit report.');
      }
      setIssueNote('');
      setShowFeedback(false);
      setFeedbackMsg('Thank you. Your report has been queued for administrator review.');
    } catch (err) {
      setFeedbackMsg(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const statusMeta = evaluation
    ? {
        ELIGIBLE_NOW: { label: 'Eligible now', cls: 'text-[#166534] bg-[#DCFCE7] border-[#16A34A]/25' },
        MORE_INFO_REQUIRED: {
          label: 'More details needed',
          cls: 'text-[#854D0E] bg-[#FEF9C3] border-[#D97706]/25',
        },
        FUTURE_OPPORTUNITY: {
          label: 'Recommended for you',
          cls: 'text-[#075985] bg-[#E0F2FE] border-[#0284C7]/25',
        },
        NOT_CURRENTLY_ELIGIBLE: {
          label: 'Missing requirement',
          cls: 'text-[#991B1B] bg-[#FEE2E2] border-[#DC2626]/25',
        },
      }[evaluation.status]
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span className="capitalize">{record.category.replace('_', ' & ')}</span>
              <span aria-hidden="true">·</span>
              <span>{record.scope === 'national' ? 'National' : `State (${record.states.join(', ')})`}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Verified {record.lastVerifiedDate}</span>
              <span aria-hidden="true">·</span>
              <span>
                {record.infoStatus === 'verified_official'
                  ? 'Verified Source'
                  : record.infoStatus === 'expired'
                  ? 'Expired'
                  : 'Demo Record'}
              </span>
            </div>
            <h2 id="detail-modal-title" className="font-display font-bold text-xl text-[#0F2744] leading-snug">
              {displayName}
            </h2>
            <p className="text-xs text-slate-600">{record.department}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close service details"
            className="p-2 text-slate-500 hover:text-[#0F2744] rounded-md hover:bg-slate-100 shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="px-6 py-5 overflow-y-auto space-y-6 text-sm">
          <p className="text-slate-700 leading-relaxed">{displayDesc}</p>

          {evaluation && statusMeta && (
            <div className={`rounded-lg border p-4 space-y-2 ${statusMeta.cls}`}>
              <div className="text-xs font-semibold">{statusMeta.label}</div>
              <p className="text-sm text-[#0F2744]">{evaluation.explanation}</p>
              {evaluation.satisfiedConditions.length > 0 && (
                <ul className="text-xs text-slate-700 space-y-1 pt-1">
                  {evaluation.satisfiedConditions.map((s) => (
                    <li key={s}>Met: {s}</li>
                  ))}
                </ul>
              )}
              {evaluation.missingInfo.length > 0 && (
                <ul className="text-xs text-[#92400E] space-y-1 pt-1">
                  {evaluation.missingInfo.map((m) => (
                    <li key={m}>Missing info: {m}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Eligibility & Deadline Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-slate-100">
            <div>
              <h3 className="font-display font-semibold text-sm text-[#0F2744] mb-1">
                Eligibility Conditions
              </h3>
              <p className="text-slate-600 text-[13.5px] leading-relaxed">
                {record.eligibilitySummary}
              </p>
              <p className="text-xs text-slate-500 mt-1.5">
                Beneficiaries: {record.beneficiaryCategory}
              </p>
            </div>
            <div className="space-y-2">
              <div>
                <h3 className="font-display font-semibold text-sm text-[#0F2744] mb-1">
                  Application Deadline
                </h3>
                <p className="text-[13.5px] font-medium text-[#0F2744] tabular-nums">
                  {record.deadline ?? 'Rolling / Check official cycle notification'}
                </p>
              </div>
              {record.contactInfo && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-700">Verified Helpline / Desk</h4>
                  <p className="text-xs text-slate-600">{record.contactInfo}</p>
                </div>
              )}
            </div>
          </div>

          {/* Skills separation (only when applicable) */}
          {(record.mandatorySkills.length > 0 || record.recommendedSkills.length > 0) && (
            <div className="border-t border-slate-100 pt-4 space-y-2">
              <h3 className="font-display font-semibold text-sm text-[#0F2744]">
                Skill Requirements vs Recommended Skills
              </h3>
              {record.mandatorySkills.length > 0 && (
                <p className="text-xs text-slate-700">
                  <strong className="text-[#0F2744]">Official Mandatory:</strong>{' '}
                  {record.mandatorySkills.join(', ')}
                </p>
              )}
              {record.recommendedSkills.length > 0 && (
                <p className="text-xs text-slate-700">
                  <strong className="text-[#0F2744]">Recommended (strengthens profile):</strong>{' '}
                  {record.recommendedSkills.join(', ')}
                </p>
              )}
              {onOpenSkillGap && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSkillGap(record);
                  }}
                  className="text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
                >
                  Open Skill Gap Analysis & Learning Roadmap →
                </button>
              )}
            </div>
          )}

          {/* Required Documents Checklist */}
          <div className="border-t border-slate-100 pt-4">
            <h3 className="font-display font-semibold text-sm text-[#0F2744] mb-2.5">
              Required Documents Checklist
            </h3>
            <ul className="space-y-2">
              {record.requiredDocuments.map((doc) => {
                const checked = Boolean(checkedDocs[doc]);
                return (
                  <li key={doc}>
                    <button
                      type="button"
                      onClick={() => toggleDoc(doc)}
                      className="flex items-start gap-2.5 text-left text-[13.5px] text-slate-700 hover:text-[#0F2744] w-full cursor-pointer"
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <span className={checked ? 'line-through text-slate-400' : ''}>{doc}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Step-by-step Application Guidance */}
          <div className="border-t border-slate-100 pt-4">
            <h3 className="font-display font-semibold text-sm text-[#0F2744] mb-2.5">
              Step-by-Step Application Guidance
            </h3>
            <ol className="space-y-2 list-decimal list-inside text-[13.5px] text-slate-700 leading-relaxed">
              {record.applicationSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>

          {/* Common Mistakes */}
          {record.commonMistakes.length > 0 && (
            <div className="border-t border-slate-100 pt-4">
              <h3 className="font-display font-semibold text-sm text-[#0F2744] mb-2 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
                Common Mistakes to Avoid
              </h3>
              <ul className="space-y-1.5 text-[13px] text-slate-700 list-disc list-inside">
                {record.commonMistakes.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Source & Report Incorrect Info */}
          <div className="border-t border-slate-100 pt-4 space-y-2 text-xs text-slate-500">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                Source:{' '}
                {isSafeExternalUrl(record.sourceUrl) ? (
                  <a
                    href={record.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#0F766E] hover:underline"
                  >
                    {record.sourceUrl}
                  </a>
                ) : (
                  record.sourceUrl
                )}
              </span>
              <button
                type="button"
                onClick={() => setShowFeedback((prev) => !prev)}
                className="inline-flex items-center gap-1 text-slate-600 hover:text-[#0F2744] font-medium cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                Report outdated info
              </button>
            </div>

            {showFeedback && (
              <form onSubmit={handleReportSubmit} className="pt-2 space-y-2">
                <label htmlFor="report-issue-input" className="block text-xs font-medium text-slate-700">
                  Describe what needs verification or correction
                </label>
                <textarea
                  id="report-issue-input"
                  rows={2}
                  value={issueNote}
                  onChange={(e) => setIssueNote(e.target.value)}
                  className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-[#0F2744]"
                  placeholder="Example: Deadline changed on official notification…"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-3 py-1.5 bg-[#0F2744] text-white rounded-md text-xs font-medium hover:bg-[#17365D] disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Submitting…' : 'Submit Report'}
                </button>
              </form>
            )}
            {feedbackMsg && <p className="text-xs text-[#0F766E] font-medium">{feedbackMsg}</p>}
          </div>
        </div>

        {/* Sticky action footer with eligibility confirmation gate */}
        <div className="px-6 py-4 border-t border-slate-200 bg-[#FAFBFC] space-y-3">
          <label
            htmlFor={`modal-elig-${record.id}`}
            className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer select-none transition-colors ${
              portalConfirmed
                ? 'bg-[#F0FDFA] border-[#0F766E]/40'
                : 'bg-white border-slate-200 hover:border-[#0F766E]/40'
            }`}
          >
            <input
              id={`modal-elig-${record.id}`}
              type="checkbox"
              checked={portalConfirmed}
              onChange={() => onTogglePortalConfirmed(`opp-${record.id}`)}
              className="mt-0.5 w-4 h-4 accent-[#0F766E] shrink-0 cursor-pointer"
            />
            <span className={`text-xs font-semibold ${portalConfirmed ? 'text-[#0F766E]' : 'text-[#0F2744]'}`}>
              I have checked the eligibility criteria above and confirm I meet them.
            </span>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onToggleSave(record)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-[#F0FDFA] text-[#0F766E] border-[#0F766E]/30'
                  : 'bg-white text-[#0F2744] border-slate-300 hover:bg-slate-50'
              }`}
            >
              {isSaved ? (
                <>
                  <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                  Saved
                </>
              ) : (
                <>
                  <Bookmark className="w-4 h-4" aria-hidden="true" />
                  Save for Later
                </>
              )}
            </button>

            {portalConfirmed && isSafeExternalUrl(record.officialUrl) ? (
              <a
                href={record.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                Open Official Portal
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 border border-dashed border-slate-300 text-xs font-medium text-slate-500">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                Tick eligibility box to show portal
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
