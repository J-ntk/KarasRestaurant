import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { isAdmin, sameOrigin } from '@/lib/server/auth';
import { hasDb } from '@/lib/server/db';
import { fetchPlace, findPlaces, googleConf, setSecret } from '@/lib/server/google';

export const dynamic = 'force-dynamic';
const mask = (k: string) => (k ? `${k.slice(0, 4)}${'*'.repeat(8)}${k.slice(-4)}` : '');

/** Settings for the Google reviews box. The key is only ever shown masked. */
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!hasDb) return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  try {
    const c = await googleConf();
    return NextResponse.json({ key: mask(c.key), hasKey: !!c.key, placeId: c.placeId, on: c.on }, { headers: { 'cache-control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'needs_update' }, { status: 500 });
  }
}

/** actions: save {key?, placeId?, on?}, find {query}, test, remove */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  if (!(await isAdmin())) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!hasDb) return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  const b = await req.json().catch(() => ({}));
  try {
    const c = await googleConf();
    if (b.action === 'save') {
      if (typeof b.key === 'string' && b.key.trim()) {
        const k = b.key.trim();
        if (!/^[A-Za-z0-9_-]{20,100}$/.test(k)) return NextResponse.json({ error: 'That does not look like a Google API key. It usually starts with AIza.' }, { status: 400 });
        await setSecret('google_api_key', k);
      }
      if (typeof b.placeId === 'string' && b.placeId.trim()) {
        if (!/^[A-Za-z0-9_-]{10,300}$/.test(b.placeId.trim())) return NextResponse.json({ error: 'That place id is not valid.' }, { status: 400 });
        await setSecret('google_place_id', b.placeId.trim());
      }
      if (typeof b.on === 'boolean') await setSecret('google_on', b.on ? 'on' : 'off');
    } else if (b.action === 'remove') {
      await setSecret('google_api_key', null);
      await setSecret('google_place_id', null);
    } else if (b.action === 'find') {
      const key = (typeof b.key === 'string' && b.key.trim()) || c.key;
      if (!key) return NextResponse.json({ error: 'Paste the API key first.' }, { status: 400 });
      return NextResponse.json({ places: await findPlaces(key, String(b.query || 'Karas restaurant Limenas Thassos')) });
    } else if (b.action === 'test') {
      if (!c.key || !c.placeId) return NextResponse.json({ error: 'Save the key and pick the restaurant first.' }, { status: 400 });
      const p = await fetchPlace(c, true);
      revalidateTag('google', 'max');
      revalidatePath('/', 'layout');
      return NextResponse.json({ ok: true, rating: p.rating, count: p.count, five: p.reviews.length, names: p.reviews.map((r) => r.name) });
    } else {
      return NextResponse.json({ error: 'bad_request' }, { status: 400 });
    }
    revalidateTag('google', 'max');
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'generic';
    console.error('google admin', msg);
    return NextResponse.json({ error: msg.slice(0, 300) }, { status: 502 });
  }
}
