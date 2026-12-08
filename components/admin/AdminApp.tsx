'use client';
import { useCallback, useEffect, useState } from 'react';
import { adminDb } from '@/lib/adminDb';
import type { Area, DiningTable, Settings } from '@/lib/types';
import { AdminCtx, useToast } from './ui';
import { Bookings } from './Bookings';
import { FloorEditor } from './FloorEditor';
import { GalleryAdmin } from './GalleryAdmin';
import { MenuAdmin } from './MenuAdmin';
import { LiveAdmin } from './LiveAdmin';
import { SettingsAdmin } from './SettingsAdmin';
import { ReviewsAdmin } from './ReviewsAdmin';

const TABS = [
  ['bookings', '📅', 'Bookings'],
  ['floor', '🪑', 'Tables'],
  ['gallery', '🖼️', 'Gallery'],
  ['menu', '📖', 'Menu'],
  ['reviews', '⭐', 'Reviews'],
  ['live', '🎵', 'Live music'],
  ['settings', '⚙️', 'Settings'],
] as const;
type Tab = (typeof TABS)[number][0];

export function AdminApp() {
  const sb = adminDb;
  const { toast, node } = useToast();
  const [state, setState] = useState<'loading' | 'unconfigured' | 'out' | 'in'>('loading');
  const [tab, setTab] = useState<Tab>('bookings');
  const [areas, setAreas] = useState<Area[]>([]);
  const [tables, setTables] = useState<DiningTable[]>([]);
  const [settings, setSettings] = useState<Partial<Settings>>({});
  const [pending, setPending] = useState(0);

  const check = useCallback(async () => {
    const j = await fetch('/api/admin/session', { cache: 'no-store' }).then((r) => r.json()).catch(() => null);
    if (!j) return setState('out');
    setState(!j.configured ? 'unconfigured' : j.ok ? 'in' : 'out');
  }, []);
  useEffect(() => { check(); }, [check]);
  useEffect(() => {
    const out = () => setState('out');
    window.addEventListener('karas-signed-out', out);
    return () => window.removeEventListener('karas-signed-out', out);
  }, []);
  const signOut = async () => { await fetch('/api/admin/session', { method: 'DELETE' }); setState('out'); };

  const loadFloor = useCallback(async () => {
    if (!sb) return;
    const [a, t, s] = await Promise.all([
      sb.from('areas').select('*').order('sort'),
      sb.from('dining_tables').select('*').order('sort'),
      sb.from('settings').select('key,value'),
    ]);
    setAreas(a.data || []);
    setTables(t.data || []);
    setSettings(Object.fromEntries((s.data || []).map((r: { key: string; value: unknown }) => [r.key, r.value])));
  }, [sb]);

  useEffect(() => { if (state === 'in') loadFloor(); }, [state, loadFloor]);

  if (state === 'loading') return <div className="ad"><p className="muted">Loading…</p></div>;
  if (state === 'unconfigured') {
    return (
      <div className="ad login card">
        <h1 style={{ fontSize: 24 }}>Admin is not connected yet</h1>
        <p className="muted">Connect the database and set ADMIN_PASSWORD (at least 8 characters) in the site&apos;s environment on Vercel, then redeploy. The steps are in SETUP.md in the repository.</p>
      </div>
    );
  }
  if (state === 'out') return <Login onIn={() => setState('in')} />;

  return (
    <AdminCtx.Provider value={{ sb, toast }}>
      <div className="ad">
        <div className="ad-top">
          <h1>Karas admin</h1>
          <span className="sp" />
          <a className="b sm" href="/" target="_blank" rel="noopener noreferrer">View site</a>
          <button className="b sm" onClick={signOut}>Sign out</button>
        </div>
        <nav className="tabs" aria-label="Admin sections">
          {TABS.map(([id, icon, label]) => (
            <button key={id} aria-current={tab === id} onClick={() => setTab(id)}>
              <span className="i" aria-hidden="true">{icon}</span>{label}
              {id === 'bookings' && pending > 0 && <span className="dot">{pending}</span>}
            </button>
          ))}
        </nav>
        {tab === 'bookings' && <Bookings areas={areas} tables={tables} settings={settings} onPending={setPending} />}
        {tab === 'floor' && <FloorEditor areas={areas} tables={tables} reload={loadFloor} />}
        {tab === 'gallery' && <GalleryAdmin />}
        {tab === 'menu' && <MenuAdmin />}
        {tab === 'reviews' && <ReviewsAdmin settings={settings} reload={loadFloor} />}
        {tab === 'live' && <LiveAdmin settings={settings} reload={loadFloor} />}
        {tab === 'settings' && <SettingsAdmin settings={settings} reload={loadFloor} />}
      </div>
      {node}
    </AdminCtx.Provider>
  );
}

function Login({ onIn }: { onIn: () => void }) {
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function go(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const r = await fetch('/api/admin/session', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password }) }).catch(() => null);
    setBusy(false);
    if (r?.ok) return onIn();
    const code = r ? (await r.json().catch(() => ({}))).error : 'offline';
    setErr(code === 'too_many' ? 'Too many wrong tries. Wait 15 minutes and try again.' : code === 'offline' ? 'No connection. Check the internet.' : 'Wrong password.');
  }
  return (
    <form className="ad login card" onSubmit={go}>
      <h1 style={{ fontSize: 26, margin: '0 0 12px', fontFamily: 'var(--font-dm), serif', fontWeight: 400 }}>Karas admin</h1>
      <input type="text" name="username" autoComplete="username" value="karas" readOnly hidden />
      <label className="f" style={{ marginBottom: 14 }}>Password<input className="in" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus /></label>
      <button className="b p" style={{ width: '100%' }} disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      {err && <p className="err">{err}</p>}
    </form>
  );
}
