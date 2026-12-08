import { NextResponse } from 'next/server';
import { adminConfigured, checkPassword, COOKIE, cookieOptions, isAdmin, newSessionValue, sameOrigin } from '@/lib/server/auth';
import { db, hasDb } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

/** Is this browser signed in, and is the site set up? */
export async function GET() {
  return NextResponse.json({ ok: await isAdmin(), configured: adminConfigured() && hasDb }, { headers: { 'cache-control': 'no-store' } });
}

/** Sign in with the admin password. At most 8 wrong tries per 15 minutes from one address. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  if (!adminConfigured() || !hasDb) return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const sql = db();
  const [{ n }] = await sql`select count(*)::int as n from login_failures where ip = ${ip} and at > now() - interval '15 minutes'`;
  if (n >= 8) return NextResponse.json({ error: 'too_many' }, { status: 429 });

  const body = await req.json().catch(() => ({}));
  const password = typeof body.password === 'string' ? body.password.slice(0, 200) : '';
  if (!checkPassword(password)) {
    await sql`insert into login_failures (ip) values (${ip})`;
    await sql`delete from login_failures where at < now() - interval '1 day'`;
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ error: 'wrong' }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, newSessionValue(), cookieOptions);
  return res;
}

/** Sign out. */
export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, '', { ...cookieOptions, maxAge: 0 });
  return res;
}
