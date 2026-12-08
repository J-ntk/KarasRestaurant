'use client';
import { useCallback, useEffect, useState } from 'react';
import { useAdmin } from './ui';

type Conf = { key: string; hasKey: boolean; placeId: string; on: boolean };
type Place = { id: string; name: string; address: string };

const post = (body: object) => fetch('/api/admin/google', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  .then(async (r) => ({ ok: r.ok, j: await r.json().catch(() => ({})) }));

/** Paste a Google API key once; the site then shows the newest 5-star Google reviews by itself. */
export function GoogleReviews() {
  const { toast } = useAdmin();
  const [conf, setConf] = useState<Conf | null>(null);
  const [err, setErr] = useState('');
  const [key, setKey] = useState('');
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [busy, setBusy] = useState('');
  const [result, setResult] = useState('');
  const [help, setHelp] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch('/api/admin/google', { cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setErr(j.error === 'needs_update' ? 'Go back to Home and tap "Update database now" first.' : 'Could not load the Google settings.');
    setErr('');
    setConf(j);
    if (!j.hasKey) setHelp(true);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function saveKey() {
    if (!key.trim()) return toast('Paste the key first.');
    setBusy('key');
    const { ok, j } = await post({ action: 'save', key });
    setBusy('');
    if (!ok) return toast(j.error || 'Could not save.');
    setKey('');
    toast('Key saved');
    await load();
    find();
  }
  async function find() {
    setBusy('find');
    const { ok, j } = await post({ action: 'find', query: 'Karas restaurant Limenas Thassos' });
    setBusy('');
    if (!ok) return toast(j.error || 'Google did not answer.');
    setPlaces(j.places);
  }
  async function pick(p: Place) {
    const { ok, j } = await post({ action: 'save', placeId: p.id });
    if (!ok) return toast(j.error || 'Could not save.');
    setPlaces(null);
    await load();
    test();
  }
  async function test() {
    setBusy('test');
    const { ok, j } = await post({ action: 'test' });
    setBusy('');
    if (!ok) return setResult(`Google said: ${j.error || 'no answer'}`);
    setResult(j.five
      ? `Working. Google rating ${j.rating} from ${j.count} reviews. Showing ${j.five} five-star ${j.five === 1 ? 'review' : 'reviews'} on the site: ${j.names.join(', ')}.`
      : `Working (rating ${j.rating}), but none of the reviews Google gives right now has 5 stars. Your own postcards still show.`);
  }
  async function toggle(on: boolean) {
    await post({ action: 'save', on });
    toast(on ? 'Google reviews are shown on the site' : 'Google reviews are hidden');
    load();
  }
  async function remove() {
    if (!window.confirm('Remove the Google key? Google reviews will stop showing on the site.')) return;
    await post({ action: 'remove' });
    setResult('');
    load();
  }

  return (
    <div className="card">
      <div className="row" style={{ marginBottom: 6 }}>
        <h2 style={{ margin: 0 }}>Google reviews (automatic)</h2>
        <button className="b sm" style={{ marginLeft: 'auto' }} onClick={() => setHelp((v) => !v)}>{help ? 'Hide steps' : 'How to get a key'}</button>
      </div>
      <p className="muted" style={{ marginTop: 0 }}>
        When this is set up, the site shows the newest 5-star reviews from Google by itself, with the guest&apos;s name and photo, and refreshes them every day.
        Google gives up to 5 reviews at a time. Your own postcards below still show after them.
      </p>

      {help && (
        <ol className="steps">
          <li>On a computer, open <b>console.cloud.google.com</b> and sign in with the Google account of the restaurant.</li>
          <li>At the top, create a new project and call it <b>Karas website</b>.</li>
          <li>Open <b>Billing</b> and add a card. Google asks for one, but one check a day stays inside the free monthly allowance.</li>
          <li>Open <b>APIs and services, Library</b>, search for <b>Places API (New)</b> and press <b>Enable</b>.</li>
          <li>Open <b>APIs and services, Credentials</b>, press <b>Create credentials, API key</b>, and copy the key (it starts with AIza).</li>
          <li>On the key, choose <b>Restrict key</b> and tick only <b>Places API (New)</b>. This keeps it safe.</li>
          <li>Paste the key below and press <b>Save key</b>. Then pick Karas from the list.</li>
        </ol>
      )}

      {err && <p className="err">{err}</p>}
      {conf && (
        <>
          <label className="f" style={{ marginBottom: 8 }}>
            {conf.hasKey ? `Saved key: ${conf.key} (paste a new one to replace it)` : 'Google API key'}
            <input className="in" type="password" autoComplete="off" spellCheck={false} value={key} onChange={(e) => setKey(e.target.value)} placeholder="AIza..." />
          </label>
          <div className="row">
            <button className="b p" onClick={saveKey} disabled={busy === 'key'}>{busy === 'key' ? 'Saving...' : 'Save key'}</button>
            {conf.hasKey && <button className="b" onClick={find} disabled={busy === 'find'}>{busy === 'find' ? 'Searching...' : conf.placeId ? 'Pick the restaurant again' : 'Find Karas on Google'}</button>}
            {conf.hasKey && conf.placeId && <button className="b" onClick={test} disabled={busy === 'test'}>{busy === 'test' ? 'Checking...' : 'Test now'}</button>}
          </div>

          {places && (
            <div className="lst" style={{ marginTop: 10 }}>
              <p className="muted" style={{ margin: 0 }}>Tap the right one:</p>
              {places.length === 0 && <p className="muted">Nothing found. Check that Places API (New) is enabled for this key.</p>}
              {places.map((p) => (
                <button key={p.id} className="lrow" style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => pick(p)}>
                  <span className="grow"><b>{p.name}</b><br /><span className="muted">{p.address}</span></span>
                </button>
              ))}
            </div>
          )}

          {result && <p className={result.startsWith('Google said') ? 'err' : 'okmsg'}>{result}</p>}

          {conf.hasKey && conf.placeId && (
            <div className="row" style={{ marginTop: 10 }}>
              <label className="check"><input type="checkbox" checked={conf.on} onChange={(e) => toggle(e.target.checked)} /> Show Google reviews on the site</label>
              <button className="b sm bad" style={{ marginLeft: 'auto' }} onClick={remove}>Remove key</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
