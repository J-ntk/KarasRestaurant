'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { tr, type Area, type DiningTable, type Lang, type Settings } from '@/lib/types';
import { DICT, LOCALE, fill } from '@/lib/i18n';
import { FloorPlan } from './FloorPlan';
import { Icon } from '../icons';

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function Booking({ lang, areas, tables, settings, live }: { lang: Lang; areas: Area[]; tables: DiningTable[]; settings: Settings; live: boolean }) {
  const t = DICT[lang].book;
  const cfg = settings.booking;
  const days = useMemo(() => {
    const now = new Date();
    return Array.from({ length: Math.min(45, cfg.max_days_ahead || 45) }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i));
  }, [cfg.max_days_ahead]);

  const [day, setDay] = useState(0);
  const [seating, setSeating] = useState(cfg.seatings[0] || '20:00');
  const [guests, setGuests] = useState(2);
  const [areaId, setAreaId] = useState(areas[0]?.id || '');
  const [tableId, setTableId] = useState<string | null>(null);
  const [noPref, setNoPref] = useState(false);
  const [taken, setTaken] = useState<Set<string>>(new Set());
  const [loadingPlan, setLoadingPlan] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [hp, setHp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ ref: string; wa: string } | null>(null);
  const reqId = useRef(0);

  const date = ymd(days[day]);

  // Which tables are already held for this evening and time.
  useEffect(() => {
    if (!live) { setTaken(new Set()); return; }
    const id = ++reqId.current;
    setLoadingPlan(true);
    fetch(`/api/availability?date=${date}&seating=${encodeURIComponent(seating)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { taken?: string[] } | null) => {
        if (id !== reqId.current) return;
        setLoadingPlan(false);
        if (j?.taken) setTaken(new Set(j.taken.map(String)));
      })
      .catch(() => { if (id === reqId.current) setLoadingPlan(false); });
  }, [date, seating, live]);

  const fits = (tb: DiningTable) => tb.seats >= guests && tb.seats <= Math.max(guests + 4, guests * 2);
  const freeFitting = tables.filter((tb) => !taken.has(tb.id) && fits(tb));
  const tooBig = guests > cfg.max_party_online || freeFitting.length === 0;

  useEffect(() => {
    // Drop a choice that no longer works after the guests, date or time changed.
    if (tableId) {
      const tb = tables.find((x) => x.id === tableId);
      if (!tb || taken.has(tb.id) || !fits(tb)) setTableId(null);
    }
    if (tooBig) setNoPref(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guests, taken, tooBig]);

  const selected = tables.find((x) => x.id === tableId) || null;
  const selectedArea = selected ? areas.find((a) => a.id === selected.area_id) : null;
  const isLive = (d: Date) => settings.live.enabled && settings.live.days.includes(d.getDay());
  const dateLabel = days[day].toLocaleDateString(LOCALE[lang], { weekday: 'long', day: 'numeric', month: 'long' });

  const waText = (ref: string) => [
    t.waIntro,
    `${t.waRef}: ${ref}`,
    `${t.waDate}: ${dateLabel}`,
    `${t.waTime}: ${seating}`,
    `${t.waGuests}: ${guests}`,
    `${t.waTable}: ${selected ? selected.label : t.waAny}${selectedArea ? ` (${tr(selectedArea.name, lang)})` : ''}`,
    `${t.waName}: ${name.trim()}${phone.trim() ? `, ${phone.trim()}` : ''}`,
    note.trim() ? `${t.waNote}: ${note.trim()}` : '',
  ].filter(Boolean).join('\n');
  const waUrl = (ref: string) => `https://wa.me/${cfg.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(waText(ref))}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (hp) return; // bots fill the hidden field
    if (!name.trim()) return setError(t.errors.name_required);
    if (phone.replace(/\D/g, '').length < 6) return setError(t.errors.phone_required);
    if (!selected && !noPref) return setError(t.pick);
    // Open the WhatsApp window now, while we still have the tap, then point it at the message.
    const win = window.open('', '_blank');
    setBusy(true);
    let ref = Math.random().toString(36).slice(2, 8).toUpperCase();
    if (live) {
      let code = 'generic';
      try {
        const r = await fetch('/api/book', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ date, seating, guests, name: name.trim(), phone: phone.trim(), note: note.trim(), table_id: noPref ? null : tableId, lang }),
        });
        const j = (await r.json().catch(() => ({}))) as { ref?: string; error?: string };
        if (r.ok && j.ref) { ref = String(j.ref); code = ''; } else code = j.error && j.error in t.errors ? j.error : 'generic';
      } catch { code = 'generic'; }
      if (code) {
        win?.close();
        setBusy(false);
        setError(t.errors[code]);
        if (code === 'table_taken') { setTableId(null); setTaken((s) => new Set([...s, tableId || ''])); }
        return;
      }
    }
    const url = waUrl(ref);
    if (win) win.location.href = url; else window.location.href = url;
    setBusy(false);
    setDone({ ref, wa: url });
  }

  if (!cfg.enabled) {
    return (
      <section className="sec" id="book"><div className="wrap"><div className="sec-head"><h2>{t.title}</h2><p>{t.closed}</p></div>
        <a className="btn btn-wa" href={`https://wa.me/${cfg.whatsapp.replace(/\D/g, '')}`}><Icon.wa /> WhatsApp</a></div></section>
    );
  }

  return (
    <section className="sec" id="book">
      <div className="wrap">
        <div className="sec-head">
          <h2 data-reveal>{t.title}</h2>
          <p data-reveal>{t.sub}</p>
        </div>
        {done ? (
          <div className="panel done" aria-live="polite">
            <div className="tick">✓</div>
            <h3 style={{ fontSize: 34 }}>{t.doneTitle}</h3>
            <p className="ref">{done.ref}</p>
            <p style={{ color: 'var(--muted)', maxWidth: '52ch', margin: '8px auto 18px' }}>{fill(t.doneText, { ref: done.ref })}</p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <a className="btn btn-wa" href={done.wa} target="_blank" rel="noopener noreferrer"><Icon.wa /> {t.openWa}</a>
              <button className="btn btn-ghost" onClick={() => { setDone(null); setTableId(null); setNote(''); }}>{t.another}</button>
            </div>
          </div>
        ) : (
          <form className="book-grid" onSubmit={submit} noValidate>
            <div className="panel">
              <div className="fld">
                <span>{t.date}</span>
                <div className="days">
                  {days.map((d, i) => (
                    <button type="button" key={i} aria-pressed={day === i} onClick={() => setDay(i)} aria-label={d.toLocaleDateString(LOCALE[lang], { weekday: 'long', day: 'numeric', month: 'long' })}>
                      <small>{d.toLocaleDateString(LOCALE[lang], { weekday: 'short' })}</small>
                      <b>{d.getDate()}</b>
                      {isLive(d) ? <i>♪ {t.liveNight}</i> : <small>{d.toLocaleDateString(LOCALE[lang], { month: 'short' })}</small>}
                    </button>
                  ))}
                </div>
              </div>
              <div className="row2">
                <div className="fld">
                  <span>{t.seating}</span>
                  <div className="opts">
                    {cfg.seatings.map((s) => <button type="button" key={s} aria-pressed={seating === s} onClick={() => setSeating(s)}>{s}</button>)}
                  </div>
                </div>
                <div className="fld">
                  <span>{t.guests}</span>
                  <div className="stepper">
                    <button type="button" aria-label="−" onClick={() => setGuests((g) => Math.max(1, g - 1))}>−</button>
                    <output aria-live="polite">{guests}</output>
                    <button type="button" aria-label="+" onClick={() => setGuests((g) => Math.min(200, g + 1))}>+</button>
                  </div>
                </div>
              </div>
              <div className="fld">
                <span>{t.pick}</span>
                <div className="area-tabs opts">
                  {areas.map((a) => <button type="button" key={a.id} aria-pressed={areaId === a.id} onClick={() => setAreaId(a.id)}>{tr(a.name, lang)}</button>)}
                </div>
                {areas.filter((a) => a.id === areaId).map((a) => (
                  <FloorPlan key={a.id} area={a} tables={tables.filter((tb) => tb.area_id === a.id)} lang={lang}
                    state={(tb) => (tb.id === tableId ? 'sel' : taken.has(tb.id) ? 'taken' : fits(tb) ? 'free' : 'small')}
                    onPick={(tb) => { setTableId(tb.id); setNoPref(false); }} busy={loadingPlan} />
                ))}
                <div className="legend"><span><i />{t.free}</span><span><i className="t" />{t.taken}</span><span><i className="s" />{t.selected}</span></div>
                <label className="notable">
                  <input type="checkbox" checked={noPref} onChange={(e) => { setNoPref(e.target.checked); if (e.target.checked) setTableId(null); }} disabled={tooBig} />
                  {t.noTable}
                </label>
                {tooBig && <p className="hint">{t.bigGroup}</p>}
              </div>
            </div>
            <div className="panel" style={{ position: 'sticky', top: 90 }}>
              <div className="summary" aria-live="polite">
                <b>{dateLabel}</b>
                {seating} · {guests} {t.guests.toLowerCase()} · {selected ? `${t.waTable} ${selected.label}${selectedArea ? `, ${tr(selectedArea.name, lang)}` : ''}` : noPref ? t.noTable : t.pick}
                {isLive(days[day]) && <div style={{ color: 'var(--bloom)', fontWeight: 700, marginTop: 4 }}>♪ {t.liveNight} · {settings.live.time}</div>}
              </div>
              <div className="fld"><label htmlFor="bk-name">{t.name}</label><input id="bk-name" className="inp" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} required /></div>
              <div className="fld"><label htmlFor="bk-phone">{t.phone}</label><input id="bk-phone" className="inp" value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" autoComplete="tel" inputMode="tel" maxLength={30} required /></div>
              <div className="fld"><label htmlFor="bk-note">{t.note}</label><textarea id="bk-note" className="inp" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t.notePh} maxLength={500} /></div>
              <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={hp} onChange={(e) => setHp(e.target.value)} name="website" />
              <button className="btn btn-wa" style={{ width: '100%' }} disabled={busy}><Icon.wa /> {busy ? t.sending : t.send}</button>
              {error && <p className="err" role="alert">{error}</p>}
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
