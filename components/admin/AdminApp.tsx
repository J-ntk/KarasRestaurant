'use client';
import { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { getBrowserClient } from '@/lib/supabase';
import type { Area, DiningTable, Settings } from '@/lib/types';
import { AdminCtx, useToast } from './ui';
import { Bookings } from './Bookings';
import { FloorEditor } from './FloorEditor';
import { GalleryAdmin } from './GalleryAdmin';
import { MenuAdmin } from './MenuAdmin';
import { LiveAdmin } from './LiveAdmin';
import { SettingsAdmin } from './SettingsAdmin';

const TABS = [
  ['bookings', '📅', 'Bookings'],
  ['floor', '🪑', 'Tables'],
  ['gallery', '🖼️', 'Gallery'],
  ['menu', '📖', 'Menu'],
  ['live', '🎵', 'Live music'],
  ['settings', '⚙️', 'Settings'],
] as const;
type Tab = (typeof TABS)[number][0];

export function AdminApp() {
  const sb = getBrowserClient();
  const { toast, node } = useToast();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>('bookings');
  const [areas, setAreas] = useState<Area[]>([]);
  const [tables, setTables] = useState<DiningTable[]>([]);
  const [settings, setSettings] = useState<Partial<Settings>>({});
  const [pending, setPending] = useState(0);

  useEffect(() => {
    if (!sb) { setReady(true); return; }
    sb.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [sb]);

  useEffect(() => {
    if (!sb || !session) { setIsAdmin(null); return; }
    sb.from('admins').select('user_id').eq('user_id', session.user.id).maybeSingle().then(({ data }) => setIsAdmin(!!data));
  }, [sb, session]);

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

  useEffect(() => { if (isAdmin) loadFloor(); }, [isAdmin, loadFloor]);

  if (!ready) return <div className="ad"><p className="muted">Loading…</p></div>;
  if (!sb) {
    return (
      <div className="ad login card">
        <h1 style={{ fontSize: 24 }}>Admin is not connected yet</h1>
        <p className="muted">Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to the site&apos;s environment, then redeploy. The setup steps are in SETUP.md in the repository.</p>
      </div>
    );
  }
  if (!session) return <Login />;
  if (isAdmin === null) return <div className="ad"><p className="muted">Checking your account…</p></div>;
  if (!isAdmin) {
    return (
      <div className="ad login card">
        <h1 style={{ fontSize: 22 }}>This account has no admin access</h1>
        <p className="muted">Signed in as {session.user.email}. Ask Jntk to add this account as an admin.</p>
        <button className="b" onClick={() => sb.auth.signOut()}>Sign out</button>
      </div>
    );
  }

  return (
    <AdminCtx.Provider value={{ sb, toast }}>
      <div className="ad">
        <div className="ad-top">
          <h1>Karas admin</h1>
          <span className="sp" />
          <a className="b sm" href="/" target="_blank" rel="noopener noreferrer">View site</a>
          <button className="b sm" onClick={() => sb.auth.signOut()}>Sign out</button>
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
        {tab === 'live' && <LiveAdmin settings={settings} reload={loadFloor} />}
        {tab === 'settings' && <SettingsAdmin settings={settings} reload={loadFloor} />}
      </div>
      {node}
    </AdminCtx.Provider>
  );
}

function Login() {
  const sb = getBrowserClient()!;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function go(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) setErr('Wrong email or password.');
  }
  return (
    <form className="ad login card" onSubmit={go}>
      <h1 style={{ fontSize: 26, margin: '0 0 12px', fontFamily: 'var(--font-dm), serif', fontWeight: 400 }}>Karas admin</h1>
      <label className="f" style={{ marginBottom: 10 }}>Email<input className="in" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
      <label className="f" style={{ marginBottom: 14 }}>Password<input className="in" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
      <button className="b p" style={{ width: '100%' }} disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      {err && <p className="err">{err}</p>}
    </form>
  );
}
