'use client';
import { useT } from './i18n';
import { useEffect, useRef, useState } from 'react';
import { tr, type Area, type DiningTable, type L10n } from '@/lib/types';
import { useAdmin, L10nFields, Sheet } from './ui';
import { PlanSvg } from './PlanSvg';

const snap = (v: number) => Math.round(v / 10) * 10;

export function FloorEditor({ areas, tables, reload }: { areas: Area[]; tables: DiningTable[]; reload: () => Promise<void> }) {
  const L = useT();
  const { sb, toast } = useAdmin();
  const [areaId, setAreaId] = useState(areas[0]?.id || '');
  const [local, setLocal] = useState<DiningTable[]>(tables);
  const [selId, setSelId] = useState<string | null>(null);
  const [areaEdit, setAreaEdit] = useState<Partial<Area> | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: string; dx: number; dy: number; moved: boolean } | null>(null);

  useEffect(() => setLocal(tables), [tables]);
  useEffect(() => { if (!areas.find((a) => a.id === areaId) && areas[0]) setAreaId(areas[0].id); }, [areas, areaId]);

  const area = areas.find((a) => a.id === areaId);
  const sel = local.find((t) => t.id === selId) || null;
  const inArea = local.filter((t) => t.area_id === areaId);

  const pt = (e: React.PointerEvent | PointerEvent) => {
    const svg = svgRef.current!;
    const p = svg.createSVGPoint();
    p.x = e.clientX; p.y = e.clientY;
    return p.matrixTransform(svg.getScreenCTM()!.inverse());
  };

  function onDown(e: React.PointerEvent, t: DiningTable) {
    e.preventDefault();
    setSelId(t.id);
    const p = pt(e);
    drag.current = { id: t.id, dx: p.x - t.x, dy: p.y - t.y, moved: false };
    (e.target as Element).setPointerCapture?.(e.pointerId);
  }
  function onMove(e: React.PointerEvent) {
    const d = drag.current;
    if (!d || !area) return;
    const p = pt(e);
    d.moved = true;
    setLocal((all) => all.map((t) => (t.id === d.id ? { ...t, x: Math.max(0, Math.min(area.width - t.w, snap(p.x - d.dx))), y: Math.max(0, Math.min(area.height - t.h, snap(p.y - d.dy))) } : t)));
  }
  async function onUp() {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    const t = local.find((x) => x.id === d.id);
    if (t) {
      const { error } = await sb.from('dining_tables').update({ x: t.x, y: t.y }).eq('id', t.id);
      if (error) toast(error.message);
    }
  }

  async function saveTable(t: DiningTable) {
    const { id, ...row } = t;
    const { error } = await sb.from('dining_tables').update(row).eq('id', id);
    if (error) return toast(error.message);
    toast(L("Table saved"));
    reload();
  }
  async function addTable(round = false) {
    if (!area) return;
    const n = local.length + 1;
    const prefix = (tr(area.name, 'en')[0] || 'T').toUpperCase();
    const { data, error } = await sb.from('dining_tables').insert({ area_id: area.id, label: `${prefix}${n}`, seats: 4, shape: round ? 'round' : 'rect', x: 20, y: 20, w: round ? 90 : 90, h: round ? 90 : 80, sort: n }).select().single();
    if (error) return toast(error.message);
    await reload();
    setSelId((data as DiningTable).id);
  }
  async function duplicate(t: DiningTable) {
    const { id: _omit, ...row } = t;
    void _omit;
    const { error } = await sb.from('dining_tables').insert({ ...row, label: t.label + "'", x: Math.min(t.x + 30, (area?.width || 1000) - t.w), y: Math.min(t.y + 30, (area?.height || 600) - t.h), sort: local.length + 1 });
    if (error) return toast(error.message);
    reload();
  }
  async function removeTable(t: DiningTable) {
    if (!window.confirm(`Delete table ${t.label}? Bookings that used it lose it. To hide it for a while, untick "Bookable" instead.`)) return;
    const { error } = await sb.from('dining_tables').delete().eq('id', t.id);
    if (error) return toast(error.message);
    setSelId(null);
    reload();
  }
  async function saveArea() {
    if (!areaEdit) return;
    const row = { name: areaEdit.name || { en: 'New area' }, width: areaEdit.width || 1000, height: areaEdit.height || 600, sort: areaEdit.sort ?? areas.length };
    const res = areaEdit.id ? await sb.from('areas').update(row).eq('id', areaEdit.id).select().single() : await sb.from('areas').insert(row).select().single();
    if (res.error) return toast(res.error.message);
    setAreaEdit(null);
    await reload();
    setAreaId((res.data as Area).id);
  }
  async function removeArea(a: Area) {
    if (!window.confirm(`Delete "${tr(a.name, 'en')}" and all its tables?`)) return;
    const { error } = await sb.from('areas').delete().eq('id', a.id);
    if (error) return toast(error.message);
    setAreaEdit(null);
    reload();
  }

  const upd = (patch: Partial<DiningTable>) => sel && setLocal((all) => all.map((t) => (t.id === sel.id ? { ...t, ...patch } : t)));

  return (
    <>
      <div className="card">
        <div className="row" style={{ marginBottom: 10 }}>
          {areas.map((a) => <button key={a.id} className="b sm" aria-pressed={a.id === areaId} onClick={() => { setAreaId(a.id); setSelId(null); }}>{tr(a.name, 'en')}</button>)}
          <button className="b sm" onClick={() => setAreaEdit({ name: { en: '' }, width: 1000, height: 600 })}>{L("Add an area")}</button>
          {area && <button className="b sm" onClick={() => setAreaEdit({ ...area })}>{L("Rename / size")}</button>}
        </div>
        <p className="muted" style={{ marginTop: 0 }}>{L("Drag tables to arrange them like the real restaurant. Tap a table to change its seats, size or shape. Guests see this plan when they book.")}</p>
        {area ? (
          <div className="plan-ed" onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
            <PlanSvg svgRef={svgRef} area={area} tables={inArea} cls={(t) => `${t.id === selId ? 'sel' : ''} ${t.active ? '' : 'off'}`} onDown={onDown} />
          </div>
        ) : <p className="muted">{L("Add your first area (for example Seafront, Under the reeds, Inside).")}</p>}
        {area && (
          <div className="row" style={{ marginTop: 10 }}>
            <button className="b p" onClick={() => addTable(false)}>{L("Add square table")}</button>
            <button className="b" onClick={() => addTable(true)}>{L("Add round table")}</button>
            <span className="muted" style={{ marginLeft: 'auto' }}>{inArea.filter((t) => t.active).length} tables · {inArea.filter((t) => t.active).reduce((n, t) => n + t.seats, 0)} seats</span>
          </div>
        )}
      </div>

      {sel && (
        <div className="card">
          <h2>{L("Table")} {sel.label}</h2>
          <div className="grid2">
            <label className="f">{L("Name")}<input className="in" value={sel.label} maxLength={12} onChange={(e) => upd({ label: e.target.value })} /></label>
            <label className="f">{L("Seats")}<input className="in" type="number" min={1} max={80} value={sel.seats} onChange={(e) => upd({ seats: Number(e.target.value) })} /></label>
            <label className="f">{L("Shape")}<select className="in" value={sel.shape} onChange={(e) => upd({ shape: e.target.value as DiningTable['shape'] })}><option value="rect">{L("Square / long")}</option><option value="round">{L("Round")}</option></select></label>
            <label className="f">{L("Width")}<input className="in" type="number" min={40} max={800} step={10} value={sel.w} onChange={(e) => upd({ w: Number(e.target.value) })} /></label>
            <label className="f">{L("Depth")}<input className="in" type="number" min={40} max={400} step={10} value={sel.h} onChange={(e) => upd({ h: Number(e.target.value) })} /></label>
            <label className="f">{L("Turn (degrees)")}<input className="in" type="number" min={-180} max={180} step={15} value={sel.rotation} onChange={(e) => upd({ rotation: Number(e.target.value) })} /></label>
            <label className="f">{L("Area")}<select className="in" value={sel.area_id} onChange={(e) => upd({ area_id: e.target.value })}>{areas.map((a) => <option key={a.id} value={a.id}>{tr(a.name, 'en')}</option>)}</select></label>
          </div>
          <label className="check"><input type="checkbox" checked={sel.active} onChange={(e) => upd({ active: e.target.checked })} /> {L("Bookable online")}</label>
          <div className="row" style={{ marginTop: 8 }}>
            <button className="b p" onClick={() => saveTable(sel)}>{L("Save table")}</button>
            <button className="b" onClick={() => duplicate(sel)}>{L("Duplicate")}</button>
            <button className="b bad" style={{ marginLeft: 'auto' }} onClick={() => removeTable(sel)}>{L("Delete")}</button>
          </div>
        </div>
      )}

      {areaEdit && (
        <Sheet onClose={() => setAreaEdit(null)}>
          <h2 style={{ marginTop: 0 }}>{areaEdit.id ? L("Edit area") : L("New area")}</h2>
          <L10nFields label="Area name" value={(areaEdit.name as L10n) || null} onChange={(name) => setAreaEdit({ ...areaEdit, name })} />
          <div className="grid2">
            <label className="f">{L("Plan width")}<input className="in" type="number" min={400} max={3000} step={50} value={areaEdit.width || 1000} onChange={(e) => setAreaEdit({ ...areaEdit, width: Number(e.target.value) })} /></label>
            <label className="f">{L("Plan depth")}<input className="in" type="number" min={300} max={2000} step={50} value={areaEdit.height || 600} onChange={(e) => setAreaEdit({ ...areaEdit, height: Number(e.target.value) })} /></label>
            <label className="f">{L("Order")}<input className="in" type="number" value={areaEdit.sort ?? areas.length} onChange={(e) => setAreaEdit({ ...areaEdit, sort: Number(e.target.value) })} /></label>
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="b p" onClick={saveArea}>{L("Save")}</button>
            <button className="b" onClick={() => setAreaEdit(null)}>{L("Close")}</button>
            {areaEdit.id && <button className="b bad" style={{ marginLeft: 'auto' }} onClick={() => removeArea(areaEdit as Area)}>{L("Delete area")}</button>}
          </div>
        </Sheet>
      )}
    </>
  );
}
