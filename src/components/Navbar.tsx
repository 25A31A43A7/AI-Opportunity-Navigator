import { Menu, X, Globe, UserRound, HelpCircle, LogOut, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { UI_TEXT } from '../lib/language';
import type { LanguageCode } from '../lib/types';

export type PageRoute =
  | 'home'
  | 'services'
  | 'farmer'
  | 'opportunities'
  | 'skills'
  | 'dashboard'
  | 'admin'
  | 'about';

interface NavbarProps {
  activePage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  user: { email: string; displayName: string | null; role: string } | null;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onSignOut: () => void;
}

export function Navbar({
  activePage,
  onNavigate,
  language,
  onLanguageChange,
  user,
  onOpenAuth,
  onSignOut,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = UI_TEXT[language];

  const handleNav = (page: PageRoute) => {
    onNavigate(page);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Small logo and name */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2"
          aria-label="AI Opportunity Navigator Home"
        >
          <span
            aria-hidden="true"
            className="w-9 h-9 rounded-xl bg-[#0F766E] text-white inline-flex items-center justify-center shrink-0"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-current" strokeWidth="2.2">
              <circle cx="12" cy="12" r="8" />
              <path d="M12 6.5l2.2 5.3L19.5 12l-5.3 2.2L12 19.5l-2.2-5.3L4.5 12l5.3-2.2L12 6.5z" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="font-display font-bold text-[15px] sm:text-base tracking-tight text-[#0F2744]">
            <span className="sm:hidden">AI Navigator</span>
            <span className="hidden sm:inline">AI Opportunity Navigator</span>
          </span>
        </button>

        {/* Right Controls: Language selector + Help + Simple Profile icon */}
        <div className="hidden sm:flex items-center gap-2.5 shrink-0">
          <div className="inline-flex items-center gap-1.5 bg-[#F3F6F9] border border-slate-200 rounded-xl px-2.5 h-10">
            <Globe className="w-4 h-4 text-[#0F766E] shrink-0" aria-hidden="true" />
            <label htmlFor="header-lang-select" className="sr-only">
              Select language
            </label>
            <select
              id="header-lang-select"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
              className="bg-transparent text-sm font-medium text-[#0F2744] cursor-pointer pr-1 focus:outline-none"
            >
              <option value="en">English</option>
              <option value="te">తెలుగు</option>
              <option value="hi">हिन्दी</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => handleNav('about')}
            aria-label={t.help}
            title={t.help}
            className={`h-10 px-3 rounded-xl inline-flex items-center gap-1.5 text-sm font-medium border transition-colors cursor-pointer ${
              activePage === 'about'
                ? 'bg-[#F0FDFA] text-[#0F766E] border-[#0F766E]/40'
                : 'bg-white text-[#0F2744] border-slate-200 hover:bg-[#F3F6F9]'
            }`}
          >
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
            <span>{t.help}</span>
          </button>

          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className={`h-10 px-3 rounded-xl inline-flex items-center gap-1.5 text-sm font-medium border transition-colors cursor-pointer ${
                activePage === 'admin'
                  ? 'bg-[#F0FDFA] text-[#0F766E] border-[#0F766E]/40'
                  : 'bg-white text-[#0F2744] border-slate-200 hover:bg-[#F3F6F9]'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
              <span>Admin</span>
            </button>
          )}

          {user ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleNav('dashboard')}
                aria-label={t.profile}
                title={user.displayName || user.email}
                className="h-10 px-3 rounded-xl bg-[#0F2744] text-white inline-flex items-center gap-2 text-sm font-medium hover:bg-[#17365D] transition-colors max-w-[160px] cursor-pointer"
              >
                <UserRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{user.displayName?.split(' ')[0] || t.dashboard}</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                aria-label="Sign out"
                title="Sign out"
                className="h-10 w-10 rounded-xl border border-slate-200 inline-flex items-center justify-center text-slate-600 hover:bg-[#F3F6F9] hover:text-[#0F2744] cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ) : activePage === 'about' ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="h-10 px-3.5 rounded-xl bg-[#F0FDFA] border border-[#0F766E]/40 text-[#0F766E] inline-flex items-center text-sm font-semibold hover:bg-[#CCFBF1]/60 transition-colors cursor-pointer whitespace-nowrap"
              >
                Register
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                aria-label={t.signIn}
                title={t.signIn}
                className="h-10 px-3.5 rounded-xl bg-[#0F2744] text-white inline-flex items-center gap-2 text-sm font-medium hover:bg-[#17365D] transition-colors cursor-pointer whitespace-nowrap"
              >
                <UserRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.signIn}</span>
              </button>
            </div>
          ) : null}
        </div>

        {/* Mobile compact bar */}
        <div className="flex sm:hidden items-center gap-2 shrink-0">
          <label htmlFor="mobile-lang-select" className="sr-only">
            Select language
          </label>
          <select
            id="mobile-lang-select"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
            className="bg-[#F3F6F9] text-xs font-semibold text-[#0F2744] border border-slate-200 rounded-lg px-2 h-10 shrink-0"
          >
            <option value="en">EN</option>
            <option value="te">తె</option>
            <option value="hi">हि</option>
          </select>
          {user ? (
            <>
              <button
                type="button"
                onClick={() => handleNav('dashboard')}
                aria-label={t.profile}
                className="h-10 w-10 rounded-lg bg-[#0F2744] text-white inline-flex items-center justify-center"
              >
                <UserRound className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={mobileOpen}
                className="h-10 w-10 rounded-lg text-[#0F2744] border border-slate-200 hover:bg-slate-100 inline-flex items-center justify-center"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => handleNav(activePage === 'about' ? 'home' : 'about')}
              aria-label={activePage === 'about' ? t.signIn : t.help}
              className="h-10 px-3 rounded-lg text-xs font-semibold text-[#0F2744] border border-slate-200 hover:bg-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              {activePage === 'about' ? (
                <>
                  <UserRound className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                  <span>{t.signIn}</span>
                </>
              ) : (
                <>
                  <HelpCircle className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                  <span>{t.help}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Simple navigation strip on desktop (visible only when signed in on inner pages) */}
      {user && activePage !== 'home' && (
        <nav
          aria-label="Primary"
          className="hidden sm:block border-t border-slate-100 bg-[#FAFBFC]"
        >
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 h-11 flex items-center gap-6 text-sm font-medium">
            {(
              [
                { id: 'home', label: t.home },
                { id: 'services', label: t.services },
                { id: 'opportunities', label: t.opportunities },
                { id: 'skills', label: t.skills },
                { id: 'dashboard', label: t.dashboard },
              ] as { id: PageRoute; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`h-full border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  activePage === item.id || (item.id === 'services' && activePage === 'farmer')
                    ? 'border-[#0F766E] text-[#0F766E] font-semibold'
                    : 'border-transparent text-slate-600 hover:text-[#0F2744]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </nav>
      )}

      {/* Mobile Drawer (only when signed in) */}
      {user && mobileOpen && (
        <div className="sm:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1.5">
          {(
            [
              { id: 'home', label: t.home },
              { id: 'services', label: t.services },
              { id: 'farmer', label: 'Farmer Help' },
              { id: 'opportunities', label: t.opportunities },
              { id: 'skills', label: t.skills },
              { id: 'dashboard', label: t.dashboard },
              { id: 'about', label: t.help },
            ] as { id: PageRoute; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full text-left px-4 py-3 rounded-xl text-base font-medium min-h-[48px] ${
                activePage === item.id
                  ? 'bg-[#F0FDFA] text-[#0F766E] font-semibold'
                  : 'text-[#0F2744] hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className="w-full text-left px-4 py-3 rounded-xl text-base font-medium text-[#0F2744] hover:bg-slate-50 min-h-[48px]"
            >
              Admin Console
            </button>
          )}
          {!user && (
            <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onOpenAuth('register');
                  setMobileOpen(false);
                }}
                className="min-h-[46px] rounded-xl bg-[#0F766E] text-white text-sm font-semibold"
              >
                Register
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenAuth('login');
                  setMobileOpen(false);
                }}
                className="min-h-[46px] rounded-xl bg-[#0F2744] text-white text-sm font-semibold"
              >
                {t.signIn}
              </button>
            </div>
          )}
          {user && (
            <button
              type="button"
              onClick={() => {
                onSignOut();
                setMobileOpen(false);
              }}
              className="w-full text-left px-4 py-3 rounded-xl text-base font-medium text-red-700 hover:bg-red-50 min-h-[48px]"
            >
              Sign Out
            </button>
          )}
        </div>
      )}
    </header>
  );
}
