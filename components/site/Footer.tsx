import type { Lang, Settings } from '@/lib/types';
import { DICT, daysText } from '@/lib/i18n';
import { Icon } from '../icons';

export const hoursText = (h: Settings['hours'], lang: Lang) =>
  h && h.days.length && h.open && h.close
    ? `${h.days.length === 7 ? DICT[lang].x.everyDay : daysText(h.days, lang)}, ${h.open} - ${h.close}`
    : '';

/** Footer: address, hours (once Fatih sets them), contact, socials, privacy and the maker credit. */
export function Footer({ lang, s, logo }: { lang: Lang; s: Settings; logo: string }) {
  const t = DICT[lang];
  const hours = hoursText(s.hours, lang);
  const c = s.contact;
  return (
    <footer className="foot">
      <div className="foot-wave" aria-hidden="true" />
      <div className="wrap foot-grid">
        <div className="foot-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} alt="" width={40} height={61} />
          <div>
            <b>Karas Restaurant</b>
            <span>{t.x.address}</span>
          </div>
        </div>
        {hours && (
          <div>
            <h3>{t.x.hours}</h3>
            <p>{hours}</p>
          </div>
        )}
        <div>
          <h3>{t.nav.location}</h3>
          <p><a href={`https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`} target="_blank" rel="noopener noreferrer"><Icon.pin /> {t.location.directions}</a></p>
          <p><a href={`tel:${c.phone.replace(/\s/g, '')}`}><Icon.phone /> {c.phone}</a></p>
        </div>
        <div className="foot-soc">
          <a href={c.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram"><Icon.ig /></a>
          <a href={c.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook"><Icon.fb /></a>
          <a href={c.tiktok} target="_blank" rel="noopener noreferrer" aria-label="TikTok"><Icon.tt /></a>
          <a href={`https://wa.me/${s.booking.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><Icon.wa /></a>
        </div>
      </div>
      <div className="wrap foot-base">
        <span>&copy; {new Date().getFullYear()} Karas Restaurant, Limenas Thassos. {t.footer.rights}</span>
        <a href={`/${lang}/privacy`}>{t.x.privacy}</a>
        <a href="https://ivan-portfolio-lake.vercel.app" target="_blank" rel="noopener noreferrer">{t.footer.made}</a>
      </div>
    </footer>
  );
}
