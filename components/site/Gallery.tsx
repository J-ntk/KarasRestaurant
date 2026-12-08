'use client';
import { Decor } from './Decor';
import { Icon } from '../icons';
import { useEffect, useRef, useState } from 'react';
import type { Lang, Media } from '@/lib/types';
import { DICT } from '@/lib/i18n';
import { thumb } from '@/lib/media';

/** Instagram reel or post link -> its official embed page. */
export function igEmbed(url: string) {
  const m = url.match(/instagram\.com\/(?:[\w.]+\/)?(reel|reels|p|tv)\/([\w-]+)/);
  return m ? `https://www.instagram.com/${m[1] === 'reels' ? 'reel' : m[1]}/${m[2]}/embed` : null;
}

/** A muted video that only plays while it is on screen. */
function GridVideo({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { threshold: 0.25 });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return <video ref={ref} src={src} muted loop playsInline preload="none" />;
}

export function Gallery({ lang, media }: { lang: Lang; media: Media[] }) {
  const t = DICT[lang].gallery;
  const [shown, setShown] = useState(12);
  const [open, setOpen] = useState<number | null>(null);
  const items = media;
  const list = items.slice(0, shown);
  useEffect(() => {
    if (open === null) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
      if (e.key === 'ArrowRight') setOpen((o) => (o === null ? o : (o + 1) % items.length));
      if (e.key === 'ArrowLeft') setOpen((o) => (o === null ? o : (o - 1 + items.length) % items.length));
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open, items.length]);
  const shape = (i: number) => (i % 9 === 0 ? 'big' : i % 9 === 5 ? 'tall' : '');
  const cur = open !== null ? items[open] : null;
  return (
    <section data-anim className="sec" id="gallery"><Decor kind="pot" side="right" />
      <div className="wrap">
        <div className="sec-head"><h2 data-split>{t.title}</h2><p data-reveal>{t.sub}</p></div>
        <div className="gal">
          {list.map((m, i) => (
            <button key={m.id} className={m.kind === 'instagram' ? 'tall' : shape(i)} onClick={() => setOpen(i)} aria-label={m.kind === 'photo' ? `Photo ${i + 1}` : m.kind === 'video' ? t.video : t.reel}>
              {m.kind === 'photo' && (
                <img src={thumb(m.url, 1024)} srcSet={/framerusercontent/.test(m.url) ? `${thumb(m.url, 512)} 512w, ${thumb(m.url, 1024)} 1024w` : undefined}
                  sizes="(max-width: 760px) 50vw, 25vw" alt="" loading="lazy" decoding="async" />
              )}
              {m.kind === 'video' && <GridVideo src={m.url} />}
              {m.kind === 'instagram' && <span className="reel-tile" aria-hidden="true"><Icon.reel /></span>}
              {m.kind !== 'photo' && <span className="chip tag">{m.kind === 'video' ? <><Icon.play /> {t.video}</> : <><Icon.reel /> {t.reel}</>}</span>}
            </button>
          ))}
        </div>
        {shown < items.length && <div className="gal-more"><button className="btn btn-ghost" onClick={() => setShown((s) => s + 12)}>{t.more}</button></div>}
      </div>
      {cur && (
        <div className="lightbox" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
          <button aria-label="Previous" onClick={(e) => { e.stopPropagation(); setOpen((o) => (o! - 1 + items.length) % items.length); }}><Icon.chevL /></button>
          <figure onClick={(e) => e.stopPropagation()}>
            {cur.kind === 'photo' && <img src={thumb(cur.url, 2048)} alt="" decoding="async" />}
            {cur.kind === 'video' && <video src={cur.url} controls autoPlay playsInline />}
            {cur.kind === 'instagram' && (igEmbed(cur.url) ? <iframe src={igEmbed(cur.url)!} title={t.reel} allow="encrypted-media" /> : <a className="btn btn-sea" href={cur.url} target="_blank" rel="noopener noreferrer">{t.reel}</a>)}
          </figure>
          <button aria-label="Next" onClick={(e) => { e.stopPropagation(); setOpen((o) => (o! + 1) % items.length); }}><Icon.chevR /></button>
          <button className="lx" aria-label="Close" onClick={() => setOpen(null)}><Icon.x /></button>
        </div>
      )}
    </section>
  );
}
