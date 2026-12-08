import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { LANGS, type Lang } from '@/lib/types';
import { fontVars } from '../fonts';
import '../globals.css';
import { Analytics } from '@vercel/analytics/next';

const SITE = 'https://karasrestaurant.store';
const META: Record<Lang, { title: string; description: string }> = {
  en: { title: 'Karas Restaurant · Greek tavern in Limenas, Thassos', description: 'Fresh fish, grilled octopus and Greek dishes by the sea on the New Port of Limenas, Thassos. See the menu in 4 languages and book a table online.' },
  el: { title: 'Εστιατόριο Καράς · Ταβέρνα στον Λιμένα Θάσου', description: 'Φρέσκο ψάρι, χταπόδι σχάρας και ελληνική κουζίνα δίπλα στη θάλασσα, στο Νέο Λιμάνι του Λιμένα. Μενού και online κράτηση.' },
  ro: { title: 'Restaurantul Karas · Tavernă grecească în Limenas, Thassos', description: 'Pește proaspăt, caracatiță la grătar și mâncare grecească lângă mare, în Portul Nou din Limenas. Meniu în 4 limbi și rezervări online.' },
  tr: { title: 'Karas Restaurant · Limenas, Taşoz\'da Yunan tavernası', description: 'Limenas Yeni Liman\'da deniz kenarında taze balık, ızgara ahtapot ve Yunan yemekleri. 4 dilde menü ve online rezervasyon.' },
};

// Before paint: evening look after sunset in Limenas (20:00 to 06:00 Athens time), and no intro curtain on repeat visits.
const BOOT = `try{var h=+new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Athens',hour:'2-digit',hour12:false}).format(new Date());var c=document.documentElement.classList;if(h>=20||h<6)c.add('evening');if(sessionStorage.getItem('karas-intro'))c.add('intro-seen')}catch(e){}`;

export function generateStaticParams() { return LANGS.map((lang) => ({ lang })); }
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const m = META[(LANGS as readonly string[]).includes(lang) ? (lang as Lang) : 'en'];
  return {
    metadataBase: new URL(SITE),
    title: m.title,
    description: m.description,
    alternates: { canonical: `/${lang}`, languages: Object.fromEntries(LANGS.map((l) => [l, `/${l}`])) },
    openGraph: { title: m.title, description: m.description, url: `/${lang}`, siteName: 'Karas Restaurant', type: 'website' },
  };
}

export const viewport: Viewport = { themeColor: '#f8f5ef', width: 'device-width', initialScale: 1 };

export default async function LangLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!(LANGS as readonly string[]).includes(lang)) notFound();
  return (
    <html lang={lang} className={`no-js ${fontVars}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
