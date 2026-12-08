'use client';
import { uploadFile } from '@/lib/adminDb';
import { shrink } from './GalleryAdmin';
import { useT } from './i18n';
import { useCallback, useEffect, useState } from 'react';
import { tr, type Category, type MenuItem } from '@/lib/types';
import { useAdmin, L10nFields, Sheet } from './ui';

const ALL = ['gluten', 'milk', 'eggs', 'fish', 'crustaceans', 'molluscs', 'nuts', 'peanuts', 'soy', 'celery', 'mustard', 'sesame', 'sulphites', 'lupin'];

export function MenuAdmin() {
  const L = useT();
  const { sb, toast } = useAdmin();
  const [cats, setCats] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [catId, setCatId] = useState('');
  const [edit, setEdit] = useState<Partial<MenuItem> | null>(null);
  const [catEdit, setCatEdit] = useState<Partial<Category> | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  const load = useCallback(async () => {
    const [c, i] = await Promise.all([sb.from('menu_categories').select('*').order('sort'), sb.from('menu_items').select('*').order('sort')]);
    setCats((c.data as Category[]) || []);
    setItems((i.data as MenuItem[]) || []);
    setCatId((cur) => cur || (c.data?.[0] as Category)?.id || '');
  }, [sb]);
  useEffect(() => { load(); }, [load]);

  const list = items.filter((i) => i.category_id === catId);

  async function saveItem() {
    if (!edit?.name?.en?.trim()) return toast(L("Add at least the English name."));
    const row = { category_id: edit.category_id || catId, name: edit.name, description: edit.description || null, allergens: edit.allergens || [], price: edit.price ?? null, ask_price: !!edit.ask_price, sort: edit.sort ?? (list.length ? Math.max(...list.map((x) => x.sort)) + 1 : 0), visible: edit.visible ?? true };
    const { error } = edit.id ? await sb.from('menu_items').update(row).eq('id', edit.id) : await sb.from('menu_items').insert(row);
    if (error) return toast(error.message);
    toast(L("Saved"));
    setEdit(null);
    load();
  }
  async function delItem() {
    if (!edit?.id || !window.confirm(L("Delete this dish? To take it off for a while, use Hide instead."))) return;
    await sb.from('menu_items').delete().eq('id', edit.id);
    setEdit(null);
    load();
  }
  async function quick(i: MenuItem, p: Partial<MenuItem>) {
    setItems((all) => all.map((x) => (x.id === i.id ? { ...x, ...p } : x)));
    const { error } = await sb.from('menu_items').update(p).eq('id', i.id);
    if (error) { toast(error.message); load(); }
  }
  async function move(idx: number, dir: -1 | 1) {
    const a = list[idx], b = list[idx + dir];
    if (!a || !b) return;
    await Promise.all([sb.from('menu_items').update({ sort: b.sort }).eq('id', a.id), sb.from('menu_items').update({ sort: a.sort }).eq('id', b.id)]);
    load();
  }
  async function saveCat() {
    if (!catEdit?.name?.en?.trim()) return toast(L("Add at least the English name."));
    const row = { name: catEdit.name, note: catEdit.note || null, photo: catEdit.photo || null, visible: catEdit.visible ?? true, sort: catEdit.sort ?? cats.length, slug: catEdit.slug || catEdit.name.en.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString(36) };
    const res = catEdit.id ? await sb.from('menu_categories').update(row).eq('id', catEdit.id) : await sb.from('menu_categories').insert(row).select().single();
    if (res.error) return toast(res.error.message);
    setCatEdit(null);
    load();
  }

  return (
    <>
      <div className="card">
        <div className="row">
          <select className="in" style={{ maxWidth: 320 }} value={catId} onChange={(e) => setCatId(e.target.value)}>
            {cats.map((c) => <option key={c.id} value={c.id}>{tr(c.name, 'en')}{c.visible ? '' : ' (hidden)'}</option>)}
          </select>
          <button className="b sm" onClick={() => setCatEdit({ ...cats.find((c) => c.id === catId) })}>{L("Edit section")}</button>
          <button className="b sm" onClick={() => setCatEdit({ name: { en: '' }, visible: true })}>{L("Add a section")}</button>
          <button className="b p" style={{ marginLeft: 'auto' }} onClick={() => setEdit({ name: { en: '' }, allergens: [], visible: true, category_id: catId })}>{L("Add a dish")}</button>
        </div>
        <p className="muted" style={{ marginBottom: 0 }}>{L("Tap a dish to change its names, ingredients, price or allergens. Leave the price empty to show no price.")}</p>
      </div>
      <div className="lst">
        {list.map((i, idx) => (
          <div key={i.id} className={`lrow ${i.visible ? '' : 'hid'}`}>
            <div className="grow" onClick={() => setEdit({ ...i })} style={{ cursor: 'pointer' }}>
              <b>{tr(i.name, 'en')}</b> <span className="muted">{tr(i.name, 'el')}</span>
              <div className="muted">{i.price != null ? `€${Number(i.price).toFixed(2)}` : i.ask_price ? L("Ask us") : 'no price'} · {i.allergens.join(', ') || 'no allergens'}</div>
            </div>
            <button className="b sm" onClick={() => move(idx, -1)} aria-label={L("Move up")}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="m5 15 7-7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
            <button className="b sm" onClick={() => move(idx, 1)} aria-label={L("Move down")}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="m5 9 7 7 7-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
            <button className="b sm" onClick={() => quick(i, { visible: !i.visible })}>{i.visible ? L("Hide") : L("Show")}</button>
          </div>
        ))}
      </div>

      {edit && (
        <Sheet onClose={() => setEdit(null)}>
          <h2 style={{ marginTop: 0 }}>{edit.id ? L("Edit dish") : L("New dish")}</h2>
          <L10nFields label="Name" value={edit.name || null} onChange={(name) => setEdit({ ...edit, name })} />
          <L10nFields label="Ingredients / description" area value={edit.description || null} onChange={(description) => setEdit({ ...edit, description })} />
          <div className="grid2">
            <label className="f">{L("Price (€)")}<input className="in" type="number" step="0.10" min={0} value={edit.price ?? ''} onChange={(e) => setEdit({ ...edit, price: e.target.value === '' ? null : Number(e.target.value) })} /></label>
            <label className="f">{L("Section")}<select className="in" value={edit.category_id || catId} onChange={(e) => setEdit({ ...edit, category_id: e.target.value })}>{cats.map((c) => <option key={c.id} value={c.id}>{tr(c.name, 'en')}</option>)}</select></label>
          </div>
          <label className="check"><input type="checkbox" checked={!!edit.ask_price} onChange={(e) => setEdit({ ...edit, ask_price: e.target.checked })} /> Show &quot;Ask us&quot; instead of a price (fish by the kilo)</label>
          <fieldset style={{ border: 0, padding: 0, margin: '8px 0' }}>
            <legend style={{ fontWeight: 700, fontSize: 13 }}>{L("Allergens")}</legend>
            <div className="row">
              {ALL.map((a) => (
                <label key={a} className="check" style={{ minHeight: 32 }}>
                  <input type="checkbox" checked={(edit.allergens || []).includes(a)} onChange={(e) => setEdit({ ...edit, allergens: e.target.checked ? [...(edit.allergens || []), a] : (edit.allergens || []).filter((x) => x !== a) })} /> {a}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="check"><input type="checkbox" checked={edit.visible ?? true} onChange={(e) => setEdit({ ...edit, visible: e.target.checked })} /> {L("Show on the site")}</label>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="b p" onClick={saveItem}>{L("Save")}</button>
            <button className="b" onClick={() => setEdit(null)}>{L("Close")}</button>
            {edit.id && <button className="b bad" style={{ marginLeft: 'auto' }} onClick={delItem}>{L("Delete")}</button>}
          </div>
        </Sheet>
      )}
      {catEdit && (
        <Sheet onClose={() => setCatEdit(null)}>
          <h2 style={{ marginTop: 0 }}>{catEdit.id ? L("Edit section") : L("New section")}</h2>
          <L10nFields label="Section name" value={catEdit.name || null} onChange={(name) => setCatEdit({ ...catEdit, name })} />
          <L10nFields label="Small note under the title (optional)" area value={catEdit.note || null} onChange={(note) => setCatEdit({ ...catEdit, note })} />
          <div className="f" style={{ marginBottom: 10 }}>
            <span>{L('Photo on the section card (optional)')}</span>
            {catEdit.photo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={catEdit.photo} alt="" style={{ width: 180, height: 120, objectFit: 'cover', borderRadius: 12 }} />
            )}
            <div className="row">
              <label className="b">
                {photoBusy ? L('Uploading...') : catEdit.photo ? L('Change photo') : L('Add a photo')}
                <input type="file" accept="image/*" hidden onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setPhotoBusy(true);
                  try {
                    const url = await uploadFile(`photos/menu-${crypto.randomUUID()}.jpg`, await shrink(f), 'image/jpeg');
                    setCatEdit((c) => (c ? { ...c, photo: url } : c));
                  } catch { toast(L('Upload failed')); }
                  setPhotoBusy(false);
                }} />
              </label>
              {catEdit.photo && <button className="b bad" onClick={() => setCatEdit({ ...catEdit, photo: null })}>{L('Remove photo')}</button>}
            </div>
          </div>
          <label className="f" style={{ maxWidth: 160 }}>{L("Order")}<input className="in" type="number" value={catEdit.sort ?? cats.length} onChange={(e) => setCatEdit({ ...catEdit, sort: Number(e.target.value) })} /></label>
          <label className="check"><input type="checkbox" checked={catEdit.visible ?? true} onChange={(e) => setCatEdit({ ...catEdit, visible: e.target.checked })} /> {L("Show on the site")}</label>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="b p" onClick={saveCat}>{L("Save")}</button>
            <button className="b" onClick={() => setCatEdit(null)}>{L("Close")}</button>
          </div>
        </Sheet>
      )}
    </>
  );
}
