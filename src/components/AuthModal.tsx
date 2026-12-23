import { X, ShieldCheck, KeyRound, UserPlus, ArrowLeft, CheckCircle2, Smartphone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { setOtpToken } from '../lib/firebase';

export type AuthModalMode = 'login' | 'register';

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
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [step, setStep] = useState<'input' | 'verify'>('input');
  const [mobile, setMobile] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [demoOtp, setDemoOtp] = useState<string | null>(null);
  const [smsSent, setSmsSent] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [maskedIdentifier, setMaskedIdentifier] = useState('');
  const [normalizedIdentifier, setNormalizedIdentifier] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setStep('input');
      setError(null);
      setDemoOtp(null);
      setSmsSent(false);
      setStatusNote(null);
      setOtpInput('');
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [secondsLeft]);

  if (!open) return null;

  const switchMode = (nextMode: AuthModalMode) => {
    setMode(nextMode);
    setStep('input');
    setError(null);
    setDemoOtp(null);
    setSmsSent(false);
    setStatusNote(null);
    setOtpInput('');
  };

  const handleRequestOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const digits = mobile.replace(/\D/g, '').slice(-10);
    if (mode === 'register' && name.trim().length < 2) {
      setError('Please enter your full name to register.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          mobile: digits,
          name: mode === 'register' ? name.trim() : name.trim() || undefined,
          email: mode === 'register' && email.trim() ? email.trim() : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not send OTP.');
      }
      setSmsSent(Boolean(data.smsSent));
      setDemoOtp(data.demoOtp ?? null);
      setStatusNote(data.note ?? null);
      setMaskedIdentifier(data.maskedIdentifier);
      setNormalizedIdentifier(data.identifier);
      setSecondsLeft(data.expiresInSeconds ?? 300);
      setOtpInput('');
      setStep('verify');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpInput.replace(/\D/g, '').length !== 6) {
      setError('Please enter the 6-digit OTP.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: normalizedIdentifier || mobile.trim(),
          otp: otpInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'OTP verification failed.');
      }
      setOtpToken(data.token);
      await onOtpSuccess();
      setStep('input');
      setDemoOtp(null);
      setOtpInput('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not verify OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      await onGoogleSignIn();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setLoading(false);
    }
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, '0');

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
              {mode === 'register' ? (
                <UserPlus className="w-5 h-5" aria-hidden="true" />
              ) : (
                <KeyRound className="w-5 h-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <h2 id="auth-modal-title" className="font-display font-bold text-xl text-[#0F2744]">
                {step === 'verify'
                  ? 'Verify Mobile OTP'
                  : mode === 'register'
                  ? 'Citizen Registration'
                  : 'Citizen Login'}
              </h2>
              <p className="text-xs text-slate-500">
                {step === 'verify'
                  ? smsSent
                    ? `SMS sent to ${maskedIdentifier}`
                    : `Mobile: ${maskedIdentifier}`
                  : mode === 'register'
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

        {/* Login / Register Tabs */}
        {step === 'input' && (
          <div
            role="tablist"
            aria-label="Account mode"
            className="grid grid-cols-2 p-1 rounded-xl bg-[#F3F6F9] border border-slate-200 gap-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`h-10 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-[#0F2744] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F2744]'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
              className={`h-10 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-[#0F2744] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F2744]'
              }`}
            >
              Register
            </button>
          </div>
        )}

        {step === 'input' ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="otp-name" className="block text-sm font-semibold text-[#0F2744] mb-1.5">
                  Full Name *
                </label>
                <input
                  id="otp-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Ravi Kumar"
                  className="w-full h-12 px-3.5 rounded-xl border border-slate-300 text-base text-[#0F2744] bg-white"
                />
              </div>
            )}

            <div>
              <label htmlFor="otp-mobile" className="block text-sm font-semibold text-[#0F2744] mb-1.5">
                Mobile Number *
              </label>
              <div className="flex items-center rounded-xl border border-slate-300 bg-white overflow-hidden focus-within:border-[#0F766E]">
                <span className="h-12 px-3.5 bg-[#F3F6F9] border-r border-slate-200 text-sm font-semibold text-[#0F2744] inline-flex items-center gap-1.5 shrink-0">
                  <Smartphone className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                  +91
                </span>
                <input
                  id="otp-mobile"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                  autoComplete="tel-national"
                  className="flex-1 h-12 px-3.5 text-base text-[#0F2744] bg-transparent focus:outline-none tabular-nums"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label htmlFor="otp-email" className="block text-sm font-semibold text-[#0F2744] mb-1.5">
                  Email (optional)
                </label>
                <input
                  id="otp-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full h-12 px-3.5 rounded-xl border border-slate-300 text-base text-[#0F2744] bg-white"
                />
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {loading
                ? 'Sending OTP…'
                : mode === 'register'
                ? 'Register & Send OTP'
                : 'Send OTP to Mobile'}
            </button>

            <p className="text-center text-xs text-slate-600">
              {mode === 'register' ? (
                <>
                  Already registered?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="font-semibold text-[#0F766E] hover:underline cursor-pointer"
                  >
                    Login here
                  </button>
                </>
              ) : (
                <>
                  New citizen?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="font-semibold text-[#0F766E] hover:underline cursor-pointer"
                  >
                    Register with mobile number
                  </button>
                </>
              )}
            </p>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            {smsSent ? (
              <div className="rounded-2xl bg-[#DCFCE7] border border-[#16A34A]/30 p-4 text-center space-y-1">
                <div className="text-sm font-semibold text-[#166534]">
                  OTP sent via SMS to {maskedIdentifier}
                </div>
                {secondsLeft > 0 && (
                  <div className="text-xs text-[#166534]/80 tabular-nums">
                    Expires in {mins}:{secs}
                  </div>
                )}
              </div>
            ) : (
              demoOtp && (
                <div
                  data-testid="on-screen-otp"
                  className="rounded-2xl bg-[#F0FDFA] border-2 border-[#0F766E]/40 p-4 text-center space-y-2"
                >
                  <div className="text-xs font-semibold text-[#0F766E]">
                    OTP (Shown on screen — SMS gateway demo fallback)
                  </div>
                  <div className="font-mono text-3xl font-bold tracking-[0.28em] text-[#0F2744] tabular-nums select-all">
                    {demoOtp}
                  </div>
                  <div className="flex items-center justify-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => setOtpInput(demoOtp)}
                      className="font-semibold text-[#0F766E] hover:underline cursor-pointer"
                    >
                      Tap to fill OTP
                    </button>
                    {secondsLeft > 0 && (
                      <span className="text-slate-500 tabular-nums">
                        Expires in {mins}:{secs}
                      </span>
                    )}
                  </div>
                  {statusNote && (
                    <p className="text-[11px] text-slate-500 leading-snug pt-1">
                      {statusNote}
                    </p>
                  )}
                </div>
              )
            )}

            <div>
              <label htmlFor="otp-code-input" className="block text-sm font-semibold text-[#0F2744] mb-1.5">
                Enter 6-digit OTP
              </label>
              <input
                id="otp-code-input"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                autoComplete="one-time-code"
                className="w-full h-12 px-4 rounded-xl border border-slate-300 font-mono text-xl tracking-[0.25em] text-center text-[#0F2744] bg-white"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || otpInput.length !== 6}
              className="w-full h-12 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              {loading
                ? 'Verifying…'
                : mode === 'register'
                ? 'Verify & Complete Registration'
                : 'Verify & Login'}
            </button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep('input');
                  setError(null);
                  setDemoOtp(null);
                }}
                className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-[#0F2744] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Change mobile number
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleRequestOtp()}
                className="font-semibold text-[#0F766E] hover:underline disabled:opacity-50 cursor-pointer"
              >
                Resend OTP
              </button>
            </div>
          </form>
        )}

        <div className="bg-[#F3F6F9] rounded-xl p-3 text-[11.5px] text-slate-600 flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Never share Aadhaar numbers, bank passwords, or real OTPs. Add Twilio or Fast2SMS keys in Secrets to send live SMS messages.
          </span>
        </div>

        <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleLogin}
            className="w-full h-11 px-4 rounded-xl bg-white border border-slate-300 hover:bg-[#F3F6F9] text-[#0F2744] text-sm font-semibold transition-colors cursor-pointer"
          >
            Continue with Google (Admin &amp; Sync)
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-1.5 text-xs font-medium text-slate-500 hover:text-[#0F2744] cursor-pointer"
          >
            Continue as guest
          </button>
        </div>
      </div>
    </div>
  );
}
