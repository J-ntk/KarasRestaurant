'use client';
import { useState } from 'react';
import { tr, type Area, type DiningTable } from '@/lib/types';
import { PlanSvg } from './PlanSvg';

export function TablePicker({ areas, tables, selected, busy, onChange }: { areas: Area[]; tables: DiningTable[]; selected: string[]; busy: Set<string>; onChange: (ids: string[]) => void }) {
  const first = tables.find((t) => selected.includes(t.id))?.area_id || areas[0]?.id;
  const [areaId, setAreaId] = useState(first);
  const area = areas.find((a) => a.id === areaId);
  const toggle = (t: DiningTable) => {
    if (busy.has(t.id) && !selected.includes(t.id)) return;
    onChange(selected.includes(t.id) ? selected.filter((x) => x !== t.id) : [...selected, t.id]);
  };
  return (
    <div>
      <div className="row" style={{ marginBottom: 8 }}>
        {areas.map((a) => {
          const n = tables.filter((t) => t.area_id === a.id && selected.includes(t.id)).length;
          return <button key={a.id} className="b sm" aria-pressed={a.id === areaId} onClick={() => setAreaId(a.id)}>{tr(a.name, 'en')}{n ? ` (${n})` : ''}</button>;
        })}
      </div>
      {area && (
        <div className="plan-ed">
          <PlanSvg area={area} tables={tables.filter((t) => t.area_id === area.id)}
            cls={(t) => (selected.includes(t.id) ? 'on' : busy.has(t.id) ? 'busy' : !t.active ? 'off' : '')}
            onDown={(e, t) => { e.preventDefault(); toggle(t); }} />
        </div>
      )}
    </div>
  );
}
