import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/server/auth';
import { db, hasDb } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

/** Booking numbers for the statistics screen. Counts confirmed bookings unless noted. */
export async function GET(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!hasDb) return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  const u = new URL(req.url);
  const from = /^\d{4}-\d{2}-\d{2}$/.test(u.searchParams.get('from') || '') ? u.searchParams.get('from')! : '2000-01-01';
  const to = /^\d{4}-\d{2}-\d{2}$/.test(u.searchParams.get('to') || '') ? u.searchParams.get('to')! : '2100-01-01';
  try {
    const sql = db();
    const ok = sql`status = 'accepted' and date between ${from}::date and ${to}::date and source <> 'block'`;
    const [totals, status, months, weekdays, seatings, sources, tables, days] = await Promise.all([
      sql`select count(*)::int as bookings, coalesce(sum(guests), 0)::int as guests, coalesce(round(avg(guests), 1), 0)::float as avg_group from bookings where ${ok}`,
      sql`select status, count(*)::int as n from bookings where date between ${from}::date and ${to}::date and source <> 'block' group by status`,
      sql`select to_char(date, 'YYYY-MM') as k, count(*)::int as n, sum(guests)::int as g from bookings where ${ok} group by 1 order by 1`,
      sql`select extract(isodow from date)::int as k, count(*)::int as n, sum(guests)::int as g from bookings where ${ok} group by 1 order by 1`,
      sql`select seating as k, count(*)::int as n, sum(guests)::int as g from bookings where ${ok} group by 1 order by 1`,
      sql`select source as k, count(*)::int as n, sum(guests)::int as g from bookings where ${ok} group by 1 order by 2 desc`,
      sql`select t.label as k, count(*)::int as n from bookings b cross join unnest(b.table_ids) as x(id) join dining_tables t on t.id = x.id where ${ok} group by 1 order by 2 desc limit 8`,
      sql`select to_char(date, 'YYYY-MM-DD') as k, count(*)::int as n, sum(guests)::int as g from bookings where ${ok} group by 1 order by 3 desc, 1 limit 5`,
    ]);
    return NextResponse.json({ totals: totals[0], status, months, weekdays, seatings, sources, tables, days }, { headers: { 'cache-control': 'no-store' } });
  } catch (e) {
    console.error('stats', e);
    return NextResponse.json({ error: 'generic' }, { status: 500 });
  }
}
