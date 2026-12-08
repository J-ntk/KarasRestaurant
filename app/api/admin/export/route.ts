import { isAdmin } from '@/lib/server/auth';
import { db, hasDb } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

const cell = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v);
  // Quote everything; a leading = + - @ would run as a formula in Excel, so it gets an apostrophe.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

/** All bookings in a date range as a spreadsheet file (CSV, opens in Excel and Google Sheets). */
export async function GET(req: Request) {
  if (!(await isAdmin())) return new Response('unauthorized', { status: 401 });
  if (!hasDb) return new Response('not configured', { status: 503 });
  const u = new URL(req.url);
  const from = /^\d{4}-\d{2}-\d{2}$/.test(u.searchParams.get('from') || '') ? u.searchParams.get('from')! : '2000-01-01';
  const to = /^\d{4}-\d{2}-\d{2}$/.test(u.searchParams.get('to') || '') ? u.searchParams.get('to')! : '2100-01-01';
  const rows = await db()`
    select to_char(b.date, 'YYYY-MM-DD') as date, b.seating, b.guests, b.name, b.phone, b.agency, b.source, b.status, b.ref, b.lang, b.note,
      (select string_agg(t.label, ' + ' order by t.label) from dining_tables t where t.id = any(b.table_ids)) as tables,
      to_char(b.created_at at time zone 'Europe/Athens', 'YYYY-MM-DD HH24:MI') as created
    from bookings b where b.date between ${from}::date and ${to}::date order by b.date, b.seating, b.created_at`;
  const head = ['Date', 'Time', 'Guests', 'Name', 'Phone', 'Agency', 'Type', 'Status', 'Ref', 'Language', 'Tables', 'Note', 'Created'];
  const lines = rows.map((r) => [r.date, r.seating, r.guests, r.name, r.phone, r.agency, r.source, r.status, r.ref, r.lang, r.tables, r.note, r.created].map(cell).join(','));
  const body = '﻿' + [head.map(cell).join(','), ...lines].join('\r\n');
  return new Response(body, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="karas-bookings-${from}-to-${to}.csv"`,
      'cache-control': 'no-store',
    },
  });
}
