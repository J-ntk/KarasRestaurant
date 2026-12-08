'use client';
import { useEffect, useState } from 'react';

/**
 * A short sea-blue curtain with the logo on the first visit of a session, then it lifts.
 * Skipped for reduced motion and on later page loads in the same session.
 */
export function Intro() {
  const [state, setState] = useState<'show' | 'out' | 'gone'>('show');
  useEffect(() => {
    if (sessionStorage.getItem('karas-intro') || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setState('gone'); return; }
    sessionStorage.setItem('karas-intro', '1');
    const a = window.setTimeout(() => setState('out'), 900);
    const b = window.setTimeout(() => setState('gone'), 1700);
    return () => { window.clearTimeout(a); window.clearTimeout(b); };
  }, []);
  if (state === 'gone') return null;
  return (
    <div className={`intro ${state === 'out' ? 'out' : ''}`} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="" width={62} height={95} />
      <span>Karas</span>
    </div>
  );
}
