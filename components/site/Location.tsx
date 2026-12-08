import { Decor } from './Decor';
import type { Lang, Settings } from '@/lib/types';
import { DICT } from '@/lib/i18n';
import { Icon } from '../icons';
import { hoursText } from './Footer';

export function Location({ lang, contact, whatsapp, hours }: { lang: Lang; contact: Settings['contact']; whatsapp: string; hours?: Settings['hours'] }) {
  const t = DICT[lang];
  const q = `${contact.lat},${contact.lng}`;
  return (
    <section data-anim className="sec" id="location"><Decor kind="shutter" side="left" />
      <div className="wrap loc">
        <a className="map" data-reveal data-anim href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} target="_blank" rel="noopener noreferrer" aria-label={`${t.location.directions}: Karas, New Port, Limenas`}>
          <svg viewBox="0 0 600 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs>
              <pattern id="waves" width="40" height="16" patternUnits="userSpaceOnUse"><path d="M0 8 Q10 2 20 8 T40 8" fill="none" stroke="#8cc4e6" strokeWidth="1.6" /></pattern>
            </defs>
            <rect width="600" height="420" fill="#cfe7f5" />
            <rect className="waves" width="640" height="200" fill="url(#waves)" opacity=".7" />
            <path d="M0 170 C90 150 150 190 230 178 S360 140 420 160 S540 200 600 180 V420 H0z" fill="#f3ede2" />
            <path d="M0 170 C90 150 150 190 230 178 S360 140 420 160 S540 200 600 180" fill="none" stroke="#e3d6bf" strokeWidth="6" />
            <path d="M300 168 L300 92 L346 92" fill="none" stroke="#c9bba3" strokeWidth="10" strokeLinecap="round" />
            <path d="M120 176 L108 120" fill="none" stroke="#c9bba3" strokeWidth="8" strokeLinecap="round" />
            <g fill="none" stroke="#e7dcc9" strokeWidth="14" strokeLinecap="round"><path d="M0 238 C150 226 420 240 600 226" /><path d="M210 236 L190 420" /><path d="M430 232 L470 420" /></g>
            <g fill="#e9dfcd">{[[60, 270, 70, 50], [150, 300, 50, 70], [250, 270, 90, 60], [360, 280, 60, 50], [500, 270, 70, 60], [60, 350, 90, 50], [290, 360, 110, 50], [520, 350, 60, 60]].map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx="8" />)}</g>
            <g fill="#7f9c5a" opacity=".55"><circle cx="560" cy="320" r="18" /><circle cx="40" cy="400" r="22" /><circle cx="420" cy="400" r="16" /></g>
            <text x="312" y="80" className="ml">{t.location.newPort}</text>
            <text x="300" y="44" className="ml sea">Aegean</text>
            <g className="pin" transform="translate(330 196)">
              <circle className="pulse" r="16" />
              <path d="M0 0 C-14 -18 -14 -36 0 -40 C14 -36 14 -18 0 0z" fill="#e0588f" stroke="#fff" strokeWidth="3" />
              <circle cy="-27" r="5" fill="#fff" />
            </g>
            <text x="352" y="176" className="ml pinl">Karas</text>
          </svg>
          <span className="map-cta"><Icon.pin /> {t.location.directions}</span>
        </a>
        <div className="loc-card" id="socials" data-reveal="0.1">
          <h2 data-split style={{ fontSize: 'clamp(36px,5vw,56px)' }}>{t.location.title}</h2>
          <p style={{ color: 'var(--muted)', margin: 0 }}>{t.location.sub}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <a className="btn btn-sea" href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} target="_blank" rel="noopener noreferrer"><Icon.pin /> {t.location.directions}</a>
            <a className="btn btn-wa" href={`https://wa.me/${whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer"><Icon.wa /> {t.location.whatsapp}</a>
          </div>
          <p style={{ margin: '6px 0 0' }}><a href={`tel:${contact.phone.replace(/\s/g, '')}`}>{contact.phone}</a></p>
          {hoursText(hours, lang) && <p className="loc-hours"><b>{t.x.hours}:</b> {hoursText(hours, lang)}</p>}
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
