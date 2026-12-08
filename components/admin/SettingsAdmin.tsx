'use client';
import { useEffect, useState } from 'react';
import type { Settings } from '@/lib/types';
import { useAdmin } from './ui';

export function SettingsAdmin({ settings, reload }: { settings: Partial<Settings>; reload: () => Promise<void> }) {
  const { sb, toast } = useAdmin();
  const [b, setB] = useState(settings.booking);
  const [r, setR] = useState(settings.reviews);
  const [c, setC] = useState(settings.contact);
  const [seat, setSeat] = useState((settings.booking?.seatings || []).join(', '));
  useEffect(() => { setB(settings.booking); setR(settings.reviews); setC(settings.contact); setSeat((settings.booking?.seatings || []).join(', ')); }, [settings]);
  if (!b || !r || !c) return <p className="muted">Loading…</p>;

  async function save(key: string, value: unknown) {
    const { error } = await sb.from('settings').upsert({ key, value, updated_at: new Date().toISOString() });
    if (error) return toast(error.message);
    toast('Saved');
    reload();
  }
  const seatings = seat.split(/[,\s]+/).map((s) => s.trim()).filter((s) => /^\d{1,2}:\d{2}$/.test(s));

  return (
    <>
      <div className="card">
        <h2>Online booking</h2>
        <label className="check"><input type="checkbox" checked={b.enabled} onChange={(e) => setB({ ...b, enabled: e.target.checked })} /> Accept booking requests on the site</label>
        <div className="grid2">
          <label className="f">Booking times (comma separated)<input className="in" value={seat} onChange={(e) => setSeat(e.target.value)} placeholder="19:00, 21:30" /></label>
          <label className="f">WhatsApp number for requests<input className="in" value={b.whatsapp} onChange={(e) => setB({ ...b, whatsapp: e.target.value })} placeholder="306948832409" /></label>
          <label className="f">How many days ahead<input className="in" type="number" min={1} max={365} value={b.max_days_ahead} onChange={(e) => setB({ ...b, max_days_ahead: Number(e.target.value) })} /></label>
          <label className="f">Largest group that can pick a table<input className="in" type="number" min={1} max={100} value={b.max_party_online} onChange={(e) => setB({ ...b, max_party_online: Number(e.target.value) })} /></label>
        </div>
        <p className="muted">Bigger groups send a request without a table, and you join tables for them in Bookings.</p>
        <button className="b p" onClick={() => (seatings.length ? save('booking', { ...b, seatings }) : toast('Add at least one time like 20:00'))}>Save booking settings</button>
      </div>
      <div className="card">
        <h2>Google rating</h2>
        <div className="grid2">
          <label className="f">Rating<input className="in" type="number" step="0.1" min={1} max={5} value={r.rating} onChange={(e) => setR({ ...r, rating: Number(e.target.value) })} /></label>
          <label className="f">Number of reviews<input className="in" type="number" min={0} value={r.count} onChange={(e) => setR({ ...r, count: Number(e.target.value) })} /></label>
          <label className="f">Shapo widget id<input className="in" value={r.shapo_id} onChange={(e) => setR({ ...r, shapo_id: e.target.value })} /></label>
          <label className="f">Google reviews link<input className="in" value={r.google_url} onChange={(e) => setR({ ...r, google_url: e.target.value })} /></label>
        </div>
        <button className="b p" onClick={() => save('reviews', r)}>Save</button>
      </div>
      <div className="card">
        <h2>Contact and socials</h2>
        <div className="grid2">
          <label className="f">Phone<input className="in" value={c.phone} onChange={(e) => setC({ ...c, phone: e.target.value })} /></label>
          <label className="f">Instagram<input className="in" value={c.instagram} onChange={(e) => setC({ ...c, instagram: e.target.value })} /></label>
          <label className="f">Facebook<input className="in" value={c.facebook} onChange={(e) => setC({ ...c, facebook: e.target.value })} /></label>
          <label className="f">TikTok<input className="in" value={c.tiktok} onChange={(e) => setC({ ...c, tiktok: e.target.value })} /></label>
        </div>
        <button className="b p" onClick={() => save('contact', c)}>Save</button>
      </div>
    </>
  );
}
