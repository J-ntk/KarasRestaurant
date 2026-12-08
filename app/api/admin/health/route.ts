import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdmin, sameOrigin } from '@/lib/server/auth';
import { db, hasDb } from '@/lib/server/db';
import { SCHEMA_SQL } from '@/lib/server/schemaSql';

export const dynamic = 'force-dynamic';

const NEEDED = ['settings', 'areas', 'dining_tables', 'bookings', 'booking_tables', 'menu_categories', 'menu_items', 'media', 'reviews', 'login_failures', 'secrets'];

async function missingTables() {
  const rows = await db()`select table_name from information_schema.tables where table_schema = current_schema()`;
  const have = new Set(rows.map((r) => r.table_name as string));
  const missing = NEEDED.filter((t) => !have.has(t));
  const cols = await db()`select 1 from information_schema.columns where table_schema = current_schema() and table_name = 'menu_categories' and column_name = 'photo'`;
  if (!cols.length) missing.push('menu_categories.photo');
  return missing;
}

/** Is the database complete? Admin only. */
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!hasDb) return NextResponse.json({ ok: false, missing: NEEDED, connected: false });
  try {
    const missing = await missingTables();
    return NextResponse.json({ ok: missing.length === 0, missing, connected: true }, { headers: { 'cache-control': 'no-store' } });
  } catch (e) {
    console.error('health', e);
    return NextResponse.json({ ok: false, missing: [], connected: false });
  }
}

/** Runs db/schema.sql again. Safe to repeat: it only adds what is missing and never deletes data. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  if (!(await isAdmin())) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!hasDb) return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  try {
    await db().unsafe(SCHEMA_SQL);
    revalidatePath('/', 'layout');
    const missing = await missingTables();
    return NextResponse.json({ ok: missing.length === 0, missing });
  } catch (e) {
    console.error('schema', e);
    return NextResponse.json({ error: 'generic' }, { status: 500 });
  }
}
