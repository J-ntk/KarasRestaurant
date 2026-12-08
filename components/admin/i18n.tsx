'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { EL } from './el';

export type AdminLang = 'el' | 'en';
const Ctx = createContext<{ lang: AdminLang; setLang: (l: AdminLang) => void }>({ lang: 'el', setLang: () => {} });

/** Admin language: Greek by default, remembered on this phone. */
export function AdminLangProvider({ children }: { children: React.ReactNode }) {
  const [lang, set] = useState<AdminLang>('el');
  useEffect(() => { const s = localStorage.getItem('karas-admin-lang'); if (s === 'en' || s === 'el') set(s); }, []);
  const setLang = (l: AdminLang) => { set(l); localStorage.setItem('karas-admin-lang', l); document.documentElement.lang = l; };
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return <Ctx.Provider value={{ lang, setLang }}>{children}</Ctx.Provider>;
}

export const useAdminLang = () => useContext(Ctx);

/** t('English text', { n: 3 }) gives the Greek text when Greek is chosen. {n} style values are filled in. */
export function useT() {
  const { lang } = useContext(Ctx);
  return useCallback((s: string, vars?: Record<string, string | number>) => {
    let r = lang === 'el' ? EL[s] ?? s : s;
    if (vars) for (const [k, v] of Object.entries(vars)) r = r.split(`{${k}}`).join(String(v));
    return r;
  }, [lang]);
}

export function LangSwitch() {
  const { lang, setLang } = useAdminLang();
  return (
    <div className="lsw" role="group" aria-label="Language">
      <button aria-pressed={lang === 'el'} onClick={() => setLang('el')}>ΕΛ</button>
      <button aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button>
    </div>
  );
}

/** A short how-to line at the top of a screen. Fatih can hide it; it stays hidden on this phone. */
export function Tip({ id, children }: { id: string; children: React.ReactNode }) {
  const t = useT();
  const [hidden, setHidden] = useState(true);
  useEffect(() => { setHidden(localStorage.getItem(`karas-tip-${id}`) === '1'); }, [id]);
  if (hidden) return null;
  return (
    <div className="tip" role="note">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 11v6M12 7.5v.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
      <div>{children}</div>
      <button className="tip-x" onClick={() => { localStorage.setItem(`karas-tip-${id}`, '1'); setHidden(true); }}>{t('Got it')}</button>
    </div>
  );
}

/** Brings all hidden tips back (from Settings). */
export function resetTips() {
  Object.keys(localStorage).filter((k) => k.startsWith('karas-tip-')).forEach((k) => localStorage.removeItem(k));
}
