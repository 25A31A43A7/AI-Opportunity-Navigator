import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();

const OTP_TOKEN_KEY = 'ainav_otp_token';

export function getOtpToken(): string | null {
  try {
    return localStorage.getItem(OTP_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setOtpToken(token: string) {
  try {
    localStorage.setItem(OTP_TOKEN_KEY, token);
  } catch {
    // Ignore storage quota errors
  }
}

export function clearOtpToken() {
  try {
    localStorage.removeItem(OTP_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

export const signInWithGoogle = () => {
  clearOtpToken();
  return signInWithPopup(auth, googleAuthProvider);
};

export const logOut = async () => {
  clearOtpToken();
  try {
    await signOut(auth);
  } catch {
    // User may have signed in with OTP only
  }
};

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const otpToken = getOtpToken();
  const headers = new Headers(init.headers);
  if (otpToken) {
    headers.set('Authorization', `Bearer ${otpToken}`);
  } else {
    await auth.authStateReady();
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User must be signed in.');
    }
    const token = await user.getIdToken();
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}

export async function optionalAuthFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const otpToken = getOtpToken();
  const headers = new Headers(init.headers);
  if (otpToken) {
    headers.set('Authorization', `Bearer ${otpToken}`);
  } else {
    await auth.authStateReady();
    const user = auth.currentUser;
    if (user) {
      try {
        const token = await user.getIdToken();
        headers.set('Authorization', `Bearer ${token}`);
      } catch {
        // Fall back to anonymous request
      }
    }
  }
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}
