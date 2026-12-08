'use client';
import { useT } from './i18n';
import { useEffect, useState } from 'react';
import type { Settings } from '@/lib/types';
import { uploadFile } from '@/lib/adminDb';
import { useAdmin, L10nFields } from './ui';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function LiveAdmin({ settings, reload }: { settings: Partial<Settings>; reload: () => Promise<void> }) {
  const L = useT();
  const { sb, toast } = useAdmin();
  const [v, setV] = useState<Settings['live'] | null>(settings.live || null);
  const [busy, setBusy] = useState(false);
  useEffect(() => setV(settings.live || null), [settings.live]);
  if (!v) return <p className="muted">{L("Loading...")}</p>;

  async function poster(files: FileList | null) {
    const f = files?.[0];
    if (!f) return;
    setBusy(true);
    const path = `posters/${crypto.randomUUID()}.${(f.name.split('.').pop() || 'jpg').toLowerCase()}`;
    try {
      const url = await uploadFile(path, f, f.type || 'image/jpeg');
      setV({ ...v!, poster_url: url });
    } catch (e) {
      toast((e as Error).message || L("Upload failed"));
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    const { error } = await sb.from('settings').upsert({ key: 'live', value: v, updated_at: new Date().toISOString() });
    if (error) return toast(error.message);
    toast(L("Saved. The site updates within a minute."));
    reload();
  }

  return (
    <div className="card">
      <h2>{L("Live music")}</h2>
      <label className="check"><input type="checkbox" checked={v.enabled} onChange={(e) => setV({ ...v, enabled: e.target.checked })} /> {L("Show live music on the site")}</label>
      <label className="check"><input type="checkbox" checked={v.popup} onChange={(e) => setV({ ...v, popup: e.target.checked })} /> {L("Show the pop-up when people open the site (once a day)")}</label>
      <div className="row" style={{ margin: '10px 0' }}>
        {DAYS.map((d, i) => (
          <button key={d} className="b sm" aria-pressed={v.days.includes(i)} onClick={() => setV({ ...v, days: v.days.includes(i) ? v.days.filter((x) => x !== i) : [...v.days, i].sort() })}>{L(d)}</button>
        ))}
      </div>
      <div className="grid2">
        <label className="f">{L("Start time")}<input className="in" type="time" value={v.time} onChange={(e) => setV({ ...v, time: e.target.value })} /></label>
        <label className="f">{L("Place")}<input className="in" value={v.place} onChange={(e) => setV({ ...v, place: e.target.value })} /></label>
      </div>
      <L10nFields label="Title" value={v.title} onChange={(title) => setV({ ...v, title })} />
      <L10nFields label="Text" area value={v.text} onChange={(text) => setV({ ...v, text })} />
      <div className="row" style={{ margin: '8px 0 14px' }}>
        {v.poster_url && <img src={v.poster_url} alt="" style={{ width: 90, borderRadius: 10 }} />}
        <label className="b" style={{ position: 'relative' }}>
          {busy ? 'Uploading...' : v.poster_url ? 'Change poster' : 'Upload poster'}
          <input type="file" accept="image/*" onChange={(e) => poster(e.target.files)} style={{ position: 'absolute', inset: 0, opacity: 0 }} />
        </label>
        {v.poster_url && <button className="b bad" onClick={() => setV({ ...v, poster_url: null })}>{L("Remove poster")}</button>}
      </div>
      <button className="b p" onClick={save}>{L("Save")}</button>
    </div>
  );
}
