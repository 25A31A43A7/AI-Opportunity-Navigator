import { ShieldCheck, Plus, CheckCircle2, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { authFetch } from '../lib/firebase';
import { CATEGORY_META } from '../lib/language';
import type {
  CategoryId,
  FeedbackReport,
  LanguageConfig,
  OpportunityRecord,
} from '../lib/types';

interface AdminViewProps {
  user: { email: string; displayName: string | null; role: string } | null;
  onOpenAuth: () => void;
  onCatalogChanged: () => void;
}

export function AdminView({ user, onOpenAuth, onCatalogChanged }: AdminViewProps) {
  const [tab, setTab] = useState<'records' | 'languages' | 'feedback'>('records');
  const [records, setRecords] = useState<OpportunityRecord[]>([]);
  const [languages, setLanguages] = useState<LanguageConfig[]>([]);
  const [feedback, setFeedback] = useState<FeedbackReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [newRec, setNewRec] = useState({
    name: '',
    kind: 'service' as 'service' | 'opportunity',
    category: 'education' as CategoryId,
    department: '',
    scope: 'national' as 'national' | 'state',
    beneficiaryCategory: '',
    eligibilitySummary: '',
    officialUrl: 'https://www.myscheme.gov.in',
    sourceUrl: 'https://www.myscheme.gov.in',
    deadline: '',
    infoStatus: 'verified_official' as 'verified_official' | 'demo_sample' | 'expired',
  });

  const [newLang, setNewLang] = useState({
    code: '',
    name: '',
    nativeName: '',
    status: 'planned_bhashini' as 'active' | 'planned_bhashini',
    speechCode: '',
  });

  const isAdmin = Boolean(user && user.role === 'admin');

  const loadAdminData = async () => {
    if (!isAdmin) return;
    setLoading(true);
    setErr(null);
    try {
      const [recRes, langRes, fbRes] = await Promise.all([
        authFetch('/api/admin/opportunities'),
        fetch('/api/languages'),
        authFetch('/api/admin/feedback'),
      ]);
      if (!recRes.ok) throw new Error('Could not load admin catalog.');
      const recJson = await recRes.json();
      const langJson = await langRes.json();
      const fbJson = await fbRes.json();
      setRecords(recJson.opportunities ?? []);
      setLanguages(langJson.languages ?? []);
      setFeedback(fbJson.reports ?? []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Admin load failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAdminData();
  }, [isAdmin]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <ShieldCheck className="w-10 h-10 text-[#0F2744] mx-auto" aria-hidden="true" />
        <h1 className="font-display font-bold text-2xl text-[#0F2744]">Administrator Console</h1>
        <p className="text-sm text-slate-600">
          Sign in with an authorized administrator Google account to manage government service records, deadlines, verification statuses, supported languages, and citizen reports.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="px-5 py-2.5 rounded-lg bg-[#0F2744] text-white text-sm font-semibold hover:bg-[#17365D] cursor-pointer"
        >
          Sign In as Administrator
        </button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-3">
        <ShieldCheck className="w-10 h-10 text-slate-400 mx-auto" aria-hidden="true" />
        <h1 className="font-display font-bold text-2xl text-[#0F2744]">Restricted Access</h1>
        <p className="text-sm text-slate-600">
          Signed in as <strong>{user.email}</strong>. This account has citizen access only. Administrator role is required to modify verified government records.
        </p>
      </div>
    );
  }

  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      const res = await authFetch('/api/admin/opportunities', {
        method: 'POST',
        body: JSON.stringify(newRec),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not add record.');
      setMsg('Record added to PostgreSQL database.');
      setNewRec({
        ...newRec,
        name: '',
        department: '',
        beneficiaryCategory: '',
        eligibilitySummary: '',
        deadline: '',
      });
      await loadAdminData();
      onCatalogChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to create record.');
    }
  };

  const handleMarkStatus = async (
    id: number,
    infoStatus: 'verified_official' | 'demo_sample' | 'expired'
  ) => {
    try {
      const res = await authFetch(`/api/admin/opportunities/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          infoStatus,
          lastVerifiedDate: new Date().toISOString().slice(0, 10),
        }),
      });
      if (!res.ok) throw new Error('Update failed.');
      setMsg(`Updated verification status to ${infoStatus}.`);
      await loadAdminData();
      onCatalogChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Update failed.');
    }
  };

  const handleDeleteRecord = async (id: number) => {
    try {
      const res = await authFetch(`/api/admin/opportunities/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      setMsg('Record removed.');
      await loadAdminData();
      onCatalogChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Delete failed.');
    }
  };

  const handleAddLanguage = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    try {
      const res = await authFetch('/api/admin/languages', {
        method: 'POST',
        body: JSON.stringify(newLang),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save language.');
      setNewLang({ code: '', name: '', nativeName: '', status: 'planned_bhashini', speechCode: '' });
      setMsg('Language entry saved.');
      await loadAdminData();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to save language.');
    }
  };

  const handleResolveFeedback = async (id: number, status: 'open' | 'resolved') => {
    try {
      const res = await authFetch(`/api/admin/feedback/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Could not update report.');
      await loadAdminData();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Update failed.');
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-3xl text-[#0F2744]">Admin Console</h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage government services, eligibility summaries, source URLs, deadlines, supported languages, and outdated-record feedback.
          </p>
        </div>
        <span className="text-xs text-slate-500">Admin: {user.email}</span>
      </div>

      {/* Tabs */}
      <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg gap-1">
        <button
          type="button"
          onClick={() => setTab('records')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
            tab === 'records' ? 'bg-white text-[#0F2744] shadow-sm' : 'text-slate-600'
          }`}
        >
          Records ({records.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('languages')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
            tab === 'languages' ? 'bg-white text-[#0F2744] shadow-sm' : 'text-slate-600'
          }`}
        >
          Languages ({languages.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('feedback')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
            tab === 'feedback' ? 'bg-white text-[#0F2744] shadow-sm' : 'text-slate-600'
          }`}
        >
          Feedback Queue ({feedback.filter((f) => f.status === 'open').length})
        </button>
      </div>

      {msg && <div className="p-3 rounded-lg bg-[#F0FDFA] border border-[#0F766E]/25 text-xs text-[#0F766E]">{msg}</div>}
      {err && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">{err}</div>}
      {loading && <div className="text-sm text-slate-500">Loading admin data…</div>}

      {tab === 'records' && (
        <div className="space-y-6">
          <form onSubmit={handleAddRecord} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="font-display font-semibold text-base text-[#0F2744] flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-[#0F766E]" /> Add New Government Service or Opportunity
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                required
                placeholder="Scheme / Opportunity Name"
                value={newRec.name}
                onChange={(e) => setNewRec({ ...newRec, name: e.target.value })}
                className="h-9 px-3 rounded-md border border-slate-300 text-xs"
              />
              <select
                value={newRec.category}
                onChange={(e) => setNewRec({ ...newRec, category: e.target.value as CategoryId })}
                className="h-9 px-2 rounded-md border border-slate-300 text-xs bg-white"
              >
                {CATEGORY_META.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Department / Ministry"
                value={newRec.department}
                onChange={(e) => setNewRec({ ...newRec, department: e.target.value })}
                className="h-9 px-3 rounded-md border border-slate-300 text-xs"
              />
              <input
                type="url"
                required
                placeholder="Official Portal URL (https://...)"
                value={newRec.officialUrl}
                onChange={(e) => setNewRec({ ...newRec, officialUrl: e.target.value, sourceUrl: e.target.value })}
                className="h-9 px-3 rounded-md border border-slate-300 text-xs"
              />
              <input
                type="text"
                placeholder="Eligibility Summary"
                value={newRec.eligibilitySummary}
                onChange={(e) => setNewRec({ ...newRec, eligibilitySummary: e.target.value })}
                className="h-9 px-3 rounded-md border border-slate-300 text-xs"
              />
              <input
                type="date"
                value={newRec.deadline}
                onChange={(e) => setNewRec({ ...newRec, deadline: e.target.value })}
                className="h-9 px-3 rounded-md border border-slate-300 text-xs"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-[#0F766E] hover:bg-[#0D9488] text-white text-xs font-semibold cursor-pointer"
            >
              Save Record to Database
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-slate-200 bg-[#FAFBFC] text-slate-600">
                  <th className="py-3 px-4 font-semibold">Name</th>
                  <th className="py-3 px-3 font-semibold">Category</th>
                  <th className="py-3 px-3 font-semibold">Status</th>
                  <th className="py-3 px-3 font-semibold">Verified</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id} className="border-b border-slate-100 last:border-b-0">
                    <td className="py-3 px-4 font-medium text-[#0F2744] max-w-xs truncate">{r.name}</td>
                    <td className="py-3 px-3 text-slate-600 capitalize">{r.category.replace('_', ' & ')}</td>
                    <td className="py-3 px-3">
                      <select
                        value={r.infoStatus}
                        onChange={(e) =>
                          void handleMarkStatus(
                            r.id,
                            e.target.value as 'verified_official' | 'demo_sample' | 'expired'
                          )
                        }
                        className="h-7 px-1.5 border border-slate-200 rounded text-[11px] bg-white"
                      >
                        <option value="demo_sample">Demo Record</option>
                        <option value="verified_official">Verified Official</option>
                        <option value="expired">Expired</option>
                      </select>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-500 tabular-nums">{r.lastVerifiedDate}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDeleteRecord(r.id)}
                        aria-label={`Delete ${r.name}`}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'languages' && (
        <div className="space-y-5">
          <form onSubmit={handleAddLanguage} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Code</label>
              <input
                type="text"
                required
                placeholder="ta"
                value={newLang.code}
                onChange={(e) => setNewLang({ ...newLang, code: e.target.value })}
                className="w-20 h-9 px-2.5 rounded border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Name</label>
              <input
                type="text"
                required
                placeholder="Tamil"
                value={newLang.name}
                onChange={(e) => setNewLang({ ...newLang, name: e.target.value })}
                className="w-36 h-9 px-2.5 rounded border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Native Script</label>
              <input
                type="text"
                required
                placeholder="தமிழ்"
                value={newLang.nativeName}
                onChange={(e) => setNewLang({ ...newLang, nativeName: e.target.value })}
                className="w-36 h-9 px-2.5 rounded border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Integration Status</label>
              <select
                value={newLang.status}
                onChange={(e) =>
                  setNewLang({ ...newLang, status: e.target.value as 'active' | 'planned_bhashini' })
                }
                className="h-9 px-2 rounded border border-slate-300 text-xs bg-white"
              >
                <option value="planned_bhashini">Planned (BHASHINI)</option>
                <option value="active">Active</option>
              </select>
            </div>
            <button
              type="submit"
              className="h-9 px-4 rounded bg-[#0F766E] text-white text-xs font-semibold cursor-pointer"
            >
              Add / Update
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {languages.map((l) => (
              <div key={l.code} className="px-5 py-3.5 flex items-center justify-between text-sm">
                <div>
                  <span className="font-semibold text-[#0F2744]">{l.name}</span>{' '}
                  <span className="text-slate-600">({l.nativeName})</span>
                  <span className="ml-2 font-mono text-xs text-slate-400">{l.speechCode}</span>
                </div>
                <span className={`text-xs font-medium ${l.status === 'active' ? 'text-[#0F766E]' : 'text-slate-500'}`}>
                  {l.status === 'active' ? 'Active Demo Language' : 'Planned via BHASHINI'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'feedback' && (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {feedback.length === 0 ? (
            <div className="p-8 text-sm text-slate-600 text-center">
              No outdated-record reports submitted yet.
            </div>
          ) : (
            feedback.map((f) => (
              <div key={f.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs text-slate-500">
                    {f.opportunityName} · Reported by {f.userEmail}
                  </div>
                  <p className="text-sm text-[#0F2744]">{f.issueNote}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleResolveFeedback(f.id, f.status === 'open' ? 'resolved' : 'open')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    f.status === 'resolved'
                      ? 'bg-slate-100 text-slate-600'
                      : 'bg-[#F0FDFA] text-[#0F766E] border border-[#0F766E]/25'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {f.status === 'resolved' ? 'Resolved' : 'Mark Resolved'}
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
