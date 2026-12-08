'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { type Area, type Booking, type DiningTable, type Settings } from '@/lib/types';
import { useAdmin, Sheet, athensToday, addDays, niceDate } from './ui';
import { TablePicker } from './TablePicker';

const CONFIRM: Record<string, (b: Booking, tables: string) => string> = {
  en: (b, t) => `Hello ${b.name}, your table at Karas is confirmed: ${niceDate(b.date)} at ${b.seating}, ${b.guests} guests${t ? `, table ${t}` : ''}. Ref ${b.ref}. See you by the sea!`,
  el: (b, t) => `Γεια σας ${b.name}, η κράτησή σας στον Καρά επιβεβαιώθηκε: ${b.date.split('-').reverse().join('/')} στις ${b.seating}, ${b.guests} άτομα${t ? `, τραπέζι ${t}` : ''}. Κωδικός ${b.ref}. Σας περιμένουμε!`,
  ro: (b, t) => `Bună ziua ${b.name}, masa la Karas este confirmată: ${b.date.split('-').reverse().join('.')} la ${b.seating}, ${b.guests} persoane${t ? `, masa ${t}` : ''}. Cod ${b.ref}. Vă așteptăm!`,
  tr: (b, t) => `Merhaba ${b.name}, Karas'taki masanız onaylandı: ${b.date.split('-').reverse().join('.')} saat ${b.seating}, ${b.guests} kişi${t ? `, masa ${t}` : ''}. Kod ${b.ref}. Görüşmek üzere!`,
};
const DECLINE: Record<string, (b: Booking) => string> = {
  en: (b) => `Hello ${b.name}, sorry, we are fully booked on ${niceDate(b.date)} at ${b.seating}. Would another time or day work for you?`,
  el: (b) => `Γεια σας ${b.name}, δυστυχώς είμαστε γεμάτοι στις ${b.date.split('-').reverse().join('/')} στις ${b.seating}. Σας βολεύει άλλη ώρα ή μέρα;`,
  ro: (b) => `Bună ziua ${b.name}, ne pare rău, suntem complet rezervați pe ${b.date.split('-').reverse().join('.')} la ${b.seating}. V-ar conveni altă oră sau zi?`,
  tr: (b) => `Merhaba ${b.name}, üzgünüz, ${b.date.split('-').reverse().join('.')} saat ${b.seating} için doluyuz. Başka bir saat veya gün uygun olur mu?`,
};
const wa = (phone: string | null, text: string) => (phone ? `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}` : '');

const STATUS: Record<string, string> = { pending: 'Waiting', accepted: 'Confirmed', declined: 'Declined', cancelled: 'Cancelled' };
const SOURCE: Record<string, string> = { admin: 'Phone', agency: 'Agency', block: 'Blocked', web: 'Website' };
const Ico = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>;

type Draft = Partial<Booking> & { date: string; seating: string };

export function Bookings({ areas, tables, settings, onPending }: { areas: Area[]; tables: DiningTable[]; settings: Partial<Settings>; onPending: (n: number) => void }) {
  const { sb, toast } = useAdmin();
  const today = athensToday();
  const seatings = settings.booking?.seatings || ['19:00', '21:30'];
  const [date, setDate] = useState(today);
  const [seat, setSeat] = useState<string>('all');
  const [list, setList] = useState<Booking[]>([]);
  const [waiting, setWaiting] = useState<Booking[]>([]);
  const [edit, setEdit] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const tableLabel = useMemo(() => Object.fromEntries(tables.map((t) => [t.id, t.label])), [tables]);
  const labels = (ids: string[]) => ids.map((id) => tableLabel[id] || '?').join(' + ');

  const load = useCallback(async () => {
    const [day, pend] = await Promise.all([
      sb.from('bookings').select('*').eq('date', date).order('seating').order('created_at'),
      sb.from('bookings').select('*').eq('status', 'pending').gte('date', today).order('date').order('seating').limit(100),
    ]);
    setList((day.data as Booking[]) || []);
    setWaiting((pend.data as Booking[]) || []);
    onPending(pend.data?.length || 0);
  }, [sb, date, today, onPending]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    // New requests show up within 20 seconds, and straight away when the phone comes back to the page.
    const tick = () => { if (document.visibilityState === 'visible') load(); };
    const timer = window.setInterval(tick, 20000);
    document.addEventListener('visibilitychange', tick);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, [sb, load]);

  async function setStatus(b: Booking, status: Booking['status']) {
    const { error } = await sb.from('bookings').update({ status }).eq('id', b.id);
    if (error) return toast(error.message.includes('duplicate') || error.message.includes('unique') ? 'That table is already taken for this time.' : error.message);
    toast(status === 'accepted' ? 'Accepted' : status === 'declined' ? 'Declined' : 'Updated');
    load();
    const msg = status === 'accepted' ? (CONFIRM[b.lang] || CONFIRM.en)(b, labels(b.table_ids)) : status === 'declined' ? (DECLINE[b.lang] || DECLINE.en)(b) : '';
    if (msg && b.phone) window.open(wa(b.phone, msg), '_blank');
  }

  async function save() {
    if (!edit) return;
    if (!edit.name?.trim()) return toast('Add a name (or the agency).');
    setSaving(true);
    const row = {
      date: edit.date, seating: edit.seating, guests: edit.guests || 2, name: edit.name.trim(), phone: edit.phone || null,
      note: edit.note || null, agency: edit.agency || null, source: edit.source || 'admin', status: edit.status || 'accepted',
      table_ids: edit.table_ids || [], lang: edit.lang || 'en',
    };
    const { error } = edit.id ? await sb.from('bookings').update(row).eq('id', edit.id) : await sb.from('bookings').insert(row);
    setSaving(false);
    if (error) return toast(error.message.includes('unique') || error.message.includes('duplicate') ? 'One of those tables is already taken for this time.' : error.message);
    toast('Saved');
    setEdit(null);
    if (edit.date !== date) setDate(edit.date);
    load();
  }

  async function remove(b: Booking) {
    if (!window.confirm(`Delete the booking for ${b.name}? This cannot be undone.`)) return;
    await sb.from('bookings').delete().eq('id', b.id);
    setEdit(null);
    load();
  }

  const shown = list.filter((b) => seat === 'all' || b.seating === seat);
  const live = shown.filter((b) => b.status === 'pending' || b.status === 'accepted');
  const guests = live.reduce((n, b) => n + b.guests, 0);
  const busyFor = (d: Draft) => new Set(list.concat(waiting).filter((b) => b.id !== d.id && b.date === d.date && b.seating === d.seating && (b.status === 'pending' || b.status === 'accepted')).flatMap((b) => b.table_ids));

  return (
    <>
      {waiting.length > 0 && (
        <div className="card warnbox">
          <h2>New requests ({waiting.length})</h2>
          <p className="muted" style={{ marginTop: 0 }}>Accept or decline. WhatsApp then opens with the answer already written for the guest; just press send.</p>
          <div className="lst">
            {waiting.slice(0, 20).map((b) => (
              <div className="req" key={b.id}>
                <div className="who">{b.name}</div>
                <div className="meta" style={{ margin: 0 }}>
                  <span>{niceDate(b.date)}, {b.seating}</span>
                  <span>{b.guests} {b.guests === 1 ? 'guest' : 'guests'}</span>
                  <span>Table: {b.table_ids.length ? labels(b.table_ids) : 'any'}</span>
                </div>
                {b.note && <p style={{ margin: 0 }}>Note: {b.note}</p>}
                <div className="row">
                  <button className="b ok" onClick={() => setStatus(b, 'accepted')}><Ico d="m5 12.5 4.5 4.5L19 7.5" />Accept</button>
                  <button className="b bad" onClick={() => setStatus(b, 'declined')}>Decline</button>
                  <button className="b" onClick={() => setEdit({ ...b })}>Change table</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <button className="b p big" style={{ marginBottom: 12 }} onClick={() => setEdit({ date, seating: seatings[0], guests: 2, source: 'admin', status: 'accepted', table_ids: [] })}>
        <Ico d="M12 5v14M5 12h14" />Add a booking
      </button>

      <div className="card">
        <div className="daybar">
          <button className="b" onClick={() => setDate(addDays(date, -1))} aria-label="Previous day"><Ico d="m15 5-7 7 7 7" /></button>
          <div className="day">{date === today ? 'Today' : niceDate(date)}<small>{live.length} bookings, {guests} guests</small></div>
          <button className="b" onClick={() => setDate(addDays(date, 1))} aria-label="Next day"><Ico d="m9 5 7 7-7 7" /></button>
        </div>
        <div className="row">
          {['all', ...seatings].map((s) => <button key={s} className="b sm" aria-pressed={seat === s} onClick={() => setSeat(s)}>{s === 'all' ? 'All times' : s}</button>)}
          <span style={{ flex: 1 }} />
          {date !== today && <button className="b sm" onClick={() => setDate(today)}>Back to today</button>}
          <label className="b sm" style={{ position: 'relative' }}>Pick a date
            <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} aria-label="Pick a date" />
          </label>
        </div>
      </div>

      {shown.length === 0 && <p className="muted" style={{ textAlign: 'center', padding: 24 }}>No bookings for this day yet.</p>}
      {shown.map((b) => (
        <div key={b.id} className={`card bk ${b.status}`}>
          <div className="row">
            <h3>{b.seating}, {b.name}</h3>
            <span className={`pill ${b.status}`}>{STATUS[b.status]}</span>
            {b.source !== 'web' && <span className="pill src">{SOURCE[b.source] || b.source}{b.agency ? `: ${b.agency}` : ''}</span>}
          </div>
          <div className="meta">
            <span>{b.guests} {b.guests === 1 ? 'guest' : 'guests'}</span>
            <span>Table: {b.table_ids.length ? labels(b.table_ids) : 'not set yet'}</span>
            {b.phone && <a href={`tel:${b.phone}`}>Call {b.phone}</a>}
            <span>Ref {b.ref}</span>
          </div>
          {b.note && <p style={{ margin: '0 0 10px' }}>Note: {b.note}</p>}
          <div className="row">
            {b.status === 'pending' && <button className="b ok" onClick={() => setStatus(b, 'accepted')}><Ico d="m5 12.5 4.5 4.5L19 7.5" />Accept</button>}
            {b.status === 'pending' && <button className="b bad" onClick={() => setStatus(b, 'declined')}>Decline</button>}
            {b.status === 'accepted' && <button className="b bad" onClick={() => setStatus(b, 'cancelled')}>Cancel</button>}
            {(b.status === 'declined' || b.status === 'cancelled') && <button className="b" onClick={() => setStatus(b, 'pending')}>Undo</button>}
            <button className="b" onClick={() => setEdit({ ...b })}>Change</button>
            {b.phone && <a className="b wa" href={wa(b.phone, '')} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
          </div>
        </div>
      ))}

      {edit && (
        <Sheet onClose={() => setEdit(null)}>
          <h2 style={{ marginTop: 0 }}>{edit.id ? `Edit booking ${edit.ref}` : 'New booking'}</h2>
          <div className="row" style={{ marginBottom: 10 }}>
            {(['admin', 'agency', 'block'] as const).map((s) => (
              <button key={s} className="b sm" aria-pressed={(edit.source || 'admin') === s} onClick={() => setEdit({ ...edit, source: s, name: s === 'block' && !edit.name ? 'Blocked' : edit.name })}>
                {s === 'admin' ? 'Guest (phone/walk-in)' : s === 'agency' ? 'Agency group' : 'Block tables'}
              </button>
            ))}
            {edit.source === 'web' && <span className="pill src">From website</span>}
          </div>
          <div className="grid2">
            <label className="f">Date<input className="in" type="date" value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} /></label>
            <label className="f">Time<select className="in" value={edit.seating} onChange={(e) => setEdit({ ...edit, seating: e.target.value })}>{seatings.concat(seatings.includes(edit.seating) ? [] : [edit.seating]).map((s) => <option key={s}>{s}</option>)}</select></label>
            <label className="f">Guests<input className="in" type="number" min={1} max={300} value={edit.guests || ''} onChange={(e) => setEdit({ ...edit, guests: Number(e.target.value) })} /></label>
            <label className="f">Status<select className="in" value={edit.status || 'accepted'} onChange={(e) => setEdit({ ...edit, status: e.target.value as Booking['status'] })}>{['pending', 'accepted', 'declined', 'cancelled'].map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}</select></label>
            <label className="f">{edit.source === 'agency' ? 'Contact name' : 'Name'}<input className="in" value={edit.name || ''} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
            {edit.source === 'agency' && <label className="f">Agency<input className="in" value={edit.agency || ''} onChange={(e) => setEdit({ ...edit, agency: e.target.value })} /></label>}
            <label className="f">Phone<input className="in" type="tel" value={edit.phone || ''} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></label>
            <label className="f">Guest language<select className="in" value={edit.lang || 'en'} onChange={(e) => setEdit({ ...edit, lang: e.target.value })}>{[['en', 'English'], ['el', 'Greek'], ['ro', 'Romanian'], ['tr', 'Turkish']].map(([l, n]) => <option key={l} value={l}>{n}</option>)}</select></label>
          </div>
          <label className="f" style={{ margin: '10px 0' }}>Note<textarea className="in" value={edit.note || ''} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></label>
          <p className="muted" style={{ margin: '6px 0' }}>Tap tables to give them to this booking. Pick several to join tables for a big group. Grey tables are taken by other bookings at this time.</p>
          <TablePicker areas={areas} tables={tables} selected={edit.table_ids || []} busy={busyFor(edit)} onChange={(ids) => setEdit({ ...edit, table_ids: ids })} />
          <p className="muted">Selected: {(edit.table_ids || []).length ? `${labels(edit.table_ids || [])} · ${(edit.table_ids || []).reduce((n, id) => n + (tables.find((t) => t.id === id)?.seats || 0), 0)} seats` : 'none'}</p>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="b p" onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            <button className="b" onClick={() => setEdit(null)}>Close</button>
            {edit.id && <button className="b bad" style={{ marginLeft: 'auto' }} onClick={() => remove(edit as Booking)}>Delete</button>}
          </div>
          {areas.length === 0 && <p className="muted">No areas yet: add them in the Tables tab.</p>}
                  </Sheet>
      )}
    </>
  );
}
