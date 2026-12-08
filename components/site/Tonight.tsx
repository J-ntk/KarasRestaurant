'use client';
import { useEffect, useState } from 'react';
import type { DiningTable, Lang, Settings } from '@/lib/types';
import { DICT, fill } from '@/lib/i18n';
import { Icon } from '../icons';

const athens = () => {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Athens', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short' }).formatToParts(new Date());
  const g = (t: string) => p.find((x) => x.type === t)?.value || '';
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(g('weekday'));
  return { date: `${g('year')}-${g('month')}-${g('day')}`, time: `${g('hour').replace('24', '00')}:${g('minute')}`, wd };
};

/** "Tonight at Karas": live music tonight, opening hours today and how many tables are still free. */
export function Tonight({ lang, settings, tables, live }: { lang: Lang; settings: Settings; tables: DiningTable[]; live: boolean }) {
  const t = DICT[lang].x;
  const [now, setNow] = useState<ReturnType<typeof athens> | null>(null);
  const [free, setFree] = useState<Record<string, number>>({});

  useEffect(() => { setNow(athens()); }, []);
  const closedToday = !!now && (settings.closed_days || []).includes(now.date);
  const seatings = now ? settings.booking.seatings.filter((s) => s > now.time) : [];

  useEffect(() => {
    if (!now || !live || !settings.booking.enabled || closedToday || !tables.length) return;
    const online = tables;
    settings.booking.seatings.filter((s) => s > now.time).forEach((s) => {
      fetch(`/api/availability?date=${now.date}&seating=${encodeURIComponent(s)}`, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((j: { taken?: string[] } | null) => {
          if (!j?.taken) return;
          const taken = new Set(j.taken.map(String));
          setFree((f) => ({ ...f, [s]: online.filter((x) => !taken.has(x.id)).length }));
        })
        .catch(() => {});
    });
  }, [now, live, closedToday, settings.booking, tables]);

  if (!now || settings.season?.closed) return null;
  const h = settings.hours;
  const items: React.ReactNode[] = [];
  if (h && h.open && h.close) {
    items.push(h.days.includes(now.wd) && !closedToday ? fill(t.openToday, { open: h.open, close: h.close }) : t.closedToday);
  } else if (closedToday) items.push(t.closedToday);
  if (settings.live.enabled && settings.live.days.includes(now.wd) && !closedToday) {
    items.push(<><Icon.note /> {fill(t.liveTonight, { time: settings.live.time })}</>);
  }
  for (const s of seatings) {
    if (free[s] === undefined) continue;
    items.push(free[s] > 0 ? fill(t.freeAt, { n: free[s], time: s }) : fill(t.fullAt, { time: s }));
  }
  if (!items.length) return null;

  return (
    <div className="tonight" data-reveal>
      <div className="wrap tonight-in">
        <b className="tn-title"><span className="tn-dot" aria-hidden="true" />{t.tonight}</b>
        <ul>{items.map((x, i) => <li key={i}>{x}</li>)}</ul>
        {!closedToday && settings.booking.enabled && <a className="btn btn-sea" href="#book">{t.bookNow}</a>}
      </div>
    </div>
  );
}
