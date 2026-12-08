'use client';
import { useT } from './i18n';
import { useCallback, useEffect, useState } from 'react';
import type { Review, Settings } from '@/lib/types';
import { useAdmin, Sheet } from './ui';
import { GoogleReviews } from './GoogleReviews';

const LANGS: [string, string][] = [['en', 'English'], ['el', 'Greek'], ['ro', 'Romanian'], ['tr', 'Turkish'], ['de', 'German'], ['bg', 'Bulgarian'], ['sr', 'Serbian'], ['pl', 'Polish'], ['it', 'Italian'], ['fr', 'French']];

/** Reviews shown as postcards on the site. Fatih copies good Google reviews here, word for word. */
export function ReviewsAdmin({ settings, reload }: { settings: Partial<Settings>; reload: () => Promise<void> }) {
  const L = useT();
  const { sb, toast } = useAdmin();
  const [list, setList] = useState<Review[]>([]);
  const [edit, setEdit] = useState<Partial<Review> | null>(null);
  const [score, setScore] = useState(settings.reviews || { rating: 4.6, count: 0, google_url: '' });
  useEffect(() => { if (settings.reviews) setScore(settings.reviews); }, [settings.reviews]);

  const load = useCallback(async () => {
    const { data } = await sb.from('reviews').select('*').order('sort');
    setList((data as Review[]) || []);
  }, [sb]);
  useEffect(() => { load(); }, [load]);

  async function save() {
    if (!edit?.name?.trim() || !edit.text?.trim()) return toast(L("Add the guest name and the review text."));
    const row = {
      name: edit.name.trim().slice(0, 60), text: edit.text.trim().slice(0, 600), lang: edit.lang || 'en', stars: edit.stars || 5,
      date: (edit.date || '').trim().slice(0, 20) || null, visible: edit.visible ?? true,
      sort: edit.sort ?? (list.length ? Math.min(...list.map((r) => r.sort)) - 1 : 0),
    };
    const { error } = edit.id ? await sb.from('reviews').update(row).eq('id', edit.id) : await sb.from('reviews').insert(row);
    if (error) return toast(error.message);
    toast(L("Saved. The site updates within a minute."));
    setEdit(null);
    load();
  }
  async function del() {
    if (!edit?.id || !window.confirm(L("Delete this review from the site?"))) return;
    await sb.from('reviews').delete().eq('id', edit.id);
    setEdit(null);
    load();
  }
  async function quick(r: Review, p: Partial<Review>) {
    setList((all) => all.map((x) => (x.id === r.id ? { ...x, ...p } : x)));
    const { error } = await sb.from('reviews').update(p).eq('id', r.id);
    if (error) { toast(error.message); load(); }
  }
  async function move(i: number, dir: -1 | 1) {
    const a = list[i], b = list[i + dir];
    if (!a || !b) return;
    const sa = a.sort === b.sort ? b.sort + dir : b.sort;
    await Promise.all([sb.from('reviews').update({ sort: sa }).eq('id', a.id), sb.from('reviews').update({ sort: a.sort }).eq('id', b.id)]);
    load();
  }
  async function saveScore() {
    const value = { ...score, rating: Math.min(5, Math.max(0, Number(score.rating) || 0)), count: Math.max(0, Math.round(Number(score.count) || 0)) };
    const { error } = await sb.from('settings').upsert({ key: 'reviews', value, updated_at: new Date().toISOString() });
    if (error) return toast(error.message);
    toast(L("Saved"));
    reload();
  }

  return (
    <>
      <GoogleReviews />
      <div className="card">
        <h2 style={{ marginTop: 0 }}>{L("Google score")}</h2>
        <p className="muted" style={{ marginTop: 0 }}>{L("Used only when the automatic Google reviews above are not set up. Then the live score from Google is shown instead.")}</p>
        <div className="grid2">
          <label className="f">{L("Rating (e.g. 4.6)")}<input className="in" type="number" step="0.1" min={0} max={5} value={score.rating} onChange={(e) => setScore({ ...score, rating: Number(e.target.value) })} /></label>
          <label className="f">{L("Number of reviews")}<input className="in" type="number" min={0} value={score.count} onChange={(e) => setScore({ ...score, count: Number(e.target.value) })} /></label>
        </div>
        <label className="f">{L("Link to the reviews on Google Maps")}<input className="in" value={score.google_url} onChange={(e) => setScore({ ...score, google_url: e.target.value })} /></label>
        <button className="b p" onClick={saveScore}>{L("Save score")}</button>
      </div>
      <div className="card">
        <div className="row">
          <h2 style={{ margin: 0 }}>{L("Guest reviews")}</h2>
          <button className="b p" style={{ marginLeft: 'auto' }} onClick={() => setEdit({ name: '', text: '', lang: 'en', stars: 5, visible: true })}>{L("Add a review")}</button>
        </div>
        <p className="muted" style={{ marginBottom: 0 }}>{L("Copy good reviews from Google, word for word, with the guest's first name. Each one hangs as a postcard on the site. New ones go first.")}</p>
      </div>
      <div className="lst">
        {list.length === 0 && <p className="muted">{L("No reviews yet. Until you add some, the site shows the Google score and a link to Google.")}</p>}
        {list.map((r, i) => (
          <div key={r.id} className={`lrow ${r.visible ? '' : 'hid'}`}>
            <div className="grow" onClick={() => setEdit({ ...r })} style={{ cursor: 'pointer' }}>
              <b>{r.name}</b> <span className="muted">{r.stars} of 5 stars · {r.lang.toUpperCase()}{r.date ? ` · ${r.date}` : ''}</span>
              <div className="muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.text}</div>
            </div>
            <button className="b sm" onClick={() => move(i, -1)} aria-label={L("Move up")}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="m5 15 7-7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
            <button className="b sm" onClick={() => move(i, 1)} aria-label={L("Move down")}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="m5 9 7 7 7-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
            <button className="b sm" onClick={() => quick(r, { visible: !r.visible })}>{r.visible ? L("Hide") : L("Show")}</button>
          </div>
        ))}
      </div>

      {edit && (
        <Sheet onClose={() => setEdit(null)}>
          <h2 style={{ marginTop: 0 }}>{edit.id ? L("Edit review") : L("New review")}</h2>
          <div className="grid2">
            <label className="f">{L("Guest name")}<input className="in" value={edit.name || ''} maxLength={60} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
            <label className="f">{L("When (e.g. Aug 2026)")}<input className="in" value={edit.date || ''} maxLength={20} onChange={(e) => setEdit({ ...edit, date: e.target.value })} /></label>
          </div>
          <div className="grid2">
            <label className="f">{L("Language of the review")}<select className="in" value={edit.lang || 'en'} onChange={(e) => setEdit({ ...edit, lang: e.target.value })}>{LANGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
            <label className="f">{L("Stars")}<select className="in" value={edit.stars || 5} onChange={(e) => setEdit({ ...edit, stars: Number(e.target.value) })}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} {n === 1 ? 'star' : 'stars'}</option>)}</select></label>
          </div>
          <label className="f">{L("Review text")}<textarea className="in" rows={6} maxLength={600} value={edit.text || ''} onChange={(e) => setEdit({ ...edit, text: e.target.value })} /></label>
          <p className="muted" style={{ marginTop: -6 }}>{(edit.text || '').length} / 600</p>
          <label className="check"><input type="checkbox" checked={edit.visible ?? true} onChange={(e) => setEdit({ ...edit, visible: e.target.checked })} /> {L("Show on the site")}</label>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="b p" onClick={save}>{L("Save")}</button>
            <button className="b" onClick={() => setEdit(null)}>{L("Close")}</button>
            {edit.id && <button className="b bad" style={{ marginLeft: 'auto' }} onClick={del}>{L("Delete")}</button>}
          </div>
        </Sheet>
      )}
    </>
  );
}
