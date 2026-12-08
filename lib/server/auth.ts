import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

/**
 * One admin login: the password in ADMIN_PASSWORD. A signed, HttpOnly cookie keeps
 * Fatih signed in on his phone for 60 days. Changing ADMIN_PASSWORD (or SESSION_SECRET)
 * signs every device out.
 */
export const COOKIE = 'karas_admin';
const MAX_AGE = 60 * 24 * 3600;

const password = () => process.env.ADMIN_PASSWORD || '';
const secret = () => (process.env.SESSION_SECRET || '') + '|' + password();
export const adminConfigured = () => password().length >= 8;

const sign = (payload: string) => createHmac('sha256', secret()).update(payload).digest('base64url');

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function checkPassword(input: string): boolean {
  if (!adminConfigured()) return false;
  // Compare HMACs so the comparison takes the same time whatever the length.
  return safeEqual(sign('pw:' + input), sign('pw:' + password()));
}

export function newSessionValue(): string {
  const exp = String(Date.now() + MAX_AGE * 1000);
  return `${exp}.${sign('s:' + exp)}`;
}

export function validSession(value: string | undefined): boolean {
  if (!value || !adminConfigured()) return false;
  const [exp, mac] = value.split('.');
  if (!exp || !mac || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  return safeEqual(mac, sign('s:' + exp));
}

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
  maxAge: MAX_AGE,
};

export async function isAdmin(): Promise<boolean> {
  return validSession((await cookies()).get(COOKIE)?.value);
}

/** Blocks cross-site form posts: the request must come from this same site. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return req.headers.get('sec-fetch-site') !== 'cross-site';
  try {
    return new URL(origin).host === (req.headers.get('x-forwarded-host') || req.headers.get('host'));
  } catch {
    return false;
  }
}
