import { onAuthStateChanged } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import { AboutView } from './components/AboutView';
import { AdminView } from './components/AdminView';
import { AuthModal } from './components/AuthModal';
import { DashboardView } from './components/DashboardView';
import { FarmerAssistantView } from './components/FarmerAssistantView';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { Navbar, type PageRoute } from './components/Navbar';
import { OpportunitiesView } from './components/OpportunitiesView';
import { ServiceDetailModal } from './components/ServiceDetailModal';
import { ServicesView } from './components/ServicesView';
import { SkillNavigatorView } from './components/SkillNavigatorView';
import { WelcomeView } from './components/WelcomeView';
import { auth, authFetch, clearOtpToken, getOtpToken, logOut, signInWithGoogle } from './lib/firebase';
import {
  EMPTY_PROFILE,
  type CategoryId,
  type CitizenProfile,
  type ConversationSummary,
  type EligibilityEvaluation,
  type LanguageCode,
  type LanguageConfig,
  type OpportunityRecord,
} from './lib/types';

export default function App() {
  const [page, setPage] = useState<PageRoute>('home');
  const [serviceInitialCategory, setServiceInitialCategory] = useState<CategoryId | 'all'>('all');
  const [oppInitialFilter, setOppInitialFilter] = useState<'ALL' | 'education' | 'jobs' | 'internships' | 'skills'>('ALL');
  const [skillInitialRecordId, setSkillInitialRecordId] = useState<number | null>(null);
  const [language, setLanguage] = useState<LanguageCode>('en');

  const [records, setRecords] = useState<OpportunityRecord[]>([]);
  const [languages, setLanguages] = useState<LanguageConfig[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [user, setUser] = useState<{ email: string; displayName: string | null; role: string } | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [profile, setProfile] = useState<CitizenProfile>(EMPTY_PROFILE);
  const [savedIds, setSavedIds] = useState<number[]>([]);
  const [confirmedPortalKeys, setConfirmedPortalKeys] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('ainav_confirmed_portals');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [roadmapProgress, setRoadmapProgress] = useState<Record<string, boolean>>({});
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);

  const handleTogglePortalConfirmed = useCallback((key: string) => {
    setConfirmedPortalKeys((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      try {
        localStorage.setItem('ainav_confirmed_portals', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const openAuth = (mode: 'login' | 'register' = 'login') => {
    setAuthModalMode(mode);
    if (!user) {
      setPage('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setAuthModalOpen(true);
  };
  const [selectedDetail, setSelectedDetail] = useState<{
    record: OpportunityRecord;
    evaluation?: EligibilityEvaluation;
  } | null>(null);

  const loadLanguages = useCallback(async () => {
    try {
      const langRes = await fetch('/api/languages');
      if (langRes.ok) {
        const langData = await langRes.json();
        setLanguages(langData.languages ?? []);
      }
    } catch {
      // Fall back to default language list in AboutView
    }
  }, []);

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const oppRes = await fetch('/api/opportunities');
      if (!oppRes.ok) {
        throw new Error('Unable to load government services catalog.');
      }
      const oppData = await oppRes.json();
      setRecords(oppData.opportunities ?? []);
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : 'Network error loading catalog.');
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const loadAccountBundle = useCallback(async () => {
    try {
      const res = await authFetch('/api/me');
      if (!res.ok) {
        if (res.status === 401 && getOtpToken()) {
          clearOtpToken();
        }
        return false;
      }
      const data = await res.json();
      setUser(data.user);
      if (data.profile) {
        setProfile(data.profile);
        if (
          data.profile.preferredLanguage === 'en' ||
          data.profile.preferredLanguage === 'te' ||
          data.profile.preferredLanguage === 'hi'
        ) {
          setLanguage(data.profile.preferredLanguage);
        }
      }
      setSavedIds(Array.isArray(data.savedIds) ? data.savedIds : []);
      setRoadmapProgress(data.roadmapProgress ?? {});
      setConversations(Array.isArray(data.conversations) ? data.conversations : []);
      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    void loadLanguages();
  }, [loadLanguages]);

  useEffect(() => {
    if (user) {
      void loadCatalog();
    } else {
      setRecords([]);
      setCatalogLoading(false);
      setCatalogError(null);
    }
  }, [user, loadCatalog]);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser || getOtpToken()) {
        await loadAccountBundle();
      } else if (active) {
        setUser(null);
        setConversations([]);
      }
      if (active) {
        setAuthChecking(false);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [loadAccountBundle]);

  const handleNavigate = (nextPage: PageRoute, category?: CategoryId) => {
    if (!user && nextPage !== 'about' && nextPage !== 'home') {
      setPage('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (category) {
      setServiceInitialCategory(category);
    } else if (nextPage === 'services' && !category) {
      setServiceInitialCategory('all');
    }
    if (nextPage === 'opportunities') {
      setOppInitialFilter('ALL');
    }
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenOpportunityFilter = (
    filter: 'ALL' | 'education' | 'jobs' | 'internships' | 'skills'
  ) => {
    if (!user) {
      setPage('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setOppInitialFilter(filter);
    setPage('opportunities');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoogleSignIn = async () => {
    await signInWithGoogle();
    await loadAccountBundle();
    setPage('home');
  };

  const handleSignOut = async () => {
    await logOut();
    setUser(null);
    setProfile(EMPTY_PROFILE);
    setRecords([]);
    setConversations([]);
    setSavedIds([]);
    setRoadmapProgress({});
    setSelectedDetail(null);
    setPage('home');
  };

  const handleSaveProfile = async (updated: CitizenProfile) => {
    setProfile(updated);
    if (!user) {
      return;
    }
    const res = await authFetch('/api/me/profile', {
      method: 'PUT',
      body: JSON.stringify(updated),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'Could not save profile to database.');
    }
  };

  const handleToggleSave = async (record: OpportunityRecord) => {
    const isCurrentlySaved = savedIds.includes(record.id);
    const nextSaved = isCurrentlySaved
      ? savedIds.filter((id) => id !== record.id)
      : [...savedIds, record.id];
    setSavedIds(nextSaved);

    if (user) {
      try {
        if (isCurrentlySaved) {
          await authFetch(`/api/me/saved/${record.id}`, { method: 'DELETE' });
        } else {
          await authFetch('/api/me/saved', {
            method: 'POST',
            body: JSON.stringify({ opportunityId: record.id }),
          });
        }
      } catch {
        setSavedIds(savedIds);
      }
    }
  };

  const handleToggleRoadmapStep = async (stepId: string, completed: boolean) => {
    setRoadmapProgress((prev) => ({ ...prev, [stepId]: completed }));
    if (user) {
      try {
        await authFetch('/api/me/roadmap', {
          method: 'PUT',
          body: JSON.stringify({ stepId, completed }),
        });
      } catch {
        // Keep optimistic state if network glitches
      }
    }
  };

  const handleDeleteConversation = async (id: number) => {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (user) {
      try {
        await authFetch(`/api/me/conversations/${id}`, { method: 'DELETE' });
      } catch {
        void loadAccountBundle();
      }
    }
  };

  const handleLoadDemoStudent = () => {
    setProfile({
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
      projects: [],
      consentGiven: true,
    });
  };

  const handleOpenSkillGap = (record: OpportunityRecord) => {
    setSkillInitialRecordId(record.id);
    setPage('skills');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFC] text-[#0F2744]">
      <Navbar
        activePage={page}
        onNavigate={(p) => handleNavigate(p)}
        language={language}
        onLanguageChange={setLanguage}
        user={user}
        onOpenAuth={openAuth}
        onSignOut={() => void handleSignOut()}
      />

      <main className="flex-1">
        {authChecking ? (
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-20 flex items-center justify-center">
            <div className="text-sm font-medium text-slate-500">Loading AI Opportunity Navigator…</div>
          </div>
        ) : !user ? (
          page === 'about' ? (
            <AboutView
              languages={languages}
              showOfficialPortals={false}
              onBackToSignIn={() => handleNavigate('home')}
            />
          ) : (
            <WelcomeView
              language={language}
              initialMode={authModalMode}
              onGoogleSignIn={handleGoogleSignIn}
              onOtpSuccess={async () => {
                await loadAccountBundle();
                setPage('home');
              }}
            />
          )
        ) : (
          <>
            {catalogError && (
              <div className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-6">
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-center justify-between gap-4">
                  <span>{catalogError}</span>
                  <button
                    type="button"
                    onClick={() => void loadCatalog()}
                    className="text-xs font-semibold underline cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              </div>
            )}

            {page === 'home' && (
              <HomeView
                language={language}
                onLanguageChange={setLanguage}
                profile={profile}
                onNavigate={handleNavigate}
                onOpenOpportunityFilter={handleOpenOpportunityFilter}
                onSelectRecord={(rec) => setSelectedDetail({ record: rec })}
                confirmedPortalKeys={confirmedPortalKeys}
                onTogglePortalConfirmed={handleTogglePortalConfirmed}
                onConversationSaved={() => {
                  if (user) void loadAccountBundle();
                }}
              />
            )}

            {page === 'services' && (
              <ServicesView
                records={records}
                loading={catalogLoading}
                language={language}
                initialCategory={serviceInitialCategory}
                savedIds={savedIds}
                confirmedPortalKeys={confirmedPortalKeys}
                onTogglePortalConfirmed={handleTogglePortalConfirmed}
                onToggleSave={(r) => void handleToggleSave(r)}
                onSelectRecord={(rec) => setSelectedDetail({ record: rec })}
                onOpenFarmerModule={() => handleNavigate('farmer')}
              />
            )}

            {page === 'farmer' && (
              <FarmerAssistantView
                language={language}
                confirmedPortalKeys={confirmedPortalKeys}
                onTogglePortalConfirmed={handleTogglePortalConfirmed}
                onBack={() => handleNavigate('home')}
              />
            )}

            {page === 'opportunities' && (
              <OpportunitiesView
                key={oppInitialFilter}
                records={records}
                profile={profile}
                initialCategory={oppInitialFilter}
                onUpdateProfile={setProfile}
                onSaveProfile={handleSaveProfile}
                savedIds={savedIds}
                confirmedPortalKeys={confirmedPortalKeys}
                onTogglePortalConfirmed={handleTogglePortalConfirmed}
                onToggleSave={(r) => void handleToggleSave(r)}
                onSelectRecord={(record, evaluation) => setSelectedDetail({ record, evaluation })}
                onOpenSkillGap={handleOpenSkillGap}
                isSignedIn={Boolean(user)}
              />
            )}

            {page === 'skills' && (
              <SkillNavigatorView
                records={records}
                profile={profile}
                initialRecordId={skillInitialRecordId}
                roadmapProgress={roadmapProgress}
                onToggleRoadmapStep={(id, done) => void handleToggleRoadmapStep(id, done)}
                onLoadDemoStudent={handleLoadDemoStudent}
              />
            )}

            {page === 'dashboard' && (
              <DashboardView
                user={user}
                profile={profile}
                records={records}
                savedIds={savedIds}
                confirmedPortalKeys={confirmedPortalKeys}
                onTogglePortalConfirmed={handleTogglePortalConfirmed}
                roadmapProgress={roadmapProgress}
                conversations={conversations}
                onDeleteConversation={(id) => void handleDeleteConversation(id)}
                onSelectRecord={(rec) => setSelectedDetail({ record: rec })}
                onNavigate={(p) => handleNavigate(p)}
                onOpenAuth={() => setAuthModalOpen(true)}
              />
            )}

            {page === 'admin' && (
              <AdminView
                user={user}
                onOpenAuth={() => setAuthModalOpen(true)}
                onCatalogChanged={() => void loadCatalog()}
              />
            )}

            {page === 'about' && <AboutView languages={languages} showOfficialPortals={true} />}
          </>
        )}
      </main>

      <Footer onNavigate={(p) => handleNavigate(p)} isSignedIn={Boolean(user)} />

      {user && (
        <ServiceDetailModal
          record={selectedDetail?.record ?? null}
          evaluation={selectedDetail?.evaluation}
          language={language}
          isSaved={selectedDetail ? savedIds.includes(selectedDetail.record.id) : false}
          portalConfirmed={selectedDetail ? confirmedPortalKeys.includes(`opp-${selectedDetail.record.id}`) : false}
          onTogglePortalConfirmed={handleTogglePortalConfirmed}
          onToggleSave={(r) => void handleToggleSave(r)}
          onClose={() => setSelectedDetail(null)}
          onOpenSkillGap={handleOpenSkillGap}
        />
      )}

      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onGoogleSignIn={handleGoogleSignIn}
        onOtpSuccess={async () => {
          await loadAccountBundle();
        }}
      />
    </div>
  );
}
