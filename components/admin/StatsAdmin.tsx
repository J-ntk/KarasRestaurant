'use client';
import { useEffect, useState } from 'react';
import { athensToday, addDays } from './ui';
import { useAdminLang, useT } from './i18n';

type KV = { k: string | number; n: number; g?: number };
type Stats = { totals: { bookings: number; guests: number; avg_group: number }; status: { status: string; n: number }[]; months: KV[]; weekdays: KV[]; seatings: KV[]; sources: KV[]; tables: KV[]; days: KV[] };

const DAYS_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAYS_EL = ['Δευ', 'Τρί', 'Τετ', 'Πέμ', 'Παρ', 'Σάβ', 'Κυρ'];

function Bars({ rows, label, value = (r) => r.n, unit }: { rows: KV[]; label: (r: KV) => string; value?: (r: KV) => number; unit: string }) {
  const max = Math.max(1, ...rows.map(value));
  const top = Math.max(...rows.map(value));
  if (!rows.length) return <p className="muted">-</p>;
  return (
    <div className="bars">
      {rows.map((r) => (
        <div className={`br ${value(r) === top ? 'top' : ''}`} key={String(r.k)}>
          <span>{label(r)}</span>
          <i><b style={{ width: `${(value(r) / max) * 100}%` }} /></i>
          <span>{value(r)} {unit}</span>
        </div>
      ))}
    </div>
  );
}

/** Numbers for Fatih: how busy, which days, which times, where bookings come from. */
export function StatsAdmin() {
  const t = useT();
  const { lang } = useAdminLang();
  const today = athensToday();
  const year = today.slice(0, 4);
  const ranges: [string, string, string][] = [
    ['season', `${year}-01-01`, `${year}-12-31`],
    ['30', addDays(today, -30), today],
    ['last', `${Number(year) - 1}-01-01`, `${Number(year) - 1}-12-31`],
    ['all', '2000-01-01', '2100-01-01'],
  ];
  const [range, setRange] = useState('season');
  const [s, setS] = useState<Stats | null>(null);
  const [err, setErr] = useState(false);
  const r = ranges.find((x) => x[0] === range)!;
  const [from, to] = [r[1], r[2]];

  useEffect(() => {
    setS(null);
    fetch(`/api/admin/stats?from=${from}&to=${to}`, { cache: 'no-store' })
      .then((x) => (x.ok ? x.json() : Promise.reject()))
      .then((j) => { setS(j); setErr(false); })
      .catch(() => setErr(true));
  }, [from, to]);

  const rangeName: Record<string, string> = { season: t('This year ({y})', { y: year }), '30': t('Last 30 days'), last: t('Last year ({y})', { y: Number(year) - 1 }), all: t('All time') };
  const monthName = (k: string) => new Date(`${k}-15T12:00:00`).toLocaleDateString(lang === 'el' ? 'el-GR' : 'en-GB', { month: 'short', year: '2-digit' });
  const dayName = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString(lang === 'el' ? 'el-GR' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const SRC: Record<string, string> = { web: t('Website'), admin: t('Phone or walk-in'), agency: t('Agency') };
  const st = Object.fromEntries((s?.status || []).map((x) => [x.status, x.n]));
  const answered = (st.accepted || 0) + (st.declined || 0);

  return (
    <>
      <div className="row" style={{ marginBottom: 12 }}>
        {ranges.map(([id]) => <button key={id} className="b sm" aria-pressed={range === id} onClick={() => setRange(id)}>{rangeName[id]}</button>)}
      </div>
      {err && <p className="err">{t('Could not load the numbers. Try again in a minute.')}</p>}
      {!s && !err && <p className="muted">{t('Loading...')}</p>}
      {s && (
        <>
          <div className="kpis">
            <div className="kpi"><b>{s.totals.bookings}</b><span>{t('confirmed bookings')}</span></div>
            <div className="kpi"><b>{s.totals.guests}</b><span>{t('guests')}</span></div>
            <div className="kpi"><b>{s.totals.avg_group || 0}</b><span>{t('guests per booking')}</span></div>
            <div className="kpi"><b>{answered ? Math.round(((st.accepted || 0) / answered) * 100) : 0}%</b><span>{t('requests accepted')}</span></div>
          </div>
          <div className="card"><h2>{t('Busiest days of the week')}</h2>
            <Bars rows={s.weekdays} label={(x) => (lang === 'el' ? DAYS_EL : DAYS_EN)[Number(x.k) - 1]} value={(x) => x.g || 0} unit={t('guests')} /></div>
          <div className="card"><h2>{t('Bookings per month')}</h2>
            <Bars rows={s.months} label={(x) => monthName(String(x.k))} unit={t('bookings')} /></div>
          <div className="card"><h2>{t('Busiest evenings')}</h2>
            <Bars rows={s.days} label={(x) => dayName(String(x.k))} value={(x) => x.g || 0} unit={t('guests')} /></div>
          <div className="card"><h2>{t('Times')}</h2>
            <Bars rows={s.seatings} label={(x) => String(x.k)} unit={t('bookings')} /></div>
          <div className="card"><h2>{t('Where bookings come from')}</h2>
            <Bars rows={s.sources} label={(x) => SRC[String(x.k)] || String(x.k)} unit={t('bookings')} /></div>
          <div className="card"><h2>{t('Most booked tables')}</h2>
            <Bars rows={s.tables} label={(x) => String(x.k)} unit={t('times')} /></div>
          <div className="card"><h2>{t('Requests')}</h2>
            <p style={{ margin: 0 }}>{t('Waiting')}: <b>{st.pending || 0}</b> &nbsp; {t('Confirmed')}: <b>{st.accepted || 0}</b> &nbsp; {t('Declined')}: <b>{st.declined || 0}</b> &nbsp; {t('Cancelled')}: <b>{st.cancelled || 0}</b></p>
          </div>
        </>
      )}
    </>
  );
}
