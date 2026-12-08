import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/server/auth';
import { db, hasDb } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

/** Find bookings by guest name, agency, phone or booking reference. Newest first. */
export async function GET(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!hasDb) return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  const q = (new URL(req.url).searchParams.get('q') || '').trim().slice(0, 60);
  if (q.length < 2) return NextResponse.json({ rows: [] });
  const like = `%${q.replace(/[\\%_]/g, (m) => '\\' + m)}%`;
  const digits = q.replace(/\D/g, '');
  try {
    const rows = await db()`
      select coalesce(json_agg(b order by b.date desc, b.seating), '[]'::json) as rows from (
        select * from bookings
        where name ilike ${like} or coalesce(agency, '') ilike ${like} or ref ilike ${like}
           or (${digits.length >= 4} and regexp_replace(coalesce(phone, ''), '\\D', '', 'g') like ${'%' + digits + '%'})
        order by date desc limit 50) b`;
    return NextResponse.json({ rows: rows[0].rows }, { headers: { 'cache-control': 'no-store' } });
  } catch (e) {
    console.error('search', e);
    return NextResponse.json({ error: 'generic' }, { status: 500 });
  }
}
