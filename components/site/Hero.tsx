import { Icon, Stars } from '../icons';
import type { Lang, SiteData } from '@/lib/types';
import { DICT, LOCALE, daysText, fill } from '@/lib/i18n';
import { tr } from '@/lib/types';
import { Bloom } from './Bloom';
import { thumb } from '@/lib/media';

export function Hero({ lang, data, photo }: { lang: Lang; data: SiteData; photo: string }) {
  const t = DICT[lang];
  const video = data.media.find((m) => m.kind === 'video' && m.featured) || data.media.find((m) => m.kind === 'video');
  const { reviews, live } = data.settings;
  return (
    <section className="hero" id="top" data-anim>
      <div className="slats l" aria-hidden="true" />
      <div className="slats r" aria-hidden="true" />
      <div className="wrap hero-grid">
        <div>
          <p className="kicker" data-reveal="0">{t.hero.kicker}</p>
          <h1 data-reveal="0.05">{t.hero.title}</h1>
          <p className="lead" data-reveal="0.1">{t.hero.lead}</p>
          {data.settings.season?.closed && (
            <p className="season-note" data-reveal="0.12">
              <b>{t.season.title}.</b>{' '}
              {data.settings.season.reopen
                ? fill(t.season.reopen, { date: new Date(data.settings.season.reopen + 'T12:00:00').toLocaleDateString(LOCALE[lang], { day: 'numeric', month: 'long', year: 'numeric' }) })
                : t.season.spring}
            </p>
          )}
          <div className="row" data-reveal="0.15">
            {!data.settings.season?.closed && <a className="btn btn-sea" href="#book">{t.hero.book}</a>}
            <a className="btn btn-ghost" href="#menu">{t.hero.menu}</a>
          </div>
          <div className="hero-badges" data-reveal="0.2">
            <a className="chip glass" href="#reviews" style={{ textDecoration: 'none' }}>
              <Stars n={5} size={14} /> {reviews.rating.toFixed(1)} · {reviews.count.toLocaleString('en')} {t.hero.reviews}
            </a>
            {live.enabled && (
              <span className="chip glass"><Icon.note /> {tr(live.title, lang)} · {fill(t.live.every, { days: daysText(live.days, lang), time: live.time })}</span>
            )}
          </div>
        </div>
        <div className="arch-wrap" data-reveal="0.1">
          <div className="arch">
            {video ? (
              <video src={video.url} poster={thumb(photo, 2048)} autoPlay muted loop playsInline preload="metadata" aria-label="Karas terrace by the sea" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={thumb(photo, 2048)} alt="Karas terrace by the sea" />
            )}
            <span className="shimmer" aria-hidden="true" />
          </div>
          <Bloom />
          <Bloom className="bloom b2" />
          <div className="arch-badge glass">
            <b>New Port, Limenas</b>
            <small>Thassos · Aegean Sea</small>
          </div>
        </div>
      </div>
    </section>
  );
}
