import { ExternalLink, CheckCircle2, Lock } from 'lucide-react';
import { isSafeExternalUrl } from '../lib/language';

interface PortalEligibilityGateProps {
  idKey: string;
  criteriaText: string;
  criteriaList?: string[];
  checked: boolean;
  onToggleChecked: () => void;
  portalUrl: string;
  portalLabel?: string;
  compact?: boolean;
  buttonClassName?: string;
}

export function PortalEligibilityGate({
  idKey,
  criteriaText,
  criteriaList,
  checked,
  onToggleChecked,
  portalUrl,
  portalLabel = 'Open Official Portal',
  compact = false,
  buttonClassName,
}: PortalEligibilityGateProps) {
  const safeUrl = isSafeExternalUrl(portalUrl);
  const inputId = `elig-check-${idKey}`;

  return (
    <div className={`space-y-2.5 ${compact ? '' : 'pt-1'}`}>
      {/* Eligibility Criteria Box */}
      <div
        className={`rounded-xl border p-3 space-y-2 transition-colors ${
          checked
            ? 'bg-[#F0FDFA] border-[#0F766E]/35'
            : 'bg-[#F3F6F9] border-slate-200'
        }`}
      >
        <div className="text-[11px] font-semibold text-[#0F2744]">
          Eligibility Criteria
        </div>
        <p className={`text-slate-700 leading-snug ${compact ? 'text-[11.5px] line-clamp-2' : 'text-xs'}`}>
          {criteriaText}
        </p>

        {!compact && criteriaList && criteriaList.length > 0 && (
          <ul className="space-y-1 text-xs text-slate-600 list-disc list-inside">
            {criteriaList.slice(0, 4).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}

        <label
          htmlFor={inputId}
          className="flex items-start gap-2 pt-1.5 border-t border-slate-200/80 cursor-pointer select-none"
        >
          <input
            id={inputId}
            type="checkbox"
            checked={checked}
            onChange={onToggleChecked}
            className="mt-0.5 w-4 h-4 rounded accent-[#0F766E] shrink-0 cursor-pointer"
          />
          <span className={`font-semibold leading-snug ${compact ? 'text-[11.5px]' : 'text-xs'} ${checked ? 'text-[#0F766E]' : 'text-[#0F2744]'}`}>
            I checked the eligibility criteria and meet them
          </span>
        </label>
      </div>

      {/* Portal button stays hidden until the checkbox is checked */}
      {checked && safeUrl ? (
        <a
          href={portalUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-testid={`revealed-portal-${idKey}`}
          className={
            buttonClassName ||
            'w-full min-h-[42px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors'
          }
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{portalLabel}</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </a>
      ) : (
        <div
          data-testid={`locked-portal-${idKey}`}
          className="w-full min-h-[38px] px-3 rounded-xl bg-slate-100 border border-dashed border-slate-300 text-slate-500 text-[11.5px] font-medium inline-flex items-center justify-center gap-1.5"
        >
          <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Check the box above to view portal</span>
        </div>
      )}
    </div>
  );
}
