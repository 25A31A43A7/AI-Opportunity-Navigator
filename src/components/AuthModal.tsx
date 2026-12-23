import { X, KeyRound, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AuthForm, type AuthModalMode } from './AuthForm';

export type { AuthModalMode };

interface AuthModalProps {
  open: boolean;
  initialMode?: AuthModalMode;
  onClose: () => void;
  onGoogleSignIn: () => Promise<void>;
  onOtpSuccess: () => Promise<void>;
}

export function AuthModal({
  open,
  initialMode = 'login',
  onClose,
  onGoogleSignIn,
  onOtpSuccess,
}: AuthModalProps) {
  const [activeMode, setActiveMode] = useState<AuthModalMode>(initialMode);

  useEffect(() => {
    if (open) {
      setActiveMode(initialMode);
    }
  }, [open, initialMode]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 shadow-xl space-y-5 my-auto">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-[#F0FDFA] text-[#0F766E] inline-flex items-center justify-center shrink-0">
              {activeMode === 'register' ? (
                <UserPlus className="w-5 h-5" aria-hidden="true" />
              ) : (
                <KeyRound className="w-5 h-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <h2 id="auth-modal-title" className="font-display font-bold text-xl text-[#0F2744]">
                {activeMode === 'register' ? 'Citizen Registration' : 'Citizen Login'}
              </h2>
              <p className="text-xs text-slate-500">
                {activeMode === 'register'
                  ? 'Create your account with your mobile number.'
                  : 'Sign in using your registered mobile number.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign-in"
            className="p-2 text-slate-500 hover:text-[#0F2744] rounded-xl hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <AuthForm
          initialMode={initialMode}
          onModeChange={setActiveMode}
          onGoogleSignIn={onGoogleSignIn}
          onOtpSuccess={onOtpSuccess}
          onDone={onClose}
          showHeader={false}
          showGuestOption={true}
          resetKey={open ? `open-${initialMode}` : 'closed'}
        />
      </div>
    </div>
  );
}
