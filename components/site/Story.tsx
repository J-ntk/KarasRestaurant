import type { Lang } from '@/lib/types';
import { DICT } from '@/lib/i18n';
import { thumb } from '@/lib/media';

export function Story({ lang, photo }: { lang: Lang; photo: string }) {
  const t = DICT[lang].story;
  return (
    <section className="sec" id="about">
      <div className="wrap story">
        <div>
          <h2 style={{ fontSize: 'clamp(36px,5vw,56px)' }} data-reveal>{t.title}</h2>
          <p data-reveal>{t.p1}</p>
          <p data-reveal>{t.p2}</p>
          <div className="sig" data-reveal>
            {t.sig.map(([a, b]) => <div key={a}><b>{a}</b><span>{b}</span></div>)}
          </div>
        </div>
        <div className="story-img" data-reveal="0.1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={thumb(photo, 1024)} alt="" loading="lazy" decoding="async" />
        </div>
      </div>
    </section>
  );
}
