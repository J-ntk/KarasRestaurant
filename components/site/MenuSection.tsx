'use client';
import { useMemo, useState } from 'react';
import { LANGS, tr, type Category, type Lang, type MenuItem } from '@/lib/types';
import { DICT, LANG_SHORT } from '@/lib/i18n';
import { Icon } from '../icons';
import { thumb } from '@/lib/media';

const ALLERGENS = ['gluten', 'milk', 'eggs', 'fish', 'crustaceans', 'molluscs', 'nuts', 'celery', 'mustard', 'sulphites'];
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function MenuSection({ lang, categories, items, pages }: { lang: Lang; categories: Category[]; items: MenuItem[]; pages: Record<string, string[]> }) {
  const [ml, setMl] = useState<Lang>(lang);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<string>(categories[0]?.id ?? 'all');
  const [avoid, setAvoid] = useState<string[]>([]);
  const [printed, setPrinted] = useState<string | null>(null);
  const t = DICT[ml];

  const groups = useMemo(() => {
    const nq = norm(q.trim());
    return categories
      .filter((c) => q.trim() !== '' || cat === 'all' || c.id === cat)
      .map((c) => ({
        c,
        list: items.filter((i) => i.category_id === c.id
          && !i.allergens.some((a) => avoid.includes(a))
          && (!nq || LANGS.some((l) => norm(tr(i.name, l)).includes(nq) || norm(tr(i.description, l)).includes(nq)))),
      }))
      .filter((g) => g.list.length);
  }, [categories, items, q, cat, avoid]);

  const price = (i: MenuItem) => (i.price != null ? `€${Number(i.price).toFixed(2)}` : i.ask_price ? t.menu.ask : '');
  const printedKey = ml === 'ro' || ml === 'tr' ? 'ro-tr' : 'el-en';

  return (
    <section className="sec tint" id="menu">
      <div className="wrap">
        <div className="sec-head">
          <h2 data-reveal>{t.menu.title}</h2>
          <p data-reveal>{t.menu.sub}</p>
        </div>
        <div className="menu-tools">
          <label className="search">
            <Icon.search />
            <span className="visually-hidden">{t.menu.search}</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.menu.search} />
          </label>
          <div className="seg" role="group" aria-label="Menu language">
            {LANGS.map((l) => (
              <button key={l} type="button" lang={l} aria-pressed={ml === l} onClick={() => setMl(l)}>{LANG_SHORT[l]}</button>
            ))}
          </div>
        </div>
        <div className="cat-bar" role="group" aria-label={t.menu.title}>
          <button type="button" aria-pressed={cat === 'all'} onClick={() => setCat('all')}>{t.menu.all}</button>
          {categories.map((c) => (
            <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{tr(c.name, ml)}</button>
          ))}
        </div>
        <div className="avoid">
          <span>{t.menu.avoid}:</span>
          {ALLERGENS.map((a) => (
            <button key={a} type="button" aria-pressed={avoid.includes(a)} onClick={() => setAvoid((v) => (v.includes(a) ? v.filter((x) => x !== a) : [...v, a]))}>
              {t.allergens[a] || a}
            </button>
          ))}
        </div>

        {groups.length === 0 && <p className="menu-note">{t.menu.noResults}</p>}
        {groups.map(({ c, list }) => (
          <div className="menu-cat" key={c.id} lang={ml}>
            <h3>{tr(c.name, ml)} {ml !== 'el' && <small lang="el">{tr(c.name, 'el')}</small>}</h3>
            {c.note && <p className="menu-note">{tr(c.note, ml)}</p>}
            <div className="menu-card">
              {list.map((i) => (
                <div className="dish" key={i.id}>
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
          </div>
        ))}

        <div className="menu-foot">
          <span>{t.menu.allergyNote}</span>
          {pages[printedKey]?.length > 0 && (
            <button type="button" className="btn btn-ghost" onClick={() => setPrinted(printedKey)}>{t.menu.printed}</button>
          )}
        </div>
      </div>

      {printed && (
        <div className="dlg" role="dialog" aria-modal="true" aria-label={t.menu.printed} onClick={() => setPrinted(null)}>
          <div className="dlg-box" onClick={(e) => e.stopPropagation()}>
            <button className="dlg-x" onClick={() => setPrinted(null)} aria-label={t.menu.close}>✕</button>
            <div className="pages">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {pages[printed].map((src, n) => <img key={src} src={thumb(src, 2048)} alt={`${t.menu.printed} ${n + 1}`} loading="lazy" />)}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
