'use client';
import { Icon } from '../icons';
import { useEffect, useState } from 'react';
import { tr, type Lang, type Settings } from '@/lib/types';
import { DICT, daysText, fill } from '@/lib/i18n';

/** The live-music pop-up. Shown once a day, a few seconds after the page opens. Edited in the admin. */
export function LivePopup({ lang, live }: { lang: Lang; live: Settings['live'] }) {
  const t = DICT[lang].live;
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!live.enabled || !live.popup) return;
    const key = 'karas-live-' + new Date().toDateString();
    try { if (localStorage.getItem(key)) return; } catch { /* storage blocked */ }
    const id = setTimeout(() => { setOpen(true); try { localStorage.setItem(key, '1'); } catch { /* ignore */ } }, 2500);
    return () => clearTimeout(id);
  }, [live.enabled, live.popup]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);
  if (!open) return null;
  return (
    <div className="live" role="dialog" aria-modal="true" aria-labelledby="live-title" onClick={() => setOpen(false)}>
      <div className="live-card" onClick={(e) => e.stopPropagation()}>
        <div className="live-art">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {live.poster_url ? <img src={live.poster_url} alt="" /> : <div className="note"><Icon.note /><br />{tr(live.title, lang)}</div>}
        </div>
        <div className="live-body">
          <p className="kicker" style={{ margin: 0 }}>{t.badge} · {live.place}</p>
          <h3 id="live-title">{fill(t.every, { days: daysText(live.days, lang), time: live.time })}</h3>
          <p>{tr(live.text, lang)}</p>
          <div className="row">
            <a className="btn btn-sea" href="#book" onClick={() => setOpen(false)}>{t.book}</a>
            <button className="btn btn-ghost" onClick={() => setOpen(false)}>{t.close}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
