'use client';
import { Decor } from './Decor';
import { Icon, Stars } from '../icons';
import { useEffect, useRef, useState } from 'react';
import type { Lang, Review, Settings } from '@/lib/types';
import { DICT, fill } from '@/lib/i18n';
import { useInView } from './useInView';

const FLAG: Record<string, string> = { en: 'EN', el: 'ΕΛ', ro: 'RO', tr: 'TR', de: 'DE', it: 'IT', fr: 'FR', bg: 'BG', pl: 'PL', sr: 'SR' };

/** Guest reviews as postcards pegged on a wooden line. Fatih adds them in the admin page. */
export function Reviews({ lang, rating, reviews }: { lang: Lang; rating: Settings['reviews']; reviews: Review[] }) {
  const t = DICT[lang].reviews;
  const track = useRef<HTMLDivElement>(null);
  const [box, inView] = useInView<HTMLElement>();
  const full = Math.round(rating.rating);
  const [seen, setSeen] = useState(false);
  useEffect(() => { if (inView) setSeen(true); }, [inView]);

  const go = (dir: -1 | 1) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>('.pc');
    el.scrollBy({ left: dir * ((card?.offsetWidth || 300) + 24), behavior: 'smooth' });
  };

  // Count the rating up when the stamp comes into view.
  const num = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!inView || !num.current || document.documentElement.classList.contains('reduced')) return;
    const el = num.current;
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / 1100);
      el.textContent = (rating.rating * (1 - Math.pow(1 - p, 3))).toFixed(1);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, rating.rating]);

  return (
    <section className={`sec tint rev ${seen ? 'seen' : ''} ${inView ? 'on' : ''}`} id="reviews" ref={box} data-anim><Decor kind="vine" side="left" />
      <div className="wrap">
        <div className="rev-head">
          <div className="sec-head" style={{ marginBottom: 0 }}>
            <h2 data-split>{t.title}</h2>
            <p data-reveal>{t.sub}</p>
          </div>
          <a className="stamp" href={rating.google_url} target="_blank" rel="noopener noreferrer" aria-label={`${rating.rating} / 5, ${fill(t.basedOn, { n: rating.count.toLocaleString('en') })}. ${t.all}`}>
            <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" /><circle cx="60" cy="60" r="47" /></svg>
            <span className="stamp-in">
              <b ref={num}>{rating.rating.toFixed(1)}</b>
              <Stars n={full} size={13} />
              <small>{rating.count.toLocaleString('en')} Google</small>
            </span>
          </a>
        </div>
      </div>

      <div className="line-wrap">
        <svg className="rope" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 8 Q500 40 1000 8" /></svg>
        <div className="pc-track" ref={track} tabIndex={0} aria-label={t.title}
          onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } }}>
          {reviews.length > 0 ? reviews.map((r, i) => (
            <article className="pc" key={r.id} style={{ ['--tilt' as string]: `${[-2.2, 1.6, -1, 2, -1.6][i % 5]}deg`, ['--d' as string]: `${(i % 6) * 0.08}s` }}>
              <span className="peg" aria-hidden="true" />
              <div className="pc-top">
                <Stars n={r.stars} label={`${r.stars} / 5`} />
                <span className="post" aria-hidden="true">KARAS<br />THASSOS</span>
              </div>
              <p lang={r.lang}>{r.text}</p>
              <div className="pc-who">
                {r.google ? (
                  <a className="g-author" href={r.google.author_url || r.google.url || rating.google_url} target="_blank" rel="noopener noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {r.google.photo && <img src={r.google.photo} alt="" width={28} height={28} referrerPolicy="no-referrer" loading="lazy" />}
                    <b>{r.name}</b><small>Google</small>
                  </a>
                ) : <b>{r.name}</b>}
                <span>{FLAG[r.lang] && <span className="flag">{FLAG[r.lang]}</span>}{r.date}</span>
              </div>
            </article>
          )) : (
            <a className="pc pc-empty" href={rating.google_url} target="_blank" rel="noopener noreferrer" style={{ ['--tilt' as string]: '-1.5deg' }}>
              <span className="peg" aria-hidden="true" />
              <Stars n={5} />
              <p>{t.empty}</p>
              <span className="btn btn-sea">{t.all}</span>
            </a>
          )}
        </div>
      </div>

      <div className="wrap rev-foot">
        {reviews.length > 1 && (
          <div className="rev-nav">
            <button type="button" onClick={() => go(-1)} aria-label={t.prev}><Icon.chevL /></button>
            <button type="button" onClick={() => go(1)} aria-label={t.next}><Icon.chevR /></button>
          </div>
        )}
        <a className="btn btn-ghost" href={rating.google_url} target="_blank" rel="noopener noreferrer">{t.all}</a>
      </div>
    </section>
  );
}
