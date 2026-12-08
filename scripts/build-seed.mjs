// Builds lib/seed/seed.json (used by the site when Supabase is not configured yet)
// and supabase/seed.sql (first data for the database). Run: node scripts/build-seed.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { ING, CATS, ITEMS } from './menu-source.mjs';
import { GALLERY, HERO_VIDEO, MENU_PAGES } from './media-source.mjs';

const LANGS = ['en', 'el', 'ro', 'tr'];
// Stable ids so re-running the script gives the same rows.
const uid = (s) => { const h = createHash('sha1').update('karas:' + s).digest('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`; };
const obj = (arr) => Object.fromEntries(LANGS.map((l, i) => [l, arr[i]]));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const categories = CATS.map(([slug, en, el, ro, tr, note], i) => ({ id: uid('cat:' + slug), slug, name: { en, el, ro, tr }, note: note ? obj(note) : null, sort: i, visible: true }));
const catId = Object.fromEntries(categories.map((c) => [c.slug, c.id]));

const items = ITEMS.map(([cat, el, en, ro, tr, ings, extra = {}], i) => {
  for (const k of ings) if (!ING[k]) throw new Error('Unknown ingredient ' + k + ' in ' + en);
  const allergens = new Set(extra.allergens || []);
  ings.forEach((k) => ING[k][4] && allergens.add(ING[k][4]));
  let description = null;
  if (extra.desc) description = obj(extra.desc);
  else if (ings.length) description = Object.fromEntries(LANGS.map((l, li) => [l, cap(ings.map((k) => ING[k][li]).join(', ')) + '.']));
  return { id: uid('item:' + cat + ':' + en), category_id: catId[cat], name: { en, el, ro, tr }, description, allergens: [...allergens], price: null, ask_price: !!extra.ask, sort: i, visible: true };
});

const N = (en, el, ro, tr) => ({ en, el, ro, tr });
const areas = [
  { id: uid('area:sea'), name: N('Seafront', 'Δίπλα στη θάλασσα', 'La malul mării', 'Deniz kenarı'), sort: 0, width: 1000, height: 600 },
  { id: uid('area:reeds'), name: N('Under the reeds', 'Κάτω από τα καλάμια', 'Sub umbrele de stuf', 'Hasır şemsiyeler altında'), sort: 1, width: 1000, height: 600 },
  { id: uid('area:inside'), name: N('Inside', 'Μέσα', 'Înăuntru', 'İçeride'), sort: 2, width: 1000, height: 600 },
];
const tables = [];
const add = (area, label, seats, x, y, shape = 'rect', w, h) => {
  const size = shape === 'round' ? 70 + seats * 4 : null;
  tables.push({ id: uid('table:' + area + ':' + label), area_id: uid('area:' + area), label, seats, shape, x, y, w: w || size || (seats <= 2 ? 70 : seats <= 4 ? 90 : seats <= 6 ? 140 : 200), h: h || size || (seats <= 4 ? 80 : 90), rotation: 0, active: true, sort: tables.length });
};
// Seafront: one row along the water, a second row behind it.
[2, 4, 4, 4, 2, 4, 4, 6].forEach((s, i) => add('sea', 'S' + (i + 1), s, 40 + i * 118, 70));
[4, 4, 6, 4, 4, 8].forEach((s, i) => add('sea', 'S' + (i + 9), s, 40 + i * 150, 250));
add('sea', 'S15', 12, 300, 430, 'rect', 400, 100);
// Under the reeds: round tables under the umbrellas.
[4, 4, 6, 4, 4, 6, 4, 2].forEach((s, i) => add('reeds', 'R' + (i + 1), s, 60 + (i % 4) * 230, 80 + Math.floor(i / 4) * 230, 'round'));
add('reeds', 'R9', 10, 300, 470, 'rect', 360, 90);
// Inside
[4, 4, 4, 6, 6, 8].forEach((s, i) => add('inside', 'I' + (i + 1), s, 80 + (i % 3) * 300, 100 + Math.floor(i / 3) * 250));

const media = [
  { id: uid('media:video:0'), kind: 'video', url: HERO_VIDEO, caption: null, sort: 0, visible: true, featured: true },
  ...GALLERY.map((url, i) => ({ id: uid('media:' + url), kind: 'photo', url, caption: null, sort: i + 1, visible: true, featured: i < 8 })),
];

const settings = {
  booking: { enabled: true, seatings: ['19:00', '21:30'], whatsapp: '306948832409', max_days_ahead: 120, max_party_online: 12 },
  live: { enabled: true, popup: true, days: [2, 5], time: '20:00', place: 'New Port, Limenas',
    title: N('Live Greek music', 'Ζωντανή ελληνική μουσική', 'Muzică grecească live', 'Canlı Yunan müziği'),
    text: N('Every Tuesday and Friday from 20:00, by the sea.', 'Κάθε Τρίτη και Παρασκευή από τις 20:00, δίπλα στη θάλασσα.', 'În fiecare marți și vineri de la 20:00, lângă mare.', 'Her salı ve cuma saat 20:00\'den itibaren, deniz kenarında.'),
    poster_url: null },
  reviews: { rating: 4.6, count: 2126, shapo_id: 'e384192f9b46f8a8d4ae', google_url: 'https://www.google.com/maps/search/?api=1&query=Karas+restaurant+Limenas+Thassos' },
  contact: { phone: '+30 694 883 2409', lat: 40.77886, lng: 24.702475, facebook: 'https://www.facebook.com/p/Karas-restaurant-100089451566517/', instagram: 'https://www.instagram.com/karas._.restaurant/', tiktok: 'https://www.tiktok.com/@karas.restaurant' },
  menu_pages: MENU_PAGES,
};

mkdirSync('lib/seed', { recursive: true });
writeFileSync('lib/seed/seed.json', JSON.stringify({ categories, items, areas, tables, media, settings }, null, 1));

const q = (v) => v === null || v === undefined ? 'null' : typeof v === 'number' || typeof v === 'boolean' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
const j = (v) => v === null || v === undefined ? 'null' : q(JSON.stringify(v)) + '::jsonb';
const arr = (a) => `array[${a.map(q).join(',')}]::text[]`;
let sql = '-- Generated by scripts/build-seed.mjs. Run once, after schema.sql.\nbegin;\n';
for (const [k, v] of Object.entries(settings)) sql += `insert into settings(key, value) values (${q(k)}, ${j(v)}) on conflict (key) do nothing;\n`;
for (const a of areas) sql += `insert into areas(id, name, sort, width, height) values (${q(a.id)}, ${j(a.name)}, ${a.sort}, ${a.width}, ${a.height}) on conflict do nothing;\n`;
for (const t of tables) sql += `insert into dining_tables(id, area_id, label, seats, shape, x, y, w, h, rotation, active, sort) values (${[t.id, t.area_id, t.label, t.seats, t.shape, t.x, t.y, t.w, t.h, t.rotation, t.active, t.sort].map(q).join(', ')}) on conflict do nothing;\n`;
for (const c of categories) sql += `insert into menu_categories(id, slug, name, note, sort, visible) values (${q(c.id)}, ${q(c.slug)}, ${j(c.name)}, ${j(c.note)}, ${c.sort}, true) on conflict do nothing;\n`;
for (const i of items) sql += `insert into menu_items(id, category_id, name, description, allergens, price, ask_price, sort, visible) values (${q(i.id)}, ${q(i.category_id)}, ${j(i.name)}, ${j(i.description)}, ${arr(i.allergens)}, null, ${i.ask_price}, ${i.sort}, true) on conflict do nothing;\n`;
for (const m of media) sql += `insert into media(id, kind, url, caption, sort, visible, featured) values (${q(m.id)}, ${q(m.kind)}, ${q(m.url)}, null, ${m.sort}, true, ${m.featured}) on conflict do nothing;\n`;
sql += 'commit;\n';
mkdirSync('supabase', { recursive: true });
writeFileSync('supabase/seed.sql', sql);
console.log(`seed: ${categories.length} categories, ${items.length} items, ${areas.length} areas, ${tables.length} tables, ${media.length} media`);
