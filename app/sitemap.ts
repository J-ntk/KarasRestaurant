import type { MetadataRoute } from 'next';
import { LANGS } from '@/lib/types';

const SITE = 'https://karasrestaurant.store';

export default function sitemap(): MetadataRoute.Sitemap {
  const alt = Object.fromEntries(LANGS.map((l) => [l, `${SITE}/${l}`]));
  return [
    ...LANGS.map((l) => ({ url: `${SITE}/${l}`, changeFrequency: 'weekly' as const, priority: l === 'en' ? 1 : 0.9, alternates: { languages: alt } })),
    ...LANGS.map((l) => ({ url: `${SITE}/${l}/privacy`, changeFrequency: 'yearly' as const, priority: 0.2 })),
  ];
}
