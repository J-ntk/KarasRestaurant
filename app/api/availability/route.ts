import { NextResponse } from 'next/server';
import { db, hasDb } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

/** Ids of the tables already held for one evening and seating. No guest details. */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const date = u.searchParams.get('date') || '';
  const seating = u.searchParams.get('seating') || '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{1,2}:\d{2}$/.test(seating)) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  if (!hasDb) return NextResponse.json({ taken: [] });
  try {
    const rows = await db()`select t::text as id from public_availability(${date}::date, ${seating}::text) as t`;
    return NextResponse.json({ taken: rows.map((r) => r.id) }, { headers: { 'cache-control': 'no-store' } });
  } catch (e) {
    console.error('availability', e);
    return NextResponse.json({ error: 'generic' }, { status: 500 });
  }
}
