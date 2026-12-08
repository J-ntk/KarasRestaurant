'use client';
import { useEffect, useState } from 'react';
import { LANGS, type Lang } from '@/lib/types';
import { DICT, LANG_LABEL, LANG_SHORT } from '@/lib/i18n';
import { Icon } from '../icons';
import { thumb } from '@/lib/media';

export function Nav({ lang, logo }: { lang: Lang; logo: string }) {
  const t = DICT[lang].nav;
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => {
    if (!langOpen) return;
    const close = () => setLangOpen(false);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [langOpen]);
  const links: [string, string][] = [['#menu', t.menu], ['#reviews', t.reviews], ['#gallery', t.gallery], ['#location', t.location]];
  const setLang = (l: Lang) => { document.cookie = `lang=${l};path=/;max-age=31536000;samesite=lax`; };
  return (
    <>
      <header className={`nav ${scrolled ? 'scrolled' : ''}`}>
        <a className="brand" href="#top" aria-label="Karas Restaurant">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={thumb(logo, 512)} alt="" width={40} height={40} />
          <span>karas</span>
        </a>
        <nav className="nav-links" aria-label="Main">
          {links.map(([h, l]) => <a key={h} href={h}>{l}</a>)}
        </nav>
        <div className="lang">
          <button className="cur" aria-haspopup="true" aria-expanded={langOpen} onClick={(e) => { e.stopPropagation(); setLangOpen((v) => !v); }}>
            {LANG_SHORT[lang]}
          </button>
          {langOpen && (
            <ul className="glass" role="menu">
              {LANGS.map((l) => (
                <li key={l}><a role="menuitem" href={`/${l}`} lang={l} aria-current={l === lang ? 'true' : undefined} onClick={() => setLang(l)}>{LANG_LABEL[l]}</a></li>
              ))}
            </ul>
          )}
        </div>
        <a className="btn btn-sea" href="#book">{t.book}</a>
        <button className="menu-toggle" aria-label="Open menu" onClick={() => setOpen(true)}><Icon.burger /></button>
      </header>
      {open && (
        <div className="mobile-sheet" role="dialog" aria-modal="true" onClick={() => setOpen(false)}>
          <button className="menu-toggle x" aria-label="Close menu" style={{ display: 'grid' }}>✕</button>
          {[...links, ['#book', t.book] as [string, string], ['#socials', t.socials] as [string, string]].map(([h, l]) => <a key={h} href={h}>{l}</a>)}
        </div>
      )}
    </>
  );
}
