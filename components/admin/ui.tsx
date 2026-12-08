'use client';
import { createContext, useCallback, useContext, useState } from 'react';
import type { AdminDb } from '@/lib/adminDb';
import { LANGS, type L10n } from '@/lib/types';
import { LANG_SHORT } from '@/lib/i18n';
import { useT } from './i18n';

type Ctx = { sb: AdminDb; toast: (msg: string) => void };
export const AdminCtx = createContext<Ctx | null>(null);
export const useAdmin = () => useContext(AdminCtx)!;

export function useToast() {
  const [msg, setMsg] = useState('');
  const toast = useCallback((m: string) => { setMsg(m); setTimeout(() => setMsg(''), 2600); }, []);
  const node = msg ? <div className="toast" role="status">{msg}</div> : null;
  return { toast, node };
}

/** One text field per language. English first; empty languages fall back to English on the site. */
export function L10nFields({ label, value, onChange, area }: { label: string; value: L10n | null; onChange: (v: L10n) => void; area?: boolean }) {
  const L = useT();
  const v = value || {};
  return (
    <fieldset style={{ border: 0, padding: 0, margin: '0 0 10px' }}>
      <legend style={{ fontWeight: 700, fontSize: 13, marginBottom: 4 }}>{L(label)}</legend>
      <div className="grid2">
        {LANGS.map((l) => (
          <label key={l} className="f">
            <span>{LANG_SHORT[l]}</span>
            {area
              ? <textarea className="in" lang={l} value={v[l] || ''} onChange={(e) => onChange({ ...v, [l]: e.target.value })} />
              : <input className="in" lang={l} value={v[l] || ''} onChange={(e) => onChange({ ...v, [l]: e.target.value })} />}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Sheet({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="sheet" role="dialog" aria-modal="true" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}

export const athensToday = () => {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Athens', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  return p; // YYYY-MM-DD
};
export const addDays = (ymd: string, n: number) => {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
};
export const niceDate = (ymd: string) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(typeof document !== 'undefined' && document.documentElement.lang === 'el' ? 'el-GR' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
};
