'use client';
import { useT } from './i18n';
import { useCallback, useEffect, useState } from 'react';
import type { Media } from '@/lib/types';
import { igEmbed } from '../site/Gallery';
import { removeFile, uploadFile } from '@/lib/adminDb';
import { useAdmin } from './ui';

const MAX_VIDEO = 50 * 1024 * 1024;

/** Phone photos are often 5-10 MB: shrink to 2000 px JPEG before upload. */
export async function shrink(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise((res) => c.toBlob((b) => res(b || file), 'image/jpeg', 0.85));
  } catch {
    return file; // e.g. HEIC on a browser that cannot read it: upload as is
  }
}

export function GalleryAdmin() {
  const L = useT();
  const { sb, toast } = useAdmin();
  const [items, setItems] = useState<Media[]>([]);
  const [busy, setBusy] = useState('');
  const [reel, setReel] = useState('');

  const load = useCallback(async () => {
    const { data } = await sb.from('media').select('*').order('sort');
    setItems((data as Media[]) || []);
  }, [sb]);
  useEffect(() => { load(); }, [load]);

  const nextSort = () => (items.length ? Math.min(...items.map((m) => m.sort)) - 1 : 0); // new items go first

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    let sort = nextSort();
    for (const [i, f] of [...files].entries()) {
      const isVideo = f.type.startsWith('video/');
      if (isVideo && f.size > MAX_VIDEO) { toast(`${f.name} is over 50 MB. Trim it or post it as a reel.`); continue; }
      setBusy(`Uploading ${i + 1} of ${files.length}...`);
      const body = isVideo ? f : await shrink(f);
      const ext = isVideo ? (f.name.split('.').pop() || 'mp4').toLowerCase() : 'jpg';
      const path = `${isVideo ? 'videos' : 'photos'}/${crypto.randomUUID()}.${ext}`;
      let url: string;
      try {
        url = await uploadFile(path, body, isVideo ? f.type || 'video/mp4' : 'image/jpeg', (pct) => setBusy(`Uploading ${i + 1} of ${files.length}... ${Math.round(pct)}%`));
      } catch (e) { toast((e as Error).message || L("Upload failed")); continue; }
      const { error } = await sb.from('media').insert({ kind: isVideo ? 'video' : 'photo', url, storage_path: url, sort: sort--, visible: true });
      if (error) toast(error.message);
    }
    setBusy('');
    toast(L("Added to the gallery"));
    load();
  }

  async function addReel() {
    if (!igEmbed(reel)) return toast(L("Paste a link like https://www.instagram.com/reel/..."));
    const { error } = await sb.from('media').insert({ kind: 'instagram', url: reel.trim(), sort: nextSort(), visible: true });
    if (error) return toast(error.message);
    setReel('');
    toast(L("Reel added"));
    load();
  }

  async function patch(m: Media, p: Partial<Media>) {
    setItems((all) => all.map((x) => (x.id === m.id ? { ...x, ...p } : x)));
    const { error } = await sb.from('media').update(p).eq('id', m.id);
    if (error) { toast(error.message); load(); }
  }
  async function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const a = items[i], b = items[j];
    const next = [...items];
    next[i] = { ...b, sort: a.sort };
    next[j] = { ...a, sort: b.sort };
    if (a.sort === b.sort) { next[i].sort = a.sort; next[j].sort = a.sort + dir; }
    setItems(next);
    await Promise.all([sb.from('media').update({ sort: next[i].sort }).eq('id', next[i].id), sb.from('media').update({ sort: next[j].sort }).eq('id', next[j].id)]);
  }
  async function remove(m: Media) {
    if (!window.confirm(L("Delete this from the gallery? This cannot be undone."))) return;
    if (m.storage_path) await removeFile(m.storage_path);
    await sb.from('media').delete().eq('id', m.id);
    load();
  }
  async function makeHero(m: Media) {
    await sb.from('media').update({ featured: false }).eq('kind', 'video');
    await sb.from('media').update({ featured: true }).eq('id', m.id);
    toast(L("This video now plays in the big arch at the top of the site"));
    load();
  }

  return (
    <>
      <div className="card">
        <h2>{L("Add photos or videos")}</h2>
        <p className="muted" style={{ marginTop: 0 }}>{L("Take a photo or pick from the phone's library. Photos are resized automatically. Videos up to 50 MB.")}</p>
        <div className="row">
          <label className="b p" style={{ position: 'relative' }}>
            {L('Upload photos or videos')}
            <input type="file" accept="image/*,video/*" multiple onChange={(e) => { upload(e.target.files); e.target.value = ''; }} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} />
          </label>
          {busy && <span className="muted">{busy}</span>}
        </div>
      </div>
      <div className="card">
        <h2>{L("Add an Instagram reel")}</h2>
        <p className="muted" style={{ marginTop: 0 }}>{L("In Instagram, open the reel, tap the three dots, then Copy link, then paste it here. It shows in the site gallery.")}</p>
        <div className="row">
          <input className="in" style={{ flex: 1 }} type="url" placeholder={L("https://www.instagram.com/reel/...")} value={reel} onChange={(e) => setReel(e.target.value)} />
          <button className="b p" onClick={addReel}>{L("Add reel")}</button>
        </div>
      </div>
      <div className="media-grid">
        {items.map((m, i) => (
          <div key={m.id} className={`mitem ${m.visible ? '' : 'hid'}`}>
            <div className="th">
              {m.kind === 'photo' && <img src={m.url} alt="" loading="lazy" />}
              {m.kind === 'video' && <video src={m.url} muted preload="metadata" />}
              {m.kind === 'instagram' && <span>{L("Instagram reel")}</span>}
              {m.featured && m.kind === 'video' && <span className="pill src" style={{ position: 'absolute', top: 6, left: 6 }}>{L("Top video")}</span>}
            </div>
            <div className="ctl">
              <button className="b sm" onClick={() => move(i, -1)} aria-label={L("Move earlier")}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="m15 5-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
              <button className="b sm" onClick={() => move(i, 1)} aria-label={L("Move later")}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
              <button className="b sm" onClick={() => patch(m, { visible: !m.visible })}>{m.visible ? L("Hide") : L("Show")}</button>
              {m.kind === 'video' && !m.featured && <button className="b sm" onClick={() => makeHero(m)}>{L("Top")}</button>}
              <button className="b sm bad" onClick={() => remove(m)} aria-label={L("Delete")}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
