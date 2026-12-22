import { X, ShieldCheck, KeyRound, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { setOtpToken } from '../lib/firebase';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onGoogleSignIn: () => Promise<void>;
  onOtpSuccess: () => Promise<void>;
}

export function AuthModal({ open, onClose, onGoogleSignIn, onOtpSuccess }: AuthModalProps) {
  const [step, setStep] = useState<'input' | 'verify'>('input');
  const [identifier, setIdentifier] = useState('');
  const [name, setName] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [demoOtp, setDemoOtp] = useState<string | null>(null);
  const [maskedIdentifier, setMaskedIdentifier] = useState('');
  const [normalizedIdentifier, setNormalizedIdentifier] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setError(null);
      return;
    }
  }, [open]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [secondsLeft]);

  if (!open) return null;

  const handleRequestOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!identifier.trim()) {
      setError('Enter your 10-digit mobile number or email.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim(), name: name.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not send OTP.');
      }
      setDemoOtp(data.demoOtp);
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
      setError('Please enter the 6-digit OTP shown above.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: normalizedIdentifier || identifier.trim(),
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-[#F0FDFA] text-[#0F766E] inline-flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="auth-modal-title" className="font-display font-bold text-xl text-[#0F2744]">
                {step === 'input' ? 'Sign in with OTP' : 'Enter your OTP'}
              </h2>
              <p className="text-xs text-slate-500">
                {step === 'input'
                  ? 'Quick login using mobile number or email.'
                  : `Sent to ${maskedIdentifier}`}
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

        {step === 'input' ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label htmlFor="otp-identifier" className="block text-sm font-semibold text-[#0F2744] mb-1.5">
                Mobile number or Email
              </label>
              <input
                id="otp-identifier"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g., 9876543210 or name@example.com"
                autoComplete="username"
                className="w-full h-12 px-3.5 rounded-xl border border-slate-300 text-base text-[#0F2744] bg-white"
              />
            </div>

            <div>
              <label htmlFor="otp-name" className="block text-sm font-semibold text-[#0F2744] mb-1.5">
                Your Name (optional)
              </label>
              <input
                id="otp-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Ravi Kumar"
                className="w-full h-12 px-3.5 rounded-xl border border-slate-300 text-base text-[#0F2744] bg-white"
              />
            </div>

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
              {loading ? 'Generating OTP…' : 'Send OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            {/* On-screen Demo OTP display box as requested */}
            {demoOtp && (
              <div
                data-testid="on-screen-otp"
                className="rounded-2xl bg-[#F0FDFA] border-2 border-[#0F766E]/40 p-4 text-center space-y-2"
              >
                <div className="text-xs font-semibold text-[#0F766E]">
                  Your OTP (Displayed on screen for demo)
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
              </div>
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
              {loading ? 'Verifying…' : 'Verify & Sign In'}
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
                Change number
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
            Demo notice: OTP is shown on screen only for testing. Production apps send OTP by SMS/email. Never share Aadhaar, bank passwords, or real OTPs.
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
