import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifyOtpSessionToken } from '../lib/otpAuth.ts';
import { ADMIN_EMAIL_ALLOWLIST, getOrCreateUser } from '../db/queries.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  authProvider?: 'firebase' | 'otp';
  dbUser?: {
    id: number;
    uid: string;
    email: string;
    displayName: string | null;
    role: string;
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Please sign in first.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty sign-in token.' });
    return;
  }

  // Handle OTP-based citizen session tokens (never grants admin elevation)
  if (token.startsWith('otp.')) {
    const payload = verifyOtpSessionToken(token);
    if (!payload) {
      res.status(401).json({ error: 'Unauthorized: Invalid or expired OTP session.' });
      return;
    }
    try {
      req.authProvider = 'otp';
      req.dbUser = await getOrCreateUser(payload.uid, payload.email, payload.displayName, false);
      next();
      return;
    } catch (error) {
      console.error('Error loading OTP user:', error);
      res.status(500).json({ error: 'Could not load user session.' });
      return;
    }
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.authProvider = 'firebase';
    req.dbUser = await getOrCreateUser(
      decoded.uid,
      decoded.email ?? '',
      typeof decoded.name === 'string' ? decoded.name : undefined,
      true
    );
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session.' });
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    next();
    return;
  }
  if (token.startsWith('otp.')) {
    const payload = verifyOtpSessionToken(token);
    if (payload) {
      try {
        req.authProvider = 'otp';
        req.dbUser = await getOrCreateUser(payload.uid, payload.email, payload.displayName, false);
      } catch {
        // Proceed unauthenticated for optional public endpoints
      }
    }
    next();
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.authProvider = 'firebase';
    req.dbUser = await getOrCreateUser(
      decoded.uid,
      decoded.email ?? '',
      typeof decoded.name === 'string' ? decoded.name : undefined,
      true
    );
  } catch {
    // Proceed unauthenticated for optional public endpoints
  }
  next();
};

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  if (req.authProvider !== 'firebase') {
    res.status(403).json({ error: 'Forbidden: Administrator access requires Google Sign-In.' });
    return;
  }
  const email = (req.dbUser?.email ?? req.user?.email ?? '').toLowerCase();
  const isAdmin = req.dbUser?.role === 'admin' || ADMIN_EMAIL_ALLOWLIST.has(email);
  if (!isAdmin) {
    res.status(403).json({ error: 'Forbidden: Administrator access required.' });
    return;
  }
  next();
};
