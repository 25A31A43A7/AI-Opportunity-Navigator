import type { PageRoute } from './Navbar';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
  isSignedIn?: boolean;
}

export function Footer({ onNavigate, isSignedIn = true }: FooterProps) {
  const go = (page: PageRoute) => {
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-600">
        <div className="space-y-1">
          <div className="font-display font-bold text-sm text-[#0F2744]">
            AI Opportunity Navigator
          </div>
          <p className="text-slate-500">
            Demo guide linking to official portals. Never share Aadhaar, OTP, or bank passwords.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-medium">
          {isSignedIn && (
            <>
              <button type="button" onClick={() => go('services')} className="hover:text-[#0F766E] cursor-pointer">
                Services
              </button>
              <button type="button" onClick={() => go('farmer')} className="hover:text-[#0F766E] cursor-pointer">
                Farmer Help
              </button>
              <button type="button" onClick={() => go('opportunities')} className="hover:text-[#0F766E] cursor-pointer">
                Opportunities
              </button>
              <button type="button" onClick={() => go('skills')} className="hover:text-[#0F766E] cursor-pointer">
                Skills
              </button>
            </>
          )}
          <button type="button" onClick={() => go('about')} className="hover:text-[#0F766E] cursor-pointer">
            Help &amp; Privacy
          </button>
          {isSignedIn && (
            <a href="https://www.myscheme.gov.in" target="_blank" rel="noopener noreferrer" className="text-[#0F766E] hover:underline">
              myScheme.gov.in
            </a>
          )}
        </div>
      </div>
    </footer>
  );
}
