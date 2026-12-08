'use client';
import type { Area, DiningTable } from '@/lib/types';

/** Shared drawing of one area's tables for the admin. */
export function PlanSvg({ area, tables, cls, onDown, svgRef }: {
  area: Area; tables: DiningTable[]; cls: (t: DiningTable) => string;
  onDown?: (e: React.PointerEvent, t: DiningTable) => void; svgRef?: React.Ref<SVGSVGElement>;
}) {
  return (
    <svg ref={svgRef} viewBox={`0 0 ${area.width} ${area.height}`}>
      <defs><pattern id="g" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1.2" fill="#c9d9e6" /></pattern></defs>
      <rect width={area.width} height={area.height} fill="url(#g)" />
      {tables.map((t) => {
        const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
        return (
          <g key={t.id} className={`t ${cls(t)}`} transform={t.rotation ? `rotate(${t.rotation} ${cx} ${cy})` : undefined} onPointerDown={onDown ? (e) => onDown(e, t) : undefined}>
            {t.shape === 'round' ? <circle cx={cx} cy={cy} r={Math.min(t.w, t.h) / 2} /> : <rect x={t.x} y={t.y} width={t.w} height={t.h} rx="12" />}
            <text x={cx} y={cy - 2} textAnchor="middle">{t.label}</text>
            <text className="s" x={cx} y={cy + 17} textAnchor="middle">{t.seats} seats</text>
          </g>
        );
      })}
    </svg>
  );
}
