'use client';
import { Decor } from './Decor';
import { useMemo, useRef, useState } from 'react';
import { LANGS, tr, type Category, type Lang, type MenuItem } from '@/lib/types';
import { DICT, LANG_SHORT, fill } from '@/lib/i18n';
import { Icon } from '../icons';
import { thumb } from '@/lib/media';
import { catArt, catColour } from './menuArt';

const ALLERGENS = ['gluten', 'milk', 'eggs', 'fish', 'crustaceans', 'molluscs', 'nuts', 'celery', 'mustard', 'sulphites'];
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

type Lenisish = { scrollTo: (t: Element, o?: { offset?: number; duration?: number }) => void };

/** The menu opens on picture cards, one per section; a card opens its dishes. Search looks through everything. */
export function MenuSection({ lang, categories, items, pages }: { lang: Lang; categories: Category[]; items: MenuItem[]; pages: Record<string, string[]> }) {
  const [ml, setMl] = useState<Lang>(lang);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<string | null>(null);
  const [avoid, setAvoid] = useState<string[]>([]);
  const [printed, setPrinted] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const t = DICT[ml];

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const i of items) m[i.category_id] = (m[i.category_id] || 0) + 1;
    return m;
  }, [items]);
  const shownCats = categories.filter((c) => counts[c.id]);

  const nq = norm(q.trim());
  const searching = nq.length > 0;
  const groups = useMemo(() => {
    const ok = (i: MenuItem) => !i.allergens.some((a) => avoid.includes(a))
      && (!nq || LANGS.some((l) => norm(tr(i.name, l)).includes(nq) || norm(tr(i.description, l)).includes(nq)));
    return categories
      .filter((c) => searching || c.id === cat)
      .map((c) => ({ c, list: items.filter((i) => i.category_id === c.id && ok(i)) }))
      .filter((g) => g.list.length || (!searching && g.c.id === cat));
  }, [categories, items, nq, searching, cat, avoid]);

  const scrollTop = () => {
    const el = top.current;
    if (!el) return;
    const lenis = (window as unknown as { __lenis?: Lenisish }).__lenis;
    if (lenis) lenis.scrollTo(el, { offset: -90, duration: 0.8 });
    else el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const open = (id: string | null) => { setCat(id); requestAnimationFrame(scrollTop); };
  const idx = shownCats.findIndex((c) => c.id === cat);
  const prev = idx > 0 ? shownCats[idx - 1] : null;
  const next = idx >= 0 && idx < shownCats.length - 1 ? shownCats[idx + 1] : null;

  const price = (i: MenuItem) => (i.price != null ? `€${Number(i.price).toFixed(2)}` : i.ask_price ? t.menu.ask : '');
  const printedKey = ml === 'ro' || ml === 'tr' ? 'ro-tr' : 'el-en';
  const showCards = !searching && !cat;

  return (
    <section data-anim className="sec tint" id="menu"><Decor kind="shutter" side="right" />
      <div className="wrap" ref={top}>
        <div className="sec-head">
          <h2 data-split>{t.menu.title}</h2>
          <p data-reveal>{t.menu.sub}</p>
        </div>
        <div className="menu-tools" data-reveal>
          <label className="search">
            <Icon.search />
            <span className="visually-hidden">{t.menu.search}</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.menu.search} enterKeyHint="search" />
            {q && <button type="button" className="clear" onClick={() => setQ('')} aria-label={t.menu.close}><Icon.x /></button>}
          </label>
          <div className="seg" role="group" aria-label="Menu language">
            {LANGS.map((l) => (
              <button key={l} type="button" lang={l} aria-pressed={ml === l} onClick={() => setMl(l)}>{LANG_SHORT[l]}</button>
            ))}
          </div>
        </div>

        {showCards ? (
          <div className="cards" lang={ml}>
            {shownCats.map((c, i) => (
              <button key={c.id} type="button" className={`mcard ${c.photo ? 'has-photo' : ''}`} style={{ ['--c' as string]: catColour(c.slug, i), ['--i' as string]: i }} onClick={() => open(c.id)}>
                {c.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="mcard-photo" src={c.photo} alt="" loading="lazy" decoding="async" />
                ) : catArt(c.slug)}
                <span className="mcard-t">{tr(c.name, ml)}</span>
                <small>{fill(t.menu.dishes, { n: counts[c.id] })}</small>
              </button>
            ))}
          </div>
        ) : (
          <div className="menu-open">
            <div className="menu-bar">
              {!searching && <button type="button" className="back" onClick={() => open(null)}><Icon.chevL /> {t.menu.back}</button>}
              {searching && <b className="menu-res">{t.menu.results}</b>}
              <details className="avoid">
                <summary>{t.menu.avoid}{avoid.length > 0 && <span className="n">{avoid.length}</span>}</summary>
                <div className="avoid-list">
                  {ALLERGENS.map((a) => (
                    <button key={a} type="button" aria-pressed={avoid.includes(a)} onClick={() => setAvoid((v) => (v.includes(a) ? v.filter((x) => x !== a) : [...v, a]))}>
                      {t.allergens[a] || a}
                    </button>
                  ))}
                </div>
              </details>
            </div>

            {groups.length === 0 && <p className="menu-note">{t.menu.noResults}</p>}
            {groups.map(({ c, list }) => {
              const ci = shownCats.findIndex((x) => x.id === c.id);
              return (
                <div className="menu-cat" key={c.id + ml} lang={ml} style={{ ['--c' as string]: catColour(c.slug, ci) }}>
                  <div className="menu-cat-h">
                    <span className="menu-cat-art">{catArt(c.slug)}</span>
                    <h3>{tr(c.name, ml)} {ml !== 'el' && <small lang="el">{tr(c.name, 'el')}</small>}</h3>
                  </div>
                  {c.note && <p className="menu-note">{tr(c.note, ml)}</p>}
                  {list.length === 0 ? <p className="menu-note">{t.menu.noResults}</p> : (
                    <div className="menu-card">
                      {list.map((i, n) => (
                        <div className="dish" key={i.id} style={{ ['--i' as string]: Math.min(n, 12) }}>
                          <div className="dish-h">
                            <b>{tr(i.name, ml)}</b>
                            <i aria-hidden="true" />
                            <em>{price(i)}</em>
                          </div>
                          {i.description && <p>{tr(i.description, ml)}</p>}
                          {i.allergens.length > 0 && (
                            <div className="al">{i.allergens.map((a) => <span key={a}>{t.allergens[a] || a}</span>)}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {!searching && (prev || next) && (
              <div className="menu-pn">
                {prev ? <button type="button" className="btn btn-ghost" onClick={() => open(prev.id)}><Icon.chevL /> {tr(prev.name, ml)}</button> : <span />}
                {next && <button type="button" className="btn btn-sea" onClick={() => open(next.id)}>{tr(next.name, ml)} <Icon.chevR /></button>}
              </div>
            )}
          </div>
        )}

        <div className="menu-foot">
          <span>{t.menu.allergyNote}</span>
          {pages[printedKey]?.length > 0 && (
            <button type="button" className="btn btn-ghost" onClick={() => setPrinted(printedKey)}>{t.menu.printed}</button>
          )}
        </div>
      </div>

      {printed && (
        <div className="dlg" role="dialog" aria-modal="true" aria-label={t.menu.printed} onClick={() => setPrinted(null)}>
          <div className="dlg-box" onClick={(e) => e.stopPropagation()} data-lenis-prevent>
            <button className="dlg-x" onClick={() => setPrinted(null)} aria-label={t.menu.close}><Icon.x /></button>
            <div className="pages">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {pages[printed].map((src, n) => <img key={src} src={thumb(src, 2048)} alt={`${t.menu.printed} ${n + 1}`} loading="lazy" decoding="async" />)}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
