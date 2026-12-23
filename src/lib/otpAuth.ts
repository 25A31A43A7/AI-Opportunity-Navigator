import crypto from 'crypto';

const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const RESEND_COOLDOWN_MS = 10 * 1000; // 10 seconds
const MAX_ATTEMPTS = 5;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// Use server env secret if configured, otherwise generate a strong ephemeral secret per process
const SESSION_SECRET =
  process.env.OTP_SESSION_SECRET && process.env.OTP_SESSION_SECRET.length >= 16
    ? process.env.OTP_SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

interface OtpChallenge {
  salt: string;
  hashHex: string;
  expiresAt: number;
  createdAt: number;
  attempts: number;
  displayName?: string;
  emailOverride?: string;
  mode?: 'login' | 'register';
}

const challenges = new Map<string, OtpChallenge>();

function pruneExpired() {
  const now = Date.now();
  for (const [key, ch] of challenges.entries()) {
    if (ch.expiresAt <= now) {
      challenges.delete(key);
    }
  }
}

function hashOtp(otp: string, salt: string): string {
  return crypto.createHash('sha256').update(`${salt}:${otp}`).digest('hex');
}

export function normalizeIdentifier(raw: string): {
  valid: boolean;
  kind: 'phone' | 'email';
  normalized: string;
  masked: string;
  uid: string;
  email: string;
} | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Check email
  if (trimmed.includes('@')) {
    const email = trimmed.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
      return null;
    }
    const [local, domain] = email.split('@');
    const maskedLocal = local.length <= 2 ? `${local[0] ?? '*'}*` : `${local.slice(0, 2)}***`;
    return {
      valid: true,
      kind: 'email',
      normalized: email,
      masked: `${maskedLocal}@${domain}`,
      uid: `otp:email:${email}`,
      email,
    };
  }

  // Check Indian mobile number (10 digits, optional +91 prefix)
  const digits = trimmed.replace(/\D/g, '');
  const phone10 = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  if (!/^[6-9]\d{9}$/.test(phone10)) {
    return null;
  }
  return {
    valid: true,
    kind: 'phone',
    normalized: `+91${phone10}`,
    masked: `+91 ••••• ${phone10.slice(-4)}`,
    uid: `otp:phone:+91${phone10}`,
    email: `citizen-${phone10}@otp.local`,
  };
}

export function createOtpChallenge(
  rawIdentifier: string,
  displayName?: string,
  options?: { email?: string; mode?: 'login' | 'register'; requirePhone?: boolean }
): {
  ok: true;
  demoOtp: string;
  maskedIdentifier: string;
  identifier: string;
  kind: 'phone' | 'email';
  expiresInSeconds: number;
} | {
  ok: false;
  status: number;
  error: string;
} {
  pruneExpired();
  const parsed = normalizeIdentifier(rawIdentifier);
  if (!parsed) {
    return {
      ok: false,
      status: 400,
      error: options?.requirePhone
        ? 'Enter a valid 10-digit Indian mobile number.'
        : 'Enter a valid 10-digit Indian mobile number or email address.',
    };
  }
  if (options?.requirePhone && parsed.kind !== 'phone') {
    return {
      ok: false,
      status: 400,
      error: 'Enter a valid 10-digit Indian mobile number.',
    };
  }

  let emailOverride: string | undefined;
  if (options?.email && options.email.trim()) {
    const cleanEmail = options.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 120) {
      return {
        ok: false,
        status: 400,
        error: 'Enter a valid email address or leave it blank.',
      };
    }
    emailOverride = cleanEmail;
  }

  const existing = challenges.get(parsed.normalized);
  const now = Date.now();
  if (existing && now - existing.createdAt < RESEND_COOLDOWN_MS) {
    const waitSec = Math.ceil((RESEND_COOLDOWN_MS - (now - existing.createdAt)) / 1000);
    return {
      ok: false,
      status: 429,
      error: `Please wait ${waitSec}s before requesting another OTP.`,
    };
  }

  const otp = crypto.randomInt(100000, 1000000).toString();
  const salt = crypto.randomBytes(16).toString('hex');
  challenges.set(parsed.normalized, {
    salt,
    hashHex: hashOtp(otp, salt),
    expiresAt: now + OTP_TTL_MS,
    createdAt: now,
    attempts: 0,
    displayName: displayName?.trim().slice(0, 80) || undefined,
    emailOverride,
    mode: options?.mode ?? 'login',
  });

  return {
    ok: true,
    demoOtp: otp,
    maskedIdentifier: parsed.masked,
    identifier: parsed.normalized,
    kind: parsed.kind,
    expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
  };
}

export function verifyOtpChallenge(rawIdentifier: string, rawOtp: string): {
  ok: true;
  uid: string;
  email: string;
  displayName?: string;
} | {
  ok: false;
  status: number;
  error: string;
} {
  pruneExpired();
  const parsed = normalizeIdentifier(rawIdentifier);
  if (!parsed) {
    return { ok: false, status: 400, error: 'Invalid mobile number or email address.' };
  }

  const otp = rawOtp.trim().replace(/\D/g, '');
  if (!/^\d{6}$/.test(otp)) {
    return { ok: false, status: 400, error: 'Please enter the 6-digit OTP.' };
  }

  const challenge = challenges.get(parsed.normalized);
  if (!challenge || challenge.expiresAt <= Date.now()) {
    challenges.delete(parsed.normalized);
    return { ok: false, status: 401, error: 'OTP expired or not requested. Please request a new OTP.' };
  }

  if (challenge.attempts >= MAX_ATTEMPTS) {
    challenges.delete(parsed.normalized);
    return { ok: false, status: 429, error: 'Too many wrong tries. Please request a new OTP.' };
  }

  challenge.attempts += 1;
  const expectedBuf = Buffer.from(challenge.hashHex, 'hex');
  const providedBuf = Buffer.from(hashOtp(otp, challenge.salt), 'hex');
  const match =
    expectedBuf.length === providedBuf.length && crypto.timingSafeEqual(expectedBuf, providedBuf);

  if (!match) {
    const left = Math.max(0, MAX_ATTEMPTS - challenge.attempts);
    return {
      ok: false,
      status: 401,
      error: left > 0 ? `Incorrect OTP. ${left} attempt(s) left.` : 'Incorrect OTP. Request a new code.',
    };
  }

  const displayName =
    challenge.displayName || (parsed.kind === 'phone' ? `Citizen ${parsed.normalized.slice(-4)}` : undefined);
  const finalEmail = challenge.emailOverride || parsed.email;
  challenges.delete(parsed.normalized);

  return {
    ok: true,
    uid: parsed.uid,
    email: finalEmail,
    displayName,
  };
}

export interface OtpTokenPayload {
  uid: string;
  email: string;
  displayName?: string;
  exp: number;
}

export function signOtpSessionToken(user: { uid: string; email: string; displayName?: string }): string {
  const payload: OtpTokenPayload = {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `otp.${encoded}.${sig}`;
}

export function verifyOtpSessionToken(token: string): OtpTokenPayload | null {
  if (!token.startsWith('otp.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  const providedBuf = Buffer.from(providedSig, 'utf8');
  if (expectedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(expectedBuf, providedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as OtpTokenPayload;
    if (!parsed || typeof parsed.uid !== 'string' || typeof parsed.email !== 'string' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (parsed.exp <= Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}
