'use client';
import { tr, type Area, type DiningTable, type Lang } from '@/lib/types';
import { DICT } from '@/lib/i18n';

export type TableState = 'free' | 'taken' | 'small' | 'sel';

/** Read-only floor plan for guests. Tables are drawn where Fatih placed them in the admin. */
export function FloorPlan({ area, tables, state, onPick, lang, busy }: {
  area: Area; tables: DiningTable[]; state: (t: DiningTable) => TableState; onPick: (t: DiningTable) => void; lang: Lang; busy?: boolean;
}) {
  const t = DICT[lang].book;
  const label = (tb: DiningTable, s: TableState) => `${tb.label}, ${tb.seats} · ${s === 'free' ? t.free : s === 'taken' ? t.taken : s === 'sel' ? t.selected : t.small}`;
  return (
    <div className="plan" data-lenis-prevent-touch style={{ opacity: busy ? 0.6 : 1 }} aria-busy={busy}>
      <svg viewBox={`0 0 ${area.width} ${area.height}`} role="group" aria-label={tr(area.name, lang)}>
        <defs>
          <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.4" fill="#cfdde8" /></pattern>
        </defs>
        <rect width={area.width} height={area.height} fill="url(#dots)" />
        {tables.map((tb, idx) => {
          const s = state(tb);
          const can = s === 'free' || s === 'sel';
          const cx = tb.x + tb.w / 2, cy = tb.y + tb.h / 2;
          return (
            <g key={tb.id} className={`tbl ${s}`} style={{ ['--i' as string]: Math.min(idx, 20) }} transform={tb.rotation ? `rotate(${tb.rotation} ${cx} ${cy})` : undefined}
              role="button" tabIndex={can ? 0 : -1} aria-pressed={s === 'sel'} aria-disabled={!can} aria-label={label(tb, s)}
              onClick={() => can && onPick(tb)} onKeyDown={(e) => { if (can && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onPick(tb); } }}>
              <title>{label(tb, s)}</title>
              {tb.shape === 'round'
                ? <circle cx={cx} cy={cy} r={Math.min(tb.w, tb.h) / 2} />
                : <rect x={tb.x} y={tb.y} width={tb.w} height={tb.h} rx="12" />}
              <text x={cx} y={cy - 2} textAnchor="middle">{tb.label}</text>
              <text className="seats" x={cx} y={cy + 17} textAnchor="middle">{tb.seats} ●</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
