'use client';
import { resetTips, useT } from './i18n';
import { useEffect, useState } from 'react';
import type { Settings } from '@/lib/types';
import { useAdmin } from './ui';

export function SettingsAdmin({ settings, reload }: { settings: Partial<Settings>; reload: () => Promise<void> }) {
  const L = useT();
  const { sb, toast } = useAdmin();
  const [b, setB] = useState(settings.booking);
  const [c, setC] = useState(settings.contact);
  const [h, setH] = useState(settings.hours || { days: [0, 1, 2, 3, 4, 5, 6], open: '', close: '' });
  useEffect(() => { if (settings.hours) setH(settings.hours); }, [settings.hours]);
  const [seat, setSeat] = useState((settings.booking?.seatings || []).join(', '));
  useEffect(() => { setB(settings.booking); setC(settings.contact); setSeat((settings.booking?.seatings || []).join(', ')); }, [settings]);
  if (!b || !c) return <p className="muted">{L("Loading...")}</p>;

  async function save(key: string, value: unknown) {
    const { error } = await sb.from('settings').upsert({ key, value, updated_at: new Date().toISOString() });
    if (error) return toast(error.message);
    toast(L("Saved"));
    reload();
  }
  const seatings = seat.split(/[,\s]+/).map((s) => s.trim()).filter((s) => /^\d{1,2}:\d{2}$/.test(s));

  return (
    <>
      <div className="card">
        <h2>{L("Online booking")}</h2>
        <label className="check"><input type="checkbox" checked={b.enabled} onChange={(e) => setB({ ...b, enabled: e.target.checked })} /> {L("Accept booking requests on the site")}</label>
        <div className="grid2">
          <label className="f">{L("Booking times (comma separated)")}<input className="in" value={seat} onChange={(e) => setSeat(e.target.value)} placeholder="19:00, 21:30" /></label>
          <label className="f">{L("WhatsApp number for requests")}<input className="in" value={b.whatsapp} onChange={(e) => setB({ ...b, whatsapp: e.target.value })} placeholder="306948832409" /></label>
          <label className="f">{L("How many days ahead")}<input className="in" type="number" min={1} max={365} value={b.max_days_ahead} onChange={(e) => setB({ ...b, max_days_ahead: Number(e.target.value) })} /></label>
          <label className="f">{L("Largest group that can pick a table")}<input className="in" type="number" min={1} max={100} value={b.max_party_online} onChange={(e) => setB({ ...b, max_party_online: Number(e.target.value) })} /></label>
        </div>
        <p className="muted">{L("Bigger groups send a request without a table, and you join tables for them in Bookings.")}</p>
        <button className="b p" onClick={() => (seatings.length ? save('booking', { ...b, seatings }) : toast(L("Add at least one time like 20:00")))}>{L("Save booking settings")}</button>
      </div>
      <div className="card">
        <h2>{L('Opening hours')}</h2>
        <p className="muted" style={{ marginTop: 0 }}>{L('Shown in the footer, next to the map and to Google. Leave the times empty to hide them.')}</p>
        <div className="row" style={{ marginBottom: 10 }}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => (
            <button key={d} className="b sm" aria-pressed={h.days.includes(i)} onClick={() => setH({ ...h, days: h.days.includes(i) ? h.days.filter((x) => x !== i) : [...h.days, i].sort() })}>{L(d)}</button>
          ))}
        </div>
        <div className="grid2">
          <label className="f">{L('Opens at')}<input className="in" type="time" value={h.open} onChange={(e) => setH({ ...h, open: e.target.value })} /></label>
          <label className="f">{L('Closes at')}<input className="in" type="time" value={h.close} onChange={(e) => setH({ ...h, close: e.target.value })} /></label>
        </div>
        <button className="b p" style={{ marginTop: 10 }} onClick={() => save('hours', h.open && h.close ? h : null)}>{L('Save opening hours')}</button>
      </div>
      <div className="card">
        <h2>{L("Contact and socials")}</h2>
        <div className="grid2">
          <label className="f">{L("Phone")}<input className="in" value={c.phone} onChange={(e) => setC({ ...c, phone: e.target.value })} /></label>
          <label className="f">{L("Instagram")}<input className="in" value={c.instagram} onChange={(e) => setC({ ...c, instagram: e.target.value })} /></label>
          <label className="f">{L("Facebook")}<input className="in" value={c.facebook} onChange={(e) => setC({ ...c, facebook: e.target.value })} /></label>
          <label className="f">{L("TikTok")}<input className="in" value={c.tiktok} onChange={(e) => setC({ ...c, tiktok: e.target.value })} /></label>
        </div>
        <button className="b p" onClick={() => save('contact', c)}>{L("Save")}</button>
      </div>
      <div className="card">
        <h2>{L('Tips')}</h2>
        <p className="muted" style={{ marginTop: 0 }}>{L('Bring back the short how-to tips you hid with Got it.')}</p>
        <button className="b" onClick={() => { resetTips(); toast(L('Tips are back')); }}>{L('Show all tips again')}</button>
      </div>
    </>
  );
}
