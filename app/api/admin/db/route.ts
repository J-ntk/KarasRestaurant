import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdmin, sameOrigin } from '@/lib/server/auth';
import { QueryError, runQuery, type Spec } from '@/lib/server/query';

export const dynamic = 'force-dynamic';

/** The admin page's data API: one query per request, admin cookie required. */
export async function POST(req: Request) {
  if (!sameOrigin(req) || !(await isAdmin())) return NextResponse.json({ data: null, error: { message: 'Signed out. Please sign in again.' } }, { status: 401 });
  const spec = (await req.json().catch(() => null)) as Spec | null;
  if (!spec) return NextResponse.json({ data: null, error: { message: 'Bad request' } }, { status: 400 });
  try {
    const data = await runQuery(spec);
    // Public pages show changes to the menu, gallery, tables and settings straight away.
    if (spec.action !== 'select' && spec.table !== 'bookings') revalidatePath('/', 'layout');
    return NextResponse.json({ data, error: null }, { headers: { 'cache-control': 'no-store' } });
  } catch (e) {
    const err = e as { message?: string; code?: string; detail?: string };
    if (!(e instanceof QueryError)) console.error('admin db', err);
    let message = err.message || 'Database error';
    if (err.code === '23505') message = 'One of these tables is already taken for that evening and seating.';
    else if (err.code === '23503') message = 'This is still used somewhere else, so it cannot be removed.';
    else if (err.code === '23514') message = 'A value is out of range: ' + (err.message || '');
    return NextResponse.json({ data: null, error: { message, code: err.code } }, { status: 400 });
  }
}
