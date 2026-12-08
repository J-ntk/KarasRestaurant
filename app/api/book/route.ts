import { NextResponse } from 'next/server';
import { db, hasDb } from '@/lib/server/db';
import { sameOrigin } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

const CODES = ['closed', 'date_in_past', 'date_too_far', 'bad_seating', 'bad_guests', 'name_required', 'phone_required', 'too_many_requests', 'bad_table', 'table_taken'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A guest's booking request. All the rules live in create_booking() in the database. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'generic' }, { status: 403 });
  if (!hasDb) return NextResponse.json({ error: 'generic' }, { status: 503 });
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== 'object') return NextResponse.json({ error: 'generic' }, { status: 400 });
  const str = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : '');
  const date = str(b.date, 10);
  const tableId = typeof b.table_id === 'string' && UUID.test(b.table_id) ? b.table_id : null;
  const guests = Number.isInteger(b.guests) ? b.guests : 0;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({ error: 'generic' }, { status: 400 });
  try {
    // Closed for the season, or this single day is closed: no online requests.
    const rows = await db()`select key, value from settings where key in ('season', 'closed_days')`;
    const st = Object.fromEntries(rows.map((r) => [r.key as string, r.value]));
    if ((st.season as { closed?: boolean } | undefined)?.closed || (Array.isArray(st.closed_days) && st.closed_days.includes(date))) {
      return NextResponse.json({ error: 'closed' }, { status: 400 });
    }
    const [row] = await db()`
      select create_booking(${date}::date, ${str(b.seating, 8)}::text, ${guests}::int, ${str(b.name, 80)}::text,
        ${str(b.phone, 30)}::text, ${str(b.note, 500)}::text, ${tableId}::uuid, ${str(b.lang, 2)}::text) as ref`;
    return NextResponse.json({ ref: row.ref });
  } catch (e) {
    const msg = (e as Error).message || '';
    const code = CODES.find((c) => msg === c || msg.includes(c));
    if (!code) console.error('create_booking', e);
    return NextResponse.json({ error: code || 'generic' }, { status: code ? 400 : 500 });
  }
}
