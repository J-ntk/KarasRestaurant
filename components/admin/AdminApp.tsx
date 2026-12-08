'use client';
import { useCallback, useEffect, useState } from 'react';
import { adminDb } from '@/lib/adminDb';
import type { Area, DiningTable, Settings } from '@/lib/types';
import { AdminCtx, useToast, athensToday } from './ui';
import { Bookings } from './Bookings';
import { FloorEditor } from './FloorEditor';
import { GalleryAdmin } from './GalleryAdmin';
import { MenuAdmin } from './MenuAdmin';
import { LiveAdmin } from './LiveAdmin';
import { SettingsAdmin } from './SettingsAdmin';
import { ReviewsAdmin } from './ReviewsAdmin';

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const I: Record<string, React.ReactNode> = {
  bookings: <svg viewBox="0 0 24 24"><rect {...P} x="4" y="5" width="16" height="15" rx="3" /><path {...P} d="M4 10h16M9 3v4M15 3v4M9 15l2 2 4-4" /></svg>,
  floor: <svg viewBox="0 0 24 24"><circle {...P} cx="12" cy="12" r="4.5" /><circle {...P} cx="12" cy="3.5" r="1.5" /><circle {...P} cx="12" cy="20.5" r="1.5" /><circle {...P} cx="3.5" cy="12" r="1.5" /><circle {...P} cx="20.5" cy="12" r="1.5" /></svg>,
  gallery: <svg viewBox="0 0 24 24"><rect {...P} x="3" y="4" width="18" height="16" rx="3" /><circle {...P} cx="9" cy="10" r="2" /><path {...P} d="m4 18 5-5 4 4 3-3 4 4" /></svg>,
  menu: <svg viewBox="0 0 24 24"><path {...P} d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3Z M9 9h6 M9 13h6" /></svg>,
  reviews: <svg viewBox="0 0 24 24"><path {...P} d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.8L12 16.8l-5.3 2.8 1.1-5.8-4.3-4.1 5.9-.8Z" /></svg>,
  live: <svg viewBox="0 0 24 24"><path {...P} d="M9 18V6l10-2v12" /><circle {...P} cx="6.5" cy="18" r="2.5" /><circle {...P} cx="16.5" cy="16" r="2.5" /></svg>,
  settings: <svg viewBox="0 0 24 24"><circle {...P} cx="12" cy="12" r="3" /><path {...P} d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" /></svg>,
};

const TABS = [
  ['bookings', 'Bookings', 'Answer table requests, add phone and agency bookings'],
  ['floor', 'Tables', 'Add, move and rename your tables'],
  ['gallery', 'Photos and videos', 'Upload from the phone or add an Instagram reel'],
  ['menu', 'Food menu', 'Change dishes, prices and sections'],
  ['reviews', 'Reviews', 'Add guest reviews and the Google score'],
  ['live', 'Live music', 'Days, time and the pop-up'],
  ['settings', 'Settings', 'Phone, WhatsApp and booking times'],
] as const;
type Tab = (typeof TABS)[number][0];

export function AdminApp() {
  const sb = adminDb;
  const { toast, node } = useToast();
  const [state, setState] = useState<'loading' | 'unconfigured' | 'out' | 'in'>('loading');
  const [tab, setTab] = useState<Tab | null>(null);
  const [areas, setAreas] = useState<Area[]>([]);
  const [tables, setTables] = useState<DiningTable[]>([]);
  const [settings, setSettings] = useState<Partial<Settings>>({});
  const [pending, setPending] = useState(0);
  const [health, setHealth] = useState<{ ok: boolean; missing: string[] } | null>(null);
  const [fixing, setFixing] = useState(false);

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

  // Count waiting requests for the home screen, every 30 seconds while the page is open.
  const loadPending = useCallback(async () => {
    const r = await sb.from('bookings').select('id').eq('status', 'pending').gte('date', athensToday()).limit(200);
    setPending(r.data?.length || 0);
  }, [sb]);

  useEffect(() => {
    if (state !== 'in') return;
    loadFloor();
    loadPending();
    fetch('/api/admin/health', { cache: 'no-store' }).then((r) => r.json()).then(setHealth).catch(() => {});
    const tick = () => { if (document.visibilityState === 'visible') loadPending(); };
    const timer = window.setInterval(tick, 30000);
    return () => window.clearInterval(timer);
  }, [state, loadFloor, loadPending]);

  // The phone's back button returns to the home screen.
  const open = (t: Tab | null) => {
    if (t) history.pushState({ tab: t }, '');
    setTab(t);
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    const back = () => setTab(null);
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);

  async function fixDb() {
    setFixing(true);
    const r = await fetch('/api/admin/health', { method: 'POST' }).then((x) => x.json()).catch(() => null);
    setFixing(false);
    if (r?.ok) { setHealth({ ok: true, missing: [] }); toast('Database updated'); loadFloor(); }
    else toast('Could not update the database. Try again in a minute.');
  }

  if (state === 'loading') return <div className="ad"><p className="muted">Loading...</p></div>;
  if (state === 'unconfigured') {
    return (
      <div className="ad login card">
        <h1 style={{ fontSize: 24 }}>Admin is not connected yet</h1>
        <p className="muted">Connect the database and set ADMIN_PASSWORD (at least 8 characters) in the site&apos;s environment on Vercel, then redeploy. The steps are in SETUP.md in the repository.</p>
      </div>
    );
  }
  if (state === 'out') return <Login onIn={() => setState('in')} />;

  const cur = TABS.find((x) => x[0] === tab);

  return (
    <AdminCtx.Provider value={{ sb, toast }}>
      <div className="ad">
        <div className="ad-top">
          {cur ? (
            <>
              <button className="b back" onClick={() => history.back()}>
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path {...P} strokeWidth={2.4} d="m15 5-7 7 7 7" /></svg>Home
              </button>
              <h1>{cur[1]}</h1>
            </>
          ) : (
            <>
              <img src="/logo.png" alt="" width={26} height={40} />
              <h1>Karas admin</h1>
              <span className="sp" />
              <a className="b sm" href="/" target="_blank" rel="noopener noreferrer">View site</a>
              <button className="b sm" onClick={signOut}>Sign out</button>
            </>
          )}
        </div>

        {health && !health.ok && (
          <div className="card warnbox">
            <h2>The database needs a quick update</h2>
            <p className="muted" style={{ marginTop: 0 }}>Some parts of the site (like reviews) cannot be saved until this is done. It keeps all your bookings and data.</p>
            <button className="b p big" onClick={fixDb} disabled={fixing}>{fixing ? 'Updating...' : 'Update database now'}</button>
          </div>
        )}

        {!cur && (
          <>
            {pending > 0 && (
              <button className="alert" onClick={() => open('bookings')}>
                <b>{pending}</b>
                <span>{pending === 1 ? 'new table request is waiting' : 'new table requests are waiting'}<small>Tap to answer</small></span>
              </button>
            )}
            <div className="home">
              {TABS.map(([id, label, hint]) => (
                <button key={id} className="tile" onClick={() => open(id)}>
                  <span className="ti" aria-hidden="true">{I[id]}</span>
                  <span className="tl">{label}{id === 'bookings' && pending > 0 && <span className="dot">{pending}</span>}</span>
                  <span className="th">{hint}</span>
                </button>
              ))}
            </div>
          </>
        )}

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
      <button className="b p" style={{ width: '100%' }} disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</button>
      {err && <p className="err">{err}</p>}
    </form>
  );
}
