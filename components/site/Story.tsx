'use client';
import { useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/types';
import { DICT } from '@/lib/i18n';
import { thumb } from '@/lib/media';

/**
 * "A Limenas tradition" as a scroll story: the photo stays on screen while three short
 * chapters scroll past, and the photo changes with each chapter. Without JavaScript, or with
 * reduced motion, the chapters simply sit one under the other.
 */
export function Story({ lang, photos }: { lang: Lang; photos: string[] }) {
  const t = DICT[lang].story;
  const box = useRef<HTMLElement>(null);
  const [cur, setCur] = useState(0);
  const [prog, setProg] = useState(0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const run = r.height - window.innerHeight;
        const p = run > 0 ? Math.min(1, Math.max(0, -r.top / run)) : 0;
        setProg(p);
        setCur(Math.min(2, Math.floor(p * 3)));
      });
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', on); window.removeEventListener('resize', on); };
  }, []);

  const chapters = [
    { k: t.ch[0][0], h: t.ch[0][1], body: <p>{t.p1}</p> },
    { k: t.ch[1][0], h: t.ch[1][1], body: <p>{t.p2}</p> },
    {
      k: t.ch[2][0], h: t.ch[2][1],
      body: <div className="sig">{t.sig.map(([a, b]) => <div key={a}><b>{a}</b><span>{b}</span></div>)}</div>,
    },
  ];

  return (
    <section className="story-x" id="about" ref={box}>
      <div className="sx-stick">
        <div className="wrap sx-grid">
          <div className="sx-text">
            <h2 className="sx-title">{t.title}</h2>
            <div className="sx-chs">
              {chapters.map((c, i) => (
                <article key={i} className={`sx-ch ${i === cur ? 'cur' : i < cur ? 'past' : ''}`}>
                  <small>{c.k}</small>
                  <h3>{c.h}</h3>
                  {c.body}
                </article>
              ))}
            </div>
            <div className="sx-prog" aria-hidden="true">
              {chapters.map((_, i) => (
                <i key={i}><b style={{ transform: `scaleX(${Math.min(1, Math.max(0, prog * 3 - i))})` }} /></i>
              ))}
            </div>
          </div>
          <div className="sx-pics" aria-hidden="true">
            {photos.map((p, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p} src={thumb(p, 1024)} srcSet={`${thumb(p, 512)} 512w, ${thumb(p, 1024)} 1024w`} sizes="(max-width: 860px) 100vw, 50vw"
                alt="" loading="lazy" decoding="async" className={i === cur ? 'cur' : ''} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
