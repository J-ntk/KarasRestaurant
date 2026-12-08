import 'server-only';
import { db, hasDb } from './db';
import type { Review } from '../types';

/**
 * Google reviews through the official Places API (New), on the server only.
 * The key lives in the private `secrets` table and never reaches the browser.
 * Google returns at most 5 reviews per place; we show the 5-star ones among them.
 * Google's terms do not allow keeping a copy of reviews, so nothing is stored: the
 * answer is cached for a day (one paid request per day, well inside the free allowance).
 */
export type GoogleConf = { key: string; placeId: string; on: boolean };
export type GooglePlace = { rating: number | null; count: number | null; url: string | null; reviews: Review[] };

export async function googleConf(): Promise<GoogleConf> {
  if (!hasDb) return { key: '', placeId: '', on: false };
  const rows = await db()`select key, value from secrets where key in ('google_api_key', 'google_place_id', 'google_on')`;
  const m = Object.fromEntries(rows.map((r) => [r.key as string, r.value as string]));
  return { key: m.google_api_key || '', placeId: m.google_place_id || '', on: m.google_on !== 'off' };
}

export async function setSecret(key: string, value: string | null) {
  if (value === null) await db()`delete from secrets where key = ${key}`;
  else await db()`insert into secrets (key, value) values (${key}, ${value}) on conflict (key) do update set value = excluded.value, updated_at = now()`;
}

type Raw = {
  rating?: number; userRatingCount?: number; googleMapsUri?: string;
  reviews?: { name?: string; rating?: number; publishTime?: string; relativePublishTimeDescription?: string; googleMapsUri?: string;
    text?: { text?: string; languageCode?: string }; originalText?: { text?: string; languageCode?: string };
    authorAttribution?: { displayName?: string; uri?: string; photoUri?: string } }[];
  error?: { message?: string; status?: string };
};

/** Calls Google. `fresh` skips the day cache (used by the admin "Test now" button). */
export async function fetchPlace(conf: Pick<GoogleConf, 'key' | 'placeId'>, fresh = false): Promise<GooglePlace> {
  const res = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(conf.placeId)}`, {
    headers: { 'X-Goog-Api-Key': conf.key, 'X-Goog-FieldMask': 'rating,userRatingCount,googleMapsUri,reviews' },
    ...(fresh ? { cache: 'no-store' as const } : { next: { revalidate: 86400, tags: ['google'] } }),
  });
  const j = (await res.json().catch(() => ({}))) as Raw;
  if (!res.ok) throw new Error(j.error?.message || `Google answered ${res.status}`);
  const reviews: Review[] = (j.reviews || [])
    .filter((r) => r.rating === 5 && (r.originalText?.text || r.text?.text))
    .sort((a, b) => (b.publishTime || '').localeCompare(a.publishTime || ''))
    .map((r, i) => ({
      id: `g-${r.name || i}`,
      name: r.authorAttribution?.displayName || 'Google user',
      lang: (r.originalText?.languageCode || r.text?.languageCode || 'en').slice(0, 2),
      stars: 5,
      text: (r.originalText?.text || r.text?.text || '').trim(),
      date: r.relativePublishTimeDescription || null,
      sort: i,
      visible: true,
      google: { author_url: r.authorAttribution?.uri || null, photo: r.authorAttribution?.photoUri || null, url: r.googleMapsUri || null },
    }));
  return { rating: j.rating ?? null, count: j.userRatingCount ?? null, url: j.googleMapsUri || null, reviews };
}

/** For the public site: null when Google is not set up, switched off or not answering. */
export async function googlePlace(): Promise<GooglePlace | null> {
  try {
    const conf = await googleConf();
    if (!conf.on || !conf.key || !conf.placeId) return null;
    return await fetchPlace(conf);
  } catch (e) {
    console.error('Google reviews unavailable', e);
    return null;
  }
}

/** Finds the place id from a name, for example "Karas restaurant Limenas Thassos". */
export async function findPlaces(key: string, query: string) {
  const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST', cache: 'no-store',
    headers: { 'content-type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress' },
    body: JSON.stringify({ textQuery: query.slice(0, 120) }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j?.error?.message || `Google answered ${res.status}`);
  return ((j.places || []) as { id: string; displayName?: { text?: string }; formattedAddress?: string }[])
    .slice(0, 5).map((p) => ({ id: p.id, name: p.displayName?.text || '', address: p.formattedAddress || '' }));
}
