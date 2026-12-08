import seed from './seed/seed.json';
import { getServerClient } from './supabase';
import type { SiteData, Settings } from './types';

const SEED = seed as unknown as Omit<SiteData, 'live'>;

/** Everything the public site needs. Falls back to the built-in seed until Supabase is connected. */
export async function getSiteData(): Promise<SiteData> {
  const sb = getServerClient();
  if (!sb) return { ...SEED, live: false };
  try {
    const [cats, items, areas, tables, media, settings] = await Promise.all([
      sb.from('menu_categories').select('*').eq('visible', true).order('sort'),
      sb.from('menu_items').select('*').eq('visible', true).order('sort'),
      sb.from('areas').select('*').order('sort'),
      sb.from('dining_tables').select('*').eq('active', true).order('sort'),
      sb.from('media').select('*').eq('visible', true).order('sort'),
      sb.from('settings').select('key,value'),
    ]);
    const err = [cats, items, areas, tables, media, settings].find((r) => r.error);
    if (err?.error) throw err.error;
    const s = Object.fromEntries((settings.data || []).map((r: { key: string; value: unknown }) => [r.key, r.value]));
    return {
      categories: cats.data || [],
      items: items.data || [],
      areas: areas.data || [],
      tables: tables.data || [],
      media: media.data || [],
      settings: { ...SEED.settings, ...s } as Settings,
      live: true,
    };
  } catch (e) {
    console.error('Supabase unavailable, showing built-in data', e);
    return { ...SEED, live: false };
  }
}
