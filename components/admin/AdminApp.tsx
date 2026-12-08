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
import { StatsAdmin } from './StatsAdmin';
import { AdminLangProvider, LangSwitch, Tip, useT } from './i18n';

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const I: Record<string, React.ReactNode> = {
  bookings: <svg viewBox="0 0 24 24"><rect {...P} x="4" y="5" width="16" height="15" rx="3" /><path {...P} d="M4 10h16M9 3v4M15 3v4M9 15l2 2 4-4" /></svg>,
  floor: <svg viewBox="0 0 24 24"><circle {...P} cx="12" cy="12" r="4.5" /><circle {...P} cx="12" cy="3.5" r="1.5" /><circle {...P} cx="12" cy="20.5" r="1.5" /><circle {...P} cx="3.5" cy="12" r="1.5" /><circle {...P} cx="20.5" cy="12" r="1.5" /></svg>,
  gallery: <svg viewBox="0 0 24 24"><rect {...P} x="3" y="4" width="18" height="16" rx="3" /><circle {...P} cx="9" cy="10" r="2" /><path {...P} d="m4 18 5-5 4 4 3-3 4 4" /></svg>,
  menu: <svg viewBox="0 0 24 24"><path {...P} d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3Z M9 9h6 M9 13h6" /></svg>,
  reviews: <svg viewBox="0 0 24 24"><path {...P} d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.8L12 16.8l-5.3 2.8 1.1-5.8-4.3-4.1 5.9-.8Z" /></svg>,
  live: <svg viewBox="0 0 24 24"><path {...P} d="M9 18V6l10-2v12" /><circle {...P} cx="6.5" cy="18" r="2.5" /><circle {...P} cx="16.5" cy="16" r="2.5" /></svg>,
  stats: <svg viewBox="0 0 24 24"><path {...P} d="M4 20h16M7 16v-5M12 16V6M17 16v-8" /></svg>,
  settings: <svg viewBox="0 0 24 24"><circle {...P} cx="12" cy="12" r="3" /><path {...P} d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" /></svg>,
};

const TABS = [
  ['bookings', 'Bookings', 'Answer table requests, add phone and agency bookings'],
  ['stats', 'Statistics', 'How many bookings, busiest days and times'],
  ['floor', 'Tables', 'Add, move and rename your tables'],
  ['gallery', 'Photos and videos', 'Upload from the phone or add an Instagram reel'],
  ['menu', 'Food menu', 'Change dishes, prices and sections'],
  ['reviews', 'Reviews', 'Add guest reviews and the Google score'],
  ['live', 'Live music', 'Days, time and the pop-up'],
  ['settings', 'Settings', 'Phone, WhatsApp and booking times'],
] as const;
type Tab = (typeof TABS)[number][0];

const TIPS: Record<Tab, string> = {
  bookings: 'New requests from the website appear at the top. Tap Accept or Decline and WhatsApp opens with the answer ready, so you only press send. For phone and agency bookings, tap Add a booking. Use Close this day for a private event.',
  stats: 'These numbers count confirmed bookings only. The orange bar in each box is the busiest. Change the period with the buttons below.',
  floor: 'Drag the tables with your finger to match the real terrace. Tap a table to change its number, seats or shape. Guests see this plan when they book.',
  gallery: 'Tap Add photos or videos to upload straight from the phone. Use the arrows to change the order. Hide takes a photo off the site without deleting it.',
  menu: 'Pick a section, then tap a dish to change its name, price or allergens. Empty languages show the English text. Hide takes a dish off the menu for a while.',
  reviews: 'Google reviews can show by themselves: set them up in the first box. You can also add a review by hand with Add a review.',
  live: 'Choose the days and the time of the live music. The pop-up tells visitors about it once a day.',
  settings: 'Booking times, how far ahead guests can book, and your phone and social links. Changes show on the site within a minute.',
};

export function AdminApp() {
  return <AdminLangProvider><AdminInner /></AdminLangProvider>;
}

function AdminInner() {
  const L = useT();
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

  const season = settings.season || { closed: false, reopen: null };
  const [reopen, setReopen] = useState('');
  useEffect(() => { setReopen(settings.season?.reopen || ''); }, [settings.season]);
  async function setSeason(closed: boolean, date = reopen) {
    if (closed && !window.confirm(L('Close Karas for the season? The site will say you are closed and online booking stops.'))) return;
    const { error } = await sb.from('settings').upsert({ key: 'season', value: { closed, reopen: date || null }, updated_at: new Date().toISOString() });
    if (error) return toast(error.message);
    toast(closed ? L('The site now says Karas is closed for the season') : L('Karas is open. Online booking is back on.'));
    loadFloor();
  }

  async function fixDb() {
    setFixing(true);
    const r = await fetch('/api/admin/health', { method: 'POST' }).then((x) => x.json()).catch(() => null);
    setFixing(false);
    if (r?.ok) { setHealth({ ok: true, missing: [] }); toast(L("Database updated")); loadFloor(); }
    else toast(L("Could not update the database. Try again in a minute."));
  }

  if (state === 'loading') return <div className="ad"><p className="muted">{L("Loading...")}</p></div>;
  if (state === 'unconfigured') {
    return (
      <div className="ad login card">
        <h1 style={{ fontSize: 24 }}>{L("Admin is not connected yet")}</h1>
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
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path {...P} strokeWidth={2.4} d="m15 5-7 7 7 7" /></svg>{L("Home")}
              </button>
              <h1>{L(cur[1])}</h1>
              <span className="sp" />
              <LangSwitch />
            </>
          ) : (
            <>
              <img src="/logo.png" alt="" width={26} height={40} />
              <h1>Karas</h1>
              <span className="sp" />
              <LangSwitch />
            </>
          )}
        </div>

        {health && !health.ok && (
          <div className="card warnbox">
            <h2>{L("The database needs a quick update")}</h2>
            <p className="muted" style={{ marginTop: 0 }}>{L("Some parts of the site (like reviews) cannot be saved until this is done. It keeps all your bookings and data.")}</p>
            <button className="b p big" onClick={fixDb} disabled={fixing}>{fixing ? L("Updating...") : L("Update database now")}</button>
          </div>
        )}

        {!cur && (
          <>
            <Tip id="home">{L('Tap a big button to open that part. The Home button at the top always brings you back here. Tips like this one can be hidden with Got it.')}</Tip>
            {pending > 0 && (
              <button className="alert" onClick={() => open('bookings')}>
                <b>{pending}</b>
                <span>{pending === 1 ? L('new table request is waiting') : L('new table requests are waiting')}<small>{L("Tap to answer")}</small></span>
              </button>
            )}
            <div className={`card season ${season.closed ? 'closed' : ''}`}>
              <div className={`state ${season.closed ? 'closed' : 'open'}`}>{season.closed ? L('Karas is closed for the season') : L('Karas is open')}</div>
              <p className="muted" style={{ margin: 0 }}>{season.closed ? L('The site shows a closed notice and guests cannot book online.') : L('When the season ends, tap the button below. The site will show a closed notice and booking stops.')}</p>
              <label className="f">{L('We open again on (optional)')}<input className="in" type="date" value={reopen} onChange={(e) => setReopen(e.target.value)} onBlur={() => season.closed && reopen !== (season.reopen || '') && setSeason(true, reopen)} /></label>
              {season.closed
                ? <button className="b ok big" onClick={() => setSeason(false)}>{L('Open Karas again')}</button>
                : <button className="b bad big" onClick={() => setSeason(true)}>{L('Close for the season')}</button>}
            </div>
            <div className="home">
              {TABS.map(([id, label, hint]) => (
                <button key={id} className="tile" onClick={() => open(id)}>
                  <span className="ti" aria-hidden="true">{I[id]}</span>
                  <span className="tl">{L(label)}{id === 'bookings' && pending > 0 && <span className="dot">{pending}</span>}</span>
                  <span className="th">{L(hint)}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {cur && <Tip id={cur[0]}>{L(TIPS[cur[0]])}</Tip>}
        {!cur && (
          <div className="row" style={{ marginTop: 16, justifyContent: 'center' }}>
            <a className="b" href="/" target="_blank" rel="noopener noreferrer">{L("View site")}</a>
            <button className="b" onClick={signOut}>{L("Sign out")}</button>
          </div>
        )}
        {tab === 'bookings' && <Bookings areas={areas} tables={tables} settings={settings} onPending={setPending} reload={loadFloor} />}
        {tab === 'stats' && <StatsAdmin />}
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
  const L = useT();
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
    setErr(code === 'too_many' ? L("Too many wrong tries. Wait 15 minutes and try again.") : code === 'offline' ? L("No connection. Check the internet.") : L("Wrong password."));
  }
  return (
    <form className="ad login card" onSubmit={go}>
      <h1 style={{ fontSize: 26, margin: '0 0 12px', fontFamily: 'var(--font-dm), serif', fontWeight: 400 }}>{L("Karas admin")}</h1>
      <input type="text" name="username" autoComplete="username" value="karas" readOnly hidden />
      <label className="f" style={{ marginBottom: 14 }}>{L("Password")}<input className="in" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus /></label>
      <button className="b p" style={{ width: '100%' }} disabled={busy}>{busy ? L("Signing in...") : L("Sign in")}</button>
      {err && <p className="err">{err}</p>}
    </form>
  );
}
