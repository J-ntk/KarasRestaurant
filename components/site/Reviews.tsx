'use client';
import { useEffect } from 'react';
import type { Lang, Settings } from '@/lib/types';
import { DICT, fill } from '@/lib/i18n';

/** Google rating plus the Shapo widget the old site already used to show real Google reviews. */
export function Reviews({ lang, reviews }: { lang: Lang; reviews: Settings['reviews'] }) {
  const t = DICT[lang].reviews;
  useEffect(() => {
    if (!reviews.shapo_id || document.getElementById('shapo-embed-js')) return;
    const s = document.createElement('script');
    s.id = 'shapo-embed-js';
    s.src = 'https://cdn.shapo.io/js/embed.js';
    s.defer = true;
    document.body.appendChild(s);
  }, [reviews.shapo_id]);
  const full = Math.round(reviews.rating);
  return (
    <section className="sec tint" id="reviews">
      <div className="wrap">
        <div className="sec-head"><h2 data-reveal>{t.title}</h2><p data-reveal>{t.sub}</p></div>
        <div className="rating" data-reveal>
          <span className="big">{reviews.rating.toFixed(1)}</span>
          <div>
            <div className="stars" aria-label={`${reviews.rating} / 5`}>{'★'.repeat(full)}{'☆'.repeat(5 - full)}</div>
            <div style={{ color: 'var(--muted)' }}>{fill(t.basedOn, { n: reviews.count.toLocaleString('en') })}</div>
          </div>
          <a className="btn btn-ghost" style={{ marginLeft: 'auto' }} href={reviews.google_url} target="_blank" rel="noopener noreferrer">{t.all}</a>
        </div>
        {reviews.shapo_id && <div className="shapo" id={`shapo-widget-${reviews.shapo_id}`} />}
      </div>
    </section>
  );
}
