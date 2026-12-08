import type { Lang, Settings } from '@/lib/types';
import { DICT } from '@/lib/i18n';
import { Icon } from '../icons';

export function Location({ lang, contact, whatsapp }: { lang: Lang; contact: Settings['contact']; whatsapp: string }) {
  const t = DICT[lang];
  const q = `${contact.lat},${contact.lng}`;
  return (
    <section className="sec" id="location">
      <div className="wrap loc">
        <div className="map" data-reveal>
          <iframe title="Map" loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={`https://maps.google.com/maps?q=${q}&z=16&hl=${lang}&output=embed`} />
        </div>
        <div className="loc-card" id="socials" data-reveal="0.1">
          <h2 style={{ fontSize: 'clamp(36px,5vw,56px)' }}>{t.location.title}</h2>
          <p style={{ color: 'var(--muted)', margin: 0 }}>{t.location.sub}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <a className="btn btn-sea" href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} target="_blank" rel="noopener noreferrer"><Icon.pin /> {t.location.directions}</a>
            <a className="btn btn-wa" href={`https://wa.me/${whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer"><Icon.wa /> {t.location.whatsapp}</a>
          </div>
          <p style={{ margin: '6px 0 0' }}><a href={`tel:${contact.phone.replace(/\s/g, '')}`}>{contact.phone}</a></p>
          <h3 style={{ fontSize: 26, marginTop: 18 }}>{t.socials.title}</h3>
          <div className="soc">
            <a href={contact.instagram} target="_blank" rel="noopener noreferrer"><Icon.ig /> Instagram</a>
            <a href={contact.facebook} target="_blank" rel="noopener noreferrer"><Icon.fb /> Facebook</a>
            <a href={contact.tiktok} target="_blank" rel="noopener noreferrer"><Icon.tt /> TikTok</a>
          </div>
        </div>
      </div>
    </section>
  );
}
