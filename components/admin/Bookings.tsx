'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { type Area, type Booking, type DiningTable, type Settings } from '@/lib/types';
import { useAdmin, Sheet, athensToday, addDays, niceDate } from './ui';
import { TablePicker } from './TablePicker';
import { useT } from './i18n';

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
const REMIND: Record<string, (b: Booking, tables: string) => string> = {
  en: (b, t) => `Hello ${b.name}, a reminder of your table at Karas today at ${b.seating}, ${b.guests} guests${t ? `, table ${t}` : ''}. If your plans change, just reply here. See you by the sea!`,
  el: (b, t) => `Γεια σας ${b.name}, υπενθύμιση για το τραπέζι σας στον Καρά σήμερα στις ${b.seating}, ${b.guests} άτομα${t ? `, τραπέζι ${t}` : ''}. Αν αλλάξει κάτι, απαντήστε εδώ. Σας περιμένουμε!`,
  ro: (b, t) => `Bună ziua ${b.name}, vă reamintim de masa la Karas astăzi la ${b.seating}, ${b.guests} persoane${t ? `, masa ${t}` : ''}. Dacă se schimbă ceva, răspundeți aici. Vă așteptăm!`,
  tr: (b, t) => `Merhaba ${b.name}, bugün saat ${b.seating} için Karas'taki masanızı hatırlatırız, ${b.guests} kişi${t ? `, masa ${t}` : ''}. Planınız değişirse buradan yazın. Görüşmek üzere!`,
};
const wa = (phone: string | null, text: string) => (phone ? `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}` : '');

const STATUS: Record<string, string> = { pending: "Waiting", accepted: "Confirmed", declined: "Declined", cancelled: "Cancelled" };
const SOURCE: Record<string, string> = { admin: "Phone", agency: "Agency", block: "Blocked", web: "Website" };
const Ico = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>;

type Draft = Partial<Booking> & { date: string; seating: string };

export function Bookings({ areas, tables, settings, onPending, reload }: { areas: Area[]; tables: DiningTable[]; settings: Partial<Settings>; onPending: (n: number) => void; reload: () => Promise<void> }) {
  const L = useT();
  const { sb, toast } = useAdmin();
  const today = athensToday();
  const seatings = settings.booking?.seatings || ['19:00', '21:30'];
  const [date, setDate] = useState(today);
  const [seat, setSeat] = useState<string>('all');
  const [list, setList] = useState<Booking[]>([]);
  const [waiting, setWaiting] = useState<Booking[]>([]);
  const [edit, setEdit] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [q, setQ] = useState('');
  const [found, setFound] = useState<Booking[] | null>(null);
  const [dl, setDl] = useState(false);
  const year = today.slice(0, 4);
  const [dlFrom, setDlFrom] = useState(`${year}-01-01`);
  const [dlTo, setDlTo] = useState(`${year}-12-31`);
  const closedDays = settings.closed_days || [];
  const dayClosed = closedDays.includes(date);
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
    if (error) return toast(error.message.includes('duplicate') || error.message.includes('unique') ? L("That table is already taken for this time.") : error.message);
    toast(status === 'accepted' ? L("Accepted") : status === 'declined' ? L("Declined") : L("Updated"));
    load();
    const msg = status === 'accepted' ? (CONFIRM[b.lang] || CONFIRM.en)(b, labels(b.table_ids)) : status === 'declined' ? (DECLINE[b.lang] || DECLINE.en)(b) : '';
    if (msg && b.phone) window.open(wa(b.phone, msg), '_blank');
  }

  async function save() {
    if (!edit) return;
    if (!edit.name?.trim()) return toast(L("Add a name (or the agency)."));
    setSaving(true);
    const row = {
      date: edit.date, seating: edit.seating, guests: edit.guests || 2, name: edit.name.trim(), phone: edit.phone || null,
      note: edit.note || null, agency: edit.agency || null, source: edit.source || 'admin', status: edit.status || 'accepted',
      table_ids: edit.table_ids || [], lang: edit.lang || 'en',
    };
    const { error } = edit.id ? await sb.from('bookings').update(row).eq('id', edit.id) : await sb.from('bookings').insert(row);
    setSaving(false);
    if (error) return toast(error.message.includes('unique') || error.message.includes('duplicate') ? L("One of those tables is already taken for this time.") : error.message);
    toast(L("Saved"));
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

  async function toggleDay() {
    const next = dayClosed ? closedDays.filter((d) => d !== date) : [...closedDays.filter((d) => d >= today), date].sort();
    const { error } = await sb.from('settings').upsert({ key: 'closed_days', value: next, updated_at: new Date().toISOString() });
    if (error) return toast(error.message);
    toast(dayClosed ? L("Online booking is open again for this day") : L("This day is closed for online booking"));
    reload();
  }

  async function search(e?: React.FormEvent) {
    e?.preventDefault();
    if (q.trim().length < 2) return setFound(null);
    const r = await fetch(`/api/admin/search?q=${encodeURIComponent(q.trim())}`, { cache: 'no-store' }).then((x) => x.json()).catch(() => null);
    setFound(r?.rows || []);
  }

  const shown = list.filter((b) => seat === 'all' || b.seating === seat);
  const live = shown.filter((b) => b.status === 'pending' || b.status === 'accepted');
  const guests = live.reduce((n, b) => n + b.guests, 0);
  const busyFor = (d: Draft) => new Set(list.concat(waiting).filter((b) => b.id !== d.id && b.date === d.date && b.seating === d.seating && (b.status === 'pending' || b.status === 'accepted')).flatMap((b) => b.table_ids));

  const card = (b: Booking) => (
        <div key={b.id} className={`card bk ${b.status}`}>
          <div className="row">
            <h3>{b.seating}, {b.name}</h3>
            <span className={`pill ${b.status}`}>{L(STATUS[b.status])}</span>
            {b.source !== 'web' && <span className="pill src">{L(SOURCE[b.source] || b.source)}{b.agency ? `: ${b.agency}` : ''}</span>}
          </div>
          <div className="meta">
            <span>{b.guests} {b.guests === 1 ? L('guest') : L('guests')}</span>
            <span>{L("Table:")} {b.table_ids.length ? labels(b.table_ids) : 'not set yet'}</span>
            {b.phone && <a href={`tel:${b.phone}`}>{L("Call")} {b.phone}</a>}
            <span>{L("Ref")} {b.ref}</span>
          </div>
          {b.note && <p style={{ margin: '0 0 10px' }}>{L("Note:")} {b.note}</p>}
          <div className="row">
            {b.status === 'pending' && <button className="b ok" onClick={() => setStatus(b, 'accepted')}><Ico d="m5 12.5 4.5 4.5L19 7.5" />{L("Accept")}</button>}
            {b.status === 'pending' && <button className="b bad" onClick={() => setStatus(b, 'declined')}>{L("Decline")}</button>}
            {b.status === 'accepted' && <button className="b bad" onClick={() => setStatus(b, 'cancelled')}>{L("Cancel")}</button>}
            {b.status === 'accepted' && b.phone && b.date === today && (
              <a className="b wa" href={wa(b.phone, (REMIND[b.lang] || REMIND.en)(b, labels(b.table_ids)))} target="_blank" rel="noopener noreferrer">{L('Send reminder')}</a>
            )}
            {(b.status === 'declined' || b.status === 'cancelled') && <button className="b" onClick={() => setStatus(b, 'pending')}>{L("Undo")}</button>}
            <button className="b" onClick={() => setEdit({ ...b })}>{L("Change")}</button>
            {b.phone && <a className="b wa" href={wa(b.phone, '')} target="_blank" rel="noopener noreferrer">{L("WhatsApp")}</a>}
          </div>
        </div>
  );

  return (
    <>
      {waiting.length > 0 && (
        <div className="card warnbox">
          <h2>{L("New requests")} ({waiting.length})</h2>
          <p className="muted" style={{ marginTop: 0 }}>{L("Accept or decline. WhatsApp then opens with the answer already written for the guest, so you only press send.")}</p>
          <div className="lst">
            {waiting.slice(0, 20).map((b) => (
              <div className="req" key={b.id}>
                <div className="who">{b.name}</div>
                <div className="meta" style={{ margin: 0 }}>
                  <span>{niceDate(b.date)}, {b.seating}</span>
                  <span>{b.guests} {b.guests === 1 ? L('guest') : L('guests')}</span>
                  <span>{L("Table:")} {b.table_ids.length ? labels(b.table_ids) : 'any'}</span>
                </div>
                {b.note && <p style={{ margin: 0 }}>{L("Note:")} {b.note}</p>}
                <div className="row">
                  <button className="b ok" onClick={() => setStatus(b, 'accepted')}><Ico d="m5 12.5 4.5 4.5L19 7.5" />{L("Accept")}</button>
                  <button className="b bad" onClick={() => setStatus(b, 'declined')}>{L("Decline")}</button>
                  <button className="b" onClick={() => setEdit({ ...b })}>{L("Change table")}</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <button className="b p big" style={{ marginBottom: 12 }} onClick={() => setEdit({ date, seating: seatings[0], guests: 2, source: 'admin', status: 'accepted', table_ids: [] })}>
        <Ico d="M12 5v14M5 12h14" />{L("Add a booking")}
      </button>

      <form className="card" onSubmit={search} style={{ display: 'grid', gap: 8 }}>
        <label className="f">{L("Find a guest (name, phone or reference)")}
          <span className="row" style={{ flexWrap: 'nowrap' }}>
            <input className="in" type="search" value={q} onChange={(e) => { setQ(e.target.value); if (!e.target.value) setFound(null); }} placeholder={L("Maria, 6948..., 9D780C")} />
            <button className="b p">{L("Search")}</button>
          </span>
        </label>
      </form>
      {found && (
        <div className="card">
          <div className="row"><h2 style={{ margin: 0 }}>{L("Found:")} {found.length}</h2><button className="b sm" style={{ marginLeft: 'auto' }} onClick={() => { setFound(null); setQ(''); }}>{L("Close")}</button></div>
          {found.length === 0 && <p className="muted">{L("No booking matches.")}</p>}
          {found.map((b) => (
            <div key={b.id} className="lrow" style={{ marginTop: 8 }}>
              <span className="grow"><b>{b.name}</b>{b.agency ? ` (${b.agency})` : ''}<br /><span className="muted">{niceDate(b.date)}, {b.seating}, {b.guests} {b.guests === 1 ? L('guest') : L('guests')}, {L(STATUS[b.status])}</span></span>
              <button className="b sm" onClick={() => { setDate(b.date); setFound(null); }}>{L("Open day")}</button>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <div className="daybar">
          <button className="b" onClick={() => setDate(addDays(date, -1))} aria-label={L("Previous day")}><Ico d="m15 5-7 7 7 7" /></button>
          <div className="day">{date === today ? L("Today") : niceDate(date)}<small>{live.length} bookings, {guests} guests</small></div>
          <button className="b" onClick={() => setDate(addDays(date, 1))} aria-label={L("Next day")}><Ico d="m9 5 7 7-7 7" /></button>
        </div>
        <div className="toolrow">
          <button className="b" onClick={() => window.print()}>{L("Print this day's list")}</button>
          <button className="b" onClick={() => setDl((v) => !v)}>{L("Download as spreadsheet")}</button>
          <button className={`b ${dayClosed ? 'ok' : 'bad'}`} onClick={toggleDay}>{dayClosed ? L("Open this day again") : L("Close this day")}</button>
        </div>
        {dayClosed && <p className="dayclosed">{L("This day is closed: guests cannot request a table online.")}</p>}
        {dl && (
          <div className="grid2" style={{ margin: '10px 0' }}>
            <label className="f">{L("From")}<input className="in" type="date" value={dlFrom} onChange={(e) => setDlFrom(e.target.value)} /></label>
            <label className="f">{L("To")}<input className="in" type="date" value={dlTo} onChange={(e) => setDlTo(e.target.value)} /></label>
            <a className="b p" href={`/api/admin/export?from=${dlFrom}&to=${dlTo}`} download>{L("Download file")}</a>
          </div>
        )}
        <div className="row" style={{ marginTop: 10 }}>
          {['all', ...seatings].map((s) => <button key={s} className="b sm" aria-pressed={seat === s} onClick={() => setSeat(s)}>{s === 'all' ? L("All times") : s}</button>)}
          <span style={{ flex: 1 }} />
          {date !== today && <button className="b sm" onClick={() => setDate(today)}>{L("Back to today")}</button>}
          <label className="b sm" style={{ position: 'relative' }}>{L("Pick a date")}
            <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} aria-label={L("Pick a date")} />
          </label>
        </div>
      </div>

      {shown.length === 0 && <p className="muted" style={{ textAlign: 'center', padding: 24 }}>{L("No bookings for this day yet.")}</p>}
      {shown.map(card)}

      <div className="printable print-only">
        <h1>Karas: {niceDate(date)}</h1>
        {seatings.map((st) => {
          const rows = list.filter((b) => b.seating === st && (b.status === 'accepted' || b.status === 'pending'));
          return (
            <section key={st}>
              <h2>{st} ({rows.reduce((n, b) => n + b.guests, 0)} guests)</h2>
              <table>
                <thead><tr><th>{L("Table")}</th><th>{L("Name")}</th><th>{L("Guests")}</th><th>{L("Phone")}</th><th>{L("Note")}</th><th>{L("Status")}</th></tr></thead>
                <tbody>{rows.map((b) => <tr key={b.id}><td>{labels(b.table_ids) || '-'}</td><td>{b.name}{b.agency ? ` (${b.agency})` : ''}</td><td>{b.guests}</td><td>{b.phone || ''}</td><td>{b.note || ''}</td><td>{L(STATUS[b.status])}</td></tr>)}</tbody>
              </table>
            </section>
          );
        })}
      </div>

      {edit && (
        <Sheet onClose={() => setEdit(null)}>
          <h2 style={{ marginTop: 0 }}>{edit.id ? `Edit booking ${edit.ref}` : L("New booking")}</h2>
          <div className="row" style={{ marginBottom: 10 }}>
            {(['admin', 'agency', 'block'] as const).map((s) => (
              <button key={s} className="b sm" aria-pressed={(edit.source || 'admin') === s} onClick={() => setEdit({ ...edit, source: s, name: s === 'block' && !edit.name ? L("Blocked") : edit.name })}>
                {s === 'admin' ? 'Guest (phone/walk-in)' : s === 'agency' ? 'Agency group' : 'Block tables'}
              </button>
            ))}
            {edit.source === 'web' && <span className="pill src">{L("From website")}</span>}
          </div>
          <div className="grid2">
            <label className="f">{L("Date")}<input className="in" type="date" value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} /></label>
            <label className="f">{L("Time")}<select className="in" value={edit.seating} onChange={(e) => setEdit({ ...edit, seating: e.target.value })}>{seatings.concat(seatings.includes(edit.seating) ? [] : [edit.seating]).map((s) => <option key={s}>{s}</option>)}</select></label>
            <label className="f">{L("Guests")}<input className="in" type="number" min={1} max={300} value={edit.guests || ''} onChange={(e) => setEdit({ ...edit, guests: Number(e.target.value) })} /></label>
            <label className="f">{L("Status")}<select className="in" value={edit.status || 'accepted'} onChange={(e) => setEdit({ ...edit, status: e.target.value as Booking['status'] })}>{['pending', 'accepted', 'declined', 'cancelled'].map((s) => <option key={s} value={s}>{L(STATUS[s])}</option>)}</select></label>
            <label className="f">{edit.source === 'agency' ? L("Contact name") : L("Name")}<input className="in" value={edit.name || ''} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
            {edit.source === 'agency' && <label className="f">{L("Agency")}<input className="in" value={edit.agency || ''} onChange={(e) => setEdit({ ...edit, agency: e.target.value })} /></label>}
            <label className="f">{L("Phone")}<input className="in" type="tel" value={edit.phone || ''} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></label>
            <label className="f">{L("Guest language")}<select className="in" value={edit.lang || 'en'} onChange={(e) => setEdit({ ...edit, lang: e.target.value })}>{[['en', 'English'], ['el', 'Greek'], ['ro', 'Romanian'], ['tr', 'Turkish']].map(([l, n]) => <option key={l} value={l}>{n}</option>)}</select></label>
          </div>
          <label className="f" style={{ margin: '10px 0' }}>{L("Note")}<textarea className="in" value={edit.note || ''} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></label>
          <p className="muted" style={{ margin: '6px 0' }}>{L("Tap tables to give them to this booking. Pick several to join tables for a big group. Grey tables are taken by other bookings at this time.")}</p>
          <TablePicker areas={areas} tables={tables} selected={edit.table_ids || []} busy={busyFor(edit)} onChange={(ids) => setEdit({ ...edit, table_ids: ids })} />
          <p className="muted">{L("Selected:")} {(edit.table_ids || []).length ? `${labels(edit.table_ids || [])} · ${(edit.table_ids || []).reduce((n, id) => n + (tables.find((t) => t.id === id)?.seats || 0), 0)} seats` : 'none'}</p>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="b p" onClick={save} disabled={saving}>{saving ? L("Saving...") : L("Save")}</button>
            <button className="b" onClick={() => setEdit(null)}>{L("Close")}</button>
            {edit.id && <button className="b bad" style={{ marginLeft: 'auto' }} onClick={() => remove(edit as Booking)}>{L("Delete")}</button>}
          </div>
          {areas.length === 0 && <p className="muted">{L("No areas yet: add them in the Tables tab.")}</p>}
                  </Sheet>
      )}
    </>
  );
}
