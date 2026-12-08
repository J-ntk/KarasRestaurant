'use client';
import { useEffect, useRef, useState } from 'react';
import { LANGS, type Lang, type Settings } from '@/lib/types';
import { DICT, LANG_LABEL, LANG_SHORT } from '@/lib/i18n';
import { Icon } from '../icons';
import { Bloom } from './Bloom';

type Lenisish = { stop: () => void; start: () => void };

/** Centred logo like a tavern sign; the burger opens a full-screen Aegean menu. */
export function Nav({ lang, logo, contact, whatsapp }: { lang: Lang; logo: string; contact: Settings['contact']; whatsapp: string }) {
  const t = DICT[lang];
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const openBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  useEffect(() => {
    if (!langOpen) return;
    const off = () => setLangOpen(false);
    window.addEventListener('click', off);
    return () => window.removeEventListener('click', off);
  }, [langOpen]);

  useEffect(() => {
    const lenis = (window as unknown as { __lenis?: Lenisish }).__lenis;
    const root = document.documentElement;
    if (!open) { root.classList.remove('lock'); lenis?.start(); return; }
    root.classList.add('lock');
    lenis?.stop();
    closeBtn.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
      if (e.key === 'Tab') {
        // Keep keyboard focus inside the open menu.
        const items = [...document.querySelectorAll<HTMLElement>('.fs-menu a, .fs-menu button')];
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); };
  }, [open]);

  const close = () => { setOpen(false); requestAnimationFrame(() => openBtn.current?.focus()); };
  const links: [string, string][] = [['#menu', t.nav.menu], ['#book', t.nav.book], ['#gallery', t.nav.gallery], ['#reviews', t.nav.reviews], ['#location', t.nav.location]];
  const setLang = (l: Lang) => { document.cookie = `lang=${l};path=/;max-age=31536000;samesite=lax`; };
  const wa = `https://wa.me/${whatsapp.replace(/\D/g, '')}`;

  return (
    <>
      <header className={`nav ${scrolled ? 'scrolled' : ''}`}>
        <div className="nav-side">
          <button ref={openBtn} type="button" className="burger" aria-label={t.nav.openMenu} aria-expanded={open} aria-controls="fs-menu" onClick={() => setOpen(true)}>
            <span /><span /><span />
          </button>
          <div className="lang">
            <button type="button" className="cur" aria-haspopup="true" aria-expanded={langOpen} aria-label={`${t.nav.language}: ${LANG_LABEL[lang]}`} onClick={(e) => { e.stopPropagation(); setLangOpen((v) => !v); }}>
              {LANG_SHORT[lang]}
            </button>
            {langOpen && (
              <ul className="glass">
                {LANGS.map((l) => (
                  <li key={l}><a href={`/${l}`} lang={l} aria-current={l === lang ? 'true' : undefined} onClick={() => setLang(l)}>{LANG_LABEL[l]}</a></li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <a className="brand" href="#top" aria-label="Karas Restaurant">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <span className="bw">Karas</span>
          <img src={logo} alt="" width={29} height={44} />
          <span className="bw">Restaurant</span>
        </a>
        <div className="nav-side r">
          <a className="btn btn-sea nav-book" href="#book" aria-label={t.nav.book}><Icon.cal /><span>{t.nav.book}</span></a>
        </div>
      </header>

      <div id="fs-menu" data-anim className={`fs-menu ${open ? 'open' : ''}`} role="dialog" aria-modal="true" aria-label={t.nav.menu} aria-hidden={!open} inert={!open}>
        <Bloom className="bloom fs-b1" />
        <div className="fs-top">
          <span className="fs-brand">Karas Restaurant</span>
          <button ref={closeBtn} type="button" className="fs-x" aria-label={t.nav.close} onClick={close}><Icon.x /></button>
        </div>
        <nav className="fs-links" aria-label="Main">
          {links.map(([h, l], i) => (
            <a key={h} href={h} onClick={close} style={{ ['--i' as string]: i }}>{l}</a>
          ))}
        </nav>
        <div className="fs-foot" style={{ ['--i' as string]: links.length }}>
          <div className="fs-langs" role="group" aria-label={t.nav.language}>
            {LANGS.map((l) => (
              <a key={l} href={`/${l}`} lang={l} aria-current={l === lang ? 'true' : undefined} onClick={() => setLang(l)}>{LANG_LABEL[l]}</a>
            ))}
          </div>
          <div className="fs-contact">
            <a href={wa} target="_blank" rel="noopener noreferrer"><Icon.wa /> WhatsApp</a>
            <a href={`tel:${contact.phone.replace(/\s/g, '')}`}><Icon.phone /> {contact.phone}</a>
            <a href={contact.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram"><Icon.ig /></a>
            <a href={contact.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook"><Icon.fb /></a>
            <a href={contact.tiktok} target="_blank" rel="noopener noreferrer" aria-label="TikTok"><Icon.tt /></a>
          </div>
        </div>
      </div>
    </>
  );
}
