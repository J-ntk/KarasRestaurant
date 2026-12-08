'use client';
import { useT } from './i18n';
import { useCallback, useEffect, useState } from 'react';
import { useAdmin } from './ui';

type Conf = { key: string; hasKey: boolean; placeId: string; on: boolean };
type Place = { id: string; name: string; address: string };

const post = (body: object) => fetch('/api/admin/google', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  .then(async (r) => ({ ok: r.ok, j: await r.json().catch(() => ({})) }));

/** Paste a Google API key once; the site then shows the newest 5-star Google reviews by itself. */
export function GoogleReviews() {
  const L = useT();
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
    if (!r.ok) return setErr(j.error === 'needs_update' ? L("Go back to Home and tap \"Update database now\" first.") : L("Could not load the Google settings."));
    setErr('');
    setConf(j);
    if (!j.hasKey) setHelp(true);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function saveKey() {
    if (!key.trim()) return toast(L("Paste the key first."));
    setBusy('key');
    const { ok, j } = await post({ action: 'save', key });
    setBusy('');
    if (!ok) return toast(j.error || L("Could not save."));
    setKey('');
    toast(L("Key saved"));
    await load();
    find();
  }
  async function find() {
    setBusy('find');
    const { ok, j } = await post({ action: 'find', query: 'Karas restaurant Limenas Thassos' });
    setBusy('');
    if (!ok) return toast(j.error || L("Google did not answer."));
    setPlaces(j.places);
  }
  async function pick(p: Place) {
    const { ok, j } = await post({ action: 'save', placeId: p.id });
    if (!ok) return toast(j.error || L("Could not save."));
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
    toast(on ? L("Google reviews are shown on the site") : L("Google reviews are hidden"));
    load();
  }
  async function remove() {
    if (!window.confirm(L("Remove the Google key? Google reviews will stop showing on the site."))) return;
    await post({ action: 'remove' });
    setResult('');
    load();
  }

  return (
    <div className="card">
      <div className="row" style={{ marginBottom: 6 }}>
        <h2 style={{ margin: 0 }}>{L("Google reviews (automatic)")}</h2>
        <button className="b sm" style={{ marginLeft: 'auto' }} onClick={() => setHelp((v) => !v)}>{help ? L("Hide steps") : L("How to get a key")}</button>
      </div>
      <p className="muted" style={{ marginTop: 0 }}>
        {L("When this is set up, the site shows the newest 5-star reviews from Google by itself, with the guest's name and photo, and refreshes them every day. Google gives up to 5 reviews at a time. Your own postcards below still show after them.")}
      </p>

      {help && (
        <ol className="steps">
          <li>{L("On a computer, open")} <b>{L("console.cloud.google.com")}</b> {L("and sign in with the Google account of the restaurant.")}</li>
          <li>{L("At the top, create a new project and call it")} <b>{L("Karas website")}</b>.</li>
          <li>{L("Open")} <b>{L("Billing")}</b> {L("and add a card. Google asks for one, but one check a day stays inside the free monthly allowance.")}</li>
          <li>{L("Open")} <b>{L("APIs and services, Library")}</b>{L(", search for")} <b>{L("Places API (New)")}</b> {L("and press")} <b>{L("Enable")}</b>.</li>
          <li>{L("Open")} <b>{L("APIs and services, Credentials")}</b>{L(", press")} <b>{L("Create credentials, API key")}</b>{L(", and copy the key (it starts with AIza).")}</li>
          <li>{L("On the key, choose")} <b>{L("Restrict key")}</b> {L("and tick only")} <b>{L("Places API (New)")}</b>{L(". This keeps it safe.")}</li>
          <li>{L("Paste the key below and press")} <b>{L("Save key")}</b>{L(". Then pick Karas from the list.")}</li>
        </ol>
      )}

      {err && <p className="err">{err}</p>}
      {conf && (
        <>
          <label className="f" style={{ marginBottom: 8 }}>
            {conf.hasKey ? `Saved key: ${conf.key} (paste a new one to replace it)` : 'Google API key'}
            <input className="in" type="password" autoComplete="off" spellCheck={false} value={key} onChange={(e) => setKey(e.target.value)} placeholder={L("AIza...")} />
          </label>
          <div className="row">
            <button className="b p" onClick={saveKey} disabled={busy === 'key'}>{busy === 'key' ? L("Saving...") : L("Save key")}</button>
            {conf.hasKey && <button className="b" onClick={find} disabled={busy === 'find'}>{busy === 'find' ? L("Searching...") : conf.placeId ? L("Pick the restaurant again") : L("Find Karas on Google")}</button>}
            {conf.hasKey && conf.placeId && <button className="b" onClick={test} disabled={busy === 'test'}>{busy === 'test' ? L("Checking...") : L("Test now")}</button>}
          </div>

          {places && (
            <div className="lst" style={{ marginTop: 10 }}>
              <p className="muted" style={{ margin: 0 }}>{L("Tap the right one:")}</p>
              {places.length === 0 && <p className="muted">{L("Nothing found. Check that Places API (New) is enabled for this key.")}</p>}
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
              <label className="check"><input type="checkbox" checked={conf.on} onChange={(e) => toggle(e.target.checked)} /> {L("Show Google reviews on the site")}</label>
              <button className="b sm bad" style={{ marginLeft: 'auto' }} onClick={remove}>{L("Remove key")}</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
