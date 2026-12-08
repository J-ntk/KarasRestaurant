// Copies the photos, video and printed-menu pages that still live on Framer's CDN into
// Vercel Blob, then points the database at the new copies. Run once, on your own computer,
// after db/schema.sql and db/seed.sql:
//   npm run import-media        (reads DATABASE_URL and BLOB_READ_WRITE_TOKEN from .env.local)
// Safe to run again: it only copies what still points at Framer.
import postgres from 'postgres';
import { put } from '@vercel/blob';

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!url || !process.env.BLOB_READ_WRITE_TOKEN) {
  console.error('Put DATABASE_URL and BLOB_READ_WRITE_TOKEN in .env.local first (Vercel > Storage > your database / blob store > .env.local tab).');
  process.exit(1);
}
const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
const sql = postgres(url, { prepare: false, max: 2, ssl: local ? false : 'require', onnotice: () => {} });
const FRAMER = /^https:\/\/framerusercontent\.com\//;
const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', mp4: 'video/mp4' };

async function copy(src, folder) {
  const name = src.split('/').pop().split('?')[0];
  const ext = name.split('.').pop().toLowerCase();
  const res = await fetch(src);
  if (!res.ok) throw new Error(`${res.status} for ${src}`);
  const body = Buffer.from(await res.arrayBuffer());
  const blob = await put(`imported/${folder}/${name}`, body, {
    access: 'public',
    contentType: TYPES[ext] || 'application/octet-stream',
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 365 * 24 * 3600,
  });
  return blob.url;
}

let done = 0, failed = 0;
async function step(label, fn) {
  try { await fn(); done++; process.stdout.write('.'); }
  catch (e) { failed++; console.error(`\n${label}: ${e.message || e}`); }
}

// 1. Gallery photos and videos
const media = await sql`select id, kind, url from media where url like 'https://framerusercontent.com/%'`;
console.log(`Gallery: ${media.length} files to copy`);
for (const m of media) {
  await step(m.url, async () => {
    const u = await copy(m.url, m.kind === 'video' ? 'videos' : 'photos');
    await sql`update media set url = ${u}, storage_path = ${u} where id = ${m.id}`;
  });
}

// 2. Printed menu pages and the live-music poster, kept in settings
for (const row of await sql`select key, value from settings where key in ('menu_pages', 'live')`) {
  const v = structuredClone(row.value);
  if (row.key === 'menu_pages') {
    for (const set of Object.keys(v)) {
      const out = [];
      for (const u of v[set]) {
        let next = u;
        if (FRAMER.test(u)) await step(u, async () => { next = await copy(u, 'menu'); });
        out.push(next);
      }
      v[set] = out;
    }
  }
  if (row.key === 'live' && v.poster_url && FRAMER.test(v.poster_url)) {
    await step(v.poster_url, async () => { v.poster_url = await copy(v.poster_url, 'live'); });
  }
  await sql`update settings set value = ${v}::jsonb, updated_at = now() where key = ${row.key}`;
}

console.log(`\nCopied ${done} files${failed ? `, ${failed} failed (run again to retry them)` : ''}.`);
console.log('The site shows the new copies within a minute.');
await sql.end();
