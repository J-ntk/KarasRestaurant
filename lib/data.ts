import seed from './seed/seed.json';
import { hasDb } from './server/db';
import { runQuery, type Spec } from './server/query';
import type { SiteData, Settings } from './types';

const SEED = { reviews: [], ...(seed as object) } as unknown as Omit<SiteData, 'live'>;

/** Everything the public site needs. Falls back to the built-in seed until the database is connected. */
export async function getSiteData(): Promise<SiteData> {
  if (!hasDb) return { ...SEED, live: false };
  try {
    const q = (table: Spec['table'], filters: Spec['filters'] = [], order = true) =>
      runQuery({ table, action: 'select', filters, order: order ? [{ col: 'sort', asc: true }] : [] }) as Promise<never[]>;
    const vis = [{ col: 'visible', op: 'eq' as const, value: true }];
    // Reviews are optional: if that table is missing (schema.sql not re-run yet), show none
    // instead of dropping the whole site back to the built-in data.
    const optional = <T,>(p: Promise<T[]>, name: string) =>
      p.catch((e) => { console.error(`Could not load ${name}`, e); return [] as T[]; });
    const [cats, items, areas, tables, media, reviews, settings] = await Promise.all([
      q('menu_categories', vis),
      q('menu_items', vis),
      q('areas'),
      q('dining_tables', [{ col: 'active', op: 'eq', value: true }]),
      optional(q('media', vis), 'media'),
      optional(q('reviews', vis), 'reviews'),
      runQuery({ table: 'settings', action: 'select', columns: 'key,value' }) as Promise<{ key: string; value: unknown }[]>,
    ]);
    const s = Object.fromEntries(settings.map((r) => [r.key, r.value]));
    return {
      categories: cats,
      items: items,
      areas: areas,
      tables: tables,
      media: media,
      reviews: reviews,
      settings: { ...SEED.settings, ...s } as Settings,
      live: true,
    };
  } catch (e) {
    console.error('Database unavailable, showing built-in data', e);
    return { ...SEED, live: false };
  }
}
