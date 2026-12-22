import {
  Search,
  Bookmark,
  BookmarkCheck,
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
import { useMemo, useState } from 'react';
import { CATEGORY_META } from '../lib/language';
import { PortalEligibilityGate } from './PortalEligibilityGate';
import { INDIAN_STATES, type CategoryId, type LanguageCode, type OpportunityRecord } from '../lib/types';

interface ServicesViewProps {
  records: OpportunityRecord[];
  loading: boolean;
  language: LanguageCode;
  initialCategory?: CategoryId | 'all';
  savedIds: number[];
  confirmedPortalKeys: string[];
  onTogglePortalConfirmed: (key: string) => void;
  onToggleSave: (record: OpportunityRecord) => void;
  onSelectRecord: (record: OpportunityRecord) => void;
  onOpenFarmerModule: () => void;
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

export function ServicesView({
  records,
  loading,
  language,
  initialCategory = 'all',
  savedIds,
  confirmedPortalKeys,
  onTogglePortalConfirmed,
  onToggleSave,
  onSelectRecord,
  onOpenFarmerModule,
}: ServicesViewProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>(initialCategory);
  const [stateFilter, setStateFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((rec) => {
      if (category !== 'all' && rec.category !== category) return false;
      if (stateFilter !== 'all' && rec.scope === 'state') {
        if (!rec.states.some((s) => s.toLowerCase() === stateFilter.toLowerCase())) return false;
      }
      if (q) {
        const text = [
          rec.name,
          rec.nameTe ?? '',
          rec.nameHi ?? '',
          rec.description,
          rec.department,
        ]
          .join(' ')
          .toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [records, search, category, stateFilter]);

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#0F2744]">
            Government Services
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Find schemes, documents, and official portals.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenFarmerModule}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
        >
          <Sprout className="w-4 h-4" aria-hidden="true" />
          Farmer Help
        </button>
      </div>

      {/* Simple Search + State Filter */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8 relative flex items-center">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 pointer-events-none" aria-hidden="true" />
            <label htmlFor="service-search" className="sr-only">
              Search services
            </label>
            <input
              id="service-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search scheme, job, health, housing…"
              className="w-full h-12 pl-11 pr-3 rounded-xl border border-slate-300 text-sm text-[#0F2744] bg-white"
            />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="service-state" className="sr-only">
              State
            </label>
            <select
              id="service-state"
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="w-full h-12 px-3 rounded-xl border border-slate-300 text-sm bg-white text-[#0F2744]"
            >
              <option value="all">All India</option>
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setCategory('all')}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer ${
              category === 'all'
                ? 'bg-[#0F2744] text-white'
                : 'bg-[#F3F6F9] text-[#0F2744] hover:bg-slate-200'
            }`}
          >
            All
          </button>
          {CATEGORY_META.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer ${
                category === cat.id
                  ? 'bg-[#0F2744] text-white'
                  : 'bg-[#F3F6F9] text-[#0F2744] hover:bg-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Simple Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-44 bg-white border border-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm text-slate-600">No services match your search.</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('all');
              setStateFilter('all');
            }}
            className="min-h-[40px] px-4 rounded-xl bg-[#F0FDFA] text-[#0F766E] text-sm font-semibold cursor-pointer"
          >
            Show All
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((rec) => {
            const Icon = CAT_ICON[rec.category] ?? Landmark;
            const title =
              language === 'te' && rec.nameTe
                ? rec.nameTe
                : language === 'hi' && rec.nameHi
                ? rec.nameHi
                : rec.name;
            const saved = savedIds.includes(rec.id);

            return (
              <article
                key={rec.id}
                className="bg-white border border-slate-200 hover:border-[#0F766E] rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="w-10 h-10 rounded-xl bg-[#F0FDFA] text-[#0F766E] inline-flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleSave(rec)}
                      aria-label={saved ? 'Remove bookmark' : 'Save'}
                      className={`h-9 w-9 rounded-xl inline-flex items-center justify-center cursor-pointer ${
                        saved ? 'bg-[#F0FDFA] text-[#0F766E]' : 'bg-[#F3F6F9] text-slate-500'
                      }`}
                    >
                      {saved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                    </button>
                  </div>

                  <div>
                    <h2 className="font-display font-bold text-base text-[#0F2744] leading-snug">
                      {title}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      {rec.scope === 'national' ? 'All India' : rec.states.join(', ')}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-slate-100">
                  <PortalEligibilityGate
                    idKey={`service-${rec.id}`}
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
                    className="w-full min-h-[40px] rounded-xl bg-[#F3F6F9] hover:bg-slate-200 text-xs font-semibold text-[#0F2744] cursor-pointer"
                  >
                    View Details
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
