import { getSiteData } from '@/lib/data';
import type { Lang } from '@/lib/types';
import { DICT } from '@/lib/i18n';
import { Nav } from '@/components/site/Nav';
import { Hero } from '@/components/site/Hero';
import { Story } from '@/components/site/Story';
import { MenuSection } from '@/components/site/MenuSection';
import { Booking } from '@/components/site/Booking';
import { Gallery } from '@/components/site/Gallery';
import { Reviews } from '@/components/site/Reviews';
import { Location } from '@/components/site/Location';
import { LivePopup } from '@/components/site/LivePopup';
import { MobileBar } from '@/components/site/MobileBar';
import { Motion } from '@/components/site/Motion';

export const revalidate = 60;

const LOGO = '/logo.png';
const HERO_POSTER = 'https://framerusercontent.com/images/c5S6RGlrPh9VsHOIJU03weWPnA.jpeg';
// Scroll story: the sign, a dish, guests at the tables.
const STORY_PHOTOS = [
  'https://framerusercontent.com/images/wR94xdmt3fokGFQD2SNcSdb14.jpg',
  'https://framerusercontent.com/images/IhfheKG93fgnN1zKB4EWfZM0SYg.jpeg',
  'https://framerusercontent.com/images/JQBdCN3YGZjbqDEfyQhs04ljFQs.jpeg',
];

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const lang = (await params).lang as Lang;
  const data = await getSiteData();
  const s = data.settings;
  const t = DICT[lang];
  const ld = {
    '@context': 'https://schema.org', '@type': 'Restaurant', name: 'Karas Restaurant', servesCuisine: 'Greek', url: 'https://karasrestaurant.store',
    telephone: s.contact.phone, address: { '@type': 'PostalAddress', streetAddress: 'New Port', addressLocality: 'Limenas', addressRegion: 'Thassos', addressCountry: 'GR' },
    geo: { '@type': 'GeoCoordinates', latitude: s.contact.lat, longitude: s.contact.lng },
    aggregateRating: { '@type': 'AggregateRating', ratingValue: s.reviews.rating, reviewCount: s.reviews.count },
    acceptsReservations: true, sameAs: [s.contact.facebook, s.contact.instagram, s.contact.tiktok],
  };
  return (
    <>
      <Motion />
      <Nav lang={lang} logo={LOGO} contact={s.contact} whatsapp={s.booking.whatsapp} />
      <main>
        <Hero lang={lang} data={data} photo={HERO_POSTER} />
        <Story lang={lang} photos={STORY_PHOTOS} />
        <MenuSection lang={lang} categories={data.categories} items={data.items} pages={s.menu_pages || {}} />
        <Booking lang={lang} areas={data.areas} tables={data.tables} settings={s} live={data.live} />
        <Gallery lang={lang} media={data.media.filter((m) => !(m.kind === 'video' && m.featured))} />
        <Reviews lang={lang} rating={s.reviews} reviews={data.reviews} />
        <Location lang={lang} contact={s.contact} whatsapp={s.booking.whatsapp} />
      </main>
      <div className="meander" aria-hidden="true" />
      <footer className="foot">
        <div className="wrap">
          <span>© {new Date().getFullYear()} Karas Restaurant, Limenas Thassos. {t.footer.rights}</span>
          <a href="https://ivan-portfolio-lake.vercel.app" target="_blank" rel="noopener noreferrer">{t.footer.made}</a>
        </div>
      </footer>
      <LivePopup lang={lang} live={s.live} />
      <MobileBar lang={lang} phone={s.contact.phone} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </>
  );
}
