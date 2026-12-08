// Copies the photos, video and printed-menu pages that still live on Framer's CDN
// into Supabase Storage (bucket "media"), then points the database at the new copies.
// Run once, on your own computer, AFTER schema.sql and seed.sql:
//   npm run import-media        (reads .env.local)
// Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Never put the service key on Vercel.
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.');
  process.exit(1);
}
const sb = createClient(url, key, { auth: { persistSession: false } });
const FRAMER = /^https:\/\/framerusercontent\.com\//;
const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', mp4: 'video/mp4' };

async function copy(src, folder) {
  const name = src.split('/').pop().split('?')[0];
  const ext = name.split('.').pop().toLowerCase();
  const path = `imported/${folder}/${name}`;
  const res = await fetch(src);
  if (!res.ok) throw new Error(`${res.status} for ${src}`);
  const body = new Uint8Array(await res.arrayBuffer());
  const { error } = await sb.storage.from('media').upload(path, body, { contentType: TYPES[ext] || 'application/octet-stream', upsert: true, cacheControl: '31536000' });
  if (error) throw error;
  return { path, publicUrl: sb.storage.from('media').getPublicUrl(path).data.publicUrl };
}

let done = 0, failed = 0;
async function step(label, fn) {
  try { await fn(); done++; process.stdout.write('.'); }
  catch (e) { failed++; console.error(`\n${label}: ${e.message || e}`); }
}

// 1. Gallery photos and videos
const { data: media, error } = await sb.from('media').select('id, kind, url').like('url', 'https://framerusercontent.com/%');
if (error) throw error;
console.log(`Gallery: ${media.length} files to copy`);
for (const m of media) {
  await step(m.url, async () => {
    const { path, publicUrl } = await copy(m.url, m.kind === 'video' ? 'videos' : 'photos');
    const { error: e } = await sb.from('media').update({ url: publicUrl, storage_path: path }).eq('id', m.id);
    if (e) throw e;
  });
}

// 2. Printed menu pages and the live-music poster, kept in settings
const { data: rows } = await sb.from('settings').select('key, value').in('key', ['menu_pages', 'live']);
for (const row of rows || []) {
  const v = structuredClone(row.value);
  if (row.key === 'menu_pages') {
    for (const set of Object.keys(v)) {
      v[set] = await Promise.all(v[set].map(async (u) => {
        if (!FRAMER.test(u)) return u;
        let out = u;
        await step(u, async () => { out = (await copy(u, 'menu')).publicUrl; });
        return out;
      }));
    }
  }
  if (row.key === 'live' && v.poster_url && FRAMER.test(v.poster_url)) {
    await step(v.poster_url, async () => { v.poster_url = (await copy(v.poster_url, 'live')).publicUrl; });
  }
  const { error: e } = await sb.from('settings').update({ value: v }).eq('key', row.key);
  if (e) console.error(`\nsettings ${row.key}: ${e.message}`);
}

console.log(`\nCopied ${done} files${failed ? `, ${failed} failed (run again to retry them)` : ''}.`);
console.log('The site picks up the new addresses within a minute.');
