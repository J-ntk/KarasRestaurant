import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { notFound } from 'next/navigation';
import { LANGS, type Lang } from '@/lib/types';
import { fontVars } from '../fonts';
import '../globals.css';

const SITE = 'https://karasrestaurant.store';
const META: Record<Lang, { title: string; description: string }> = {
  en: { title: 'Karas Restaurant · Greek tavern in Limenas, Thassos', description: 'Fresh fish, grilled octopus and Greek dishes by the sea on the New Port of Limenas, Thassos. See the menu in 4 languages and book a table online.' },
  el: { title: 'Εστιατόριο Καράς · Ταβέρνα στον Λιμένα Θάσου', description: 'Φρέσκο ψάρι, χταπόδι σχάρας και ελληνική κουζίνα δίπλα στη θάλασσα, στο Νέο Λιμάνι του Λιμένα. Μενού και online κράτηση.' },
  ro: { title: 'Restaurantul Karas · Tavernă grecească în Limenas, Thassos', description: 'Pește proaspăt, caracatiță la grătar și mâncare grecească lângă mare, în Portul Nou din Limenas. Meniu în 4 limbi și rezervări online.' },
  tr: { title: 'Karas Restaurant · Limenas, Taşoz\'da Yunan tavernası', description: 'Limenas Yeni Liman\'da deniz kenarında taze balık, ızgara ahtapot ve Yunan yemekleri. 4 dilde menü ve online rezervasyon.' },
};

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
    openGraph: { title: m.title, description: m.description, url: `/${lang}`, siteName: 'Karas Restaurant', type: 'website', images: ['https://framerusercontent.com/images/c5S6RGlrPh9VsHOIJU03weWPnA.jpeg'] },
    icons: { icon: 'https://framerusercontent.com/images/kkpInAo0SQ9xwkl3xdwQjjpzdQ.png' },
  };
}

export const viewport: Viewport = { themeColor: '#f8f5ef', width: 'device-width', initialScale: 1 };

export default async function LangLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!(LANGS as readonly string[]).includes(lang)) notFound();
  return (
    <html lang={lang} className={`no-js ${fontVars}`}>
      <body>
        {children}
        {/* Chat widget from the old site (OpenWidget). */}
        <Script id="openwidget" strategy="lazyOnload">{`
          window.__ow = window.__ow || {};
          window.__ow.organizationId = "59fc9148-3c09-4678-8402-bbac25e31d6d";
          window.__ow.integration_name = "manual_settings";
          window.__ow.product_name = "openwidget";
          window.__ow.template_id = "91b6725b-a4af-4bd8-b84b-4efbaddd2e34";
          ;(function(n,t,c){function i(n){return e._h?e._h.apply(null,n):e._q.push(n)}var e={_q:[],_h:null,_v:"2.0",on:function(){i(["on",c.call(arguments)])},once:function(){i(["once",c.call(arguments)])},off:function(){i(["off",c.call(arguments)])},get:function(){if(!e._h)throw new Error("[OpenWidget] You can't use getters before load.");return i(["get",c.call(arguments)])},call:function(){i(["call",c.call(arguments)])},init:function(){var n=t.createElement("script");n.async=!0,n.type="text/javascript",n.src="https://cdn.openwidget.com/openwidget.js",t.head.appendChild(n)}};!n.__ow.asyncInit&&e.init(),n.OpenWidget=n.OpenWidget||e}(window,document,[].slice))
        `}</Script>
      </body>
    </html>
  );
}
