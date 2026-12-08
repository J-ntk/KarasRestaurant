const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
export const Icon = {
  menu: () => <svg viewBox="0 0 24 24" aria-hidden="true"><path {...P} d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3Z M9 9h6 M9 13h6" /></svg>,
  cal: () => <svg viewBox="0 0 24 24" aria-hidden="true"><rect {...P} x="4" y="5" width="16" height="15" rx="3" /><path {...P} d="M4 10h16M9 3v4M15 3v4" /></svg>,
  pin: () => <svg viewBox="0 0 24 24" aria-hidden="true"><path {...P} d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.4" fill="currentColor" /></svg>,
  phone: () => <svg viewBox="0 0 24 24" aria-hidden="true"><path {...P} d="M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2Z" /></svg>,
  search: () => <svg viewBox="0 0 24 24" aria-hidden="true"><circle {...P} cx="11" cy="11" r="7" /><path {...P} d="m20 20-3.5-3.5" /></svg>,
  burger: () => <svg viewBox="0 0 24 24" width="22" aria-hidden="true"><path {...P} d="M4 7h16M4 12h16M4 17h16" /></svg>,
  wa: () => <svg viewBox="0 0 24 24" width="20" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.2-.2Z" /></svg>,
  fb: () => <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14 8V6.5c0-.8.2-1.2 1.4-1.2H17V2h-2.6C11.3 2 10.5 3.6 10.5 6.2V8H8v3.2h2.5V22H14V11.2h2.7L17 8Z" /></svg>,
  ig: () => <svg viewBox="0 0 24 24" aria-hidden="true"><rect {...P} x="3" y="3" width="18" height="18" rx="5" /><circle {...P} cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" /></svg>,
  tt: () => <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.5 3c.3 2.2 1.7 3.6 4 3.8v3.1a7 7 0 0 1-4-1.3v6.3A6 6 0 1 1 10.4 9v3.2a2.9 2.9 0 1 0 2.9 2.9V3Z" /></svg>,
  chevL: () => <svg viewBox="0 0 24 24" width="20" height="20" className="ic" aria-hidden="true"><path {...P} strokeWidth={2.2} d="m15 5-7 7 7 7" /></svg>,
  chevR: () => <svg viewBox="0 0 24 24" width="20" height="20" className="ic" aria-hidden="true"><path {...P} strokeWidth={2.2} d="m9 5 7 7-7 7" /></svg>,
  up: () => <svg viewBox="0 0 24 24" width="20" height="20" className="ic" aria-hidden="true"><path {...P} strokeWidth={2.2} d="m5 15 7-7 7 7" /></svg>,
  down: () => <svg viewBox="0 0 24 24" width="20" height="20" className="ic" aria-hidden="true"><path {...P} strokeWidth={2.2} d="m5 9 7 7 7-7" /></svg>,
  x: () => <svg viewBox="0 0 24 24" width="20" height="20" className="ic" aria-hidden="true"><path {...P} strokeWidth={2.2} d="M6 6l12 12M18 6 6 18" /></svg>,
  check: () => <svg viewBox="0 0 24 24" width="22" height="22" className="ic" aria-hidden="true"><path {...P} strokeWidth={2.4} d="m5 12.5 4.5 4.5L19 7.5" /></svg>,
  play: () => <svg viewBox="0 0 24 24" width="14" height="14" className="ic" aria-hidden="true"><path fill="currentColor" d="M7 4.5v15l13-7.5Z" /></svg>,
  reel: () => <svg viewBox="0 0 24 24" width="16" height="16" className="ic" aria-hidden="true"><rect {...P} x="3" y="3" width="18" height="18" rx="5" /><path fill="currentColor" d="M10 8.5v7l6-3.5Z" /></svg>,
  note: () => <svg viewBox="0 0 24 24" width="16" height="16" className="ic" aria-hidden="true"><path fill="currentColor" d="M9 17.5a3 3 0 1 1-2-2.8V5l11-2v11.5a3 3 0 1 1-2-2.8V6.4L9 7.7Z" /></svg>,
  dot: () => <svg viewBox="0 0 10 10" width="8" height="8" className="ic" aria-hidden="true"><circle cx="5" cy="5" r="4" fill="currentColor" /></svg>,
};

const STAR = 'M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.3L12 17.1l-5.7 3.1 1.2-6.3-4.7-4.4 6.4-.8Z';
/** Star rating drawn as SVG (no emoji or font glyphs). */
export function Stars({ n, size = 15, label }: { n: number; size?: number; label?: string }) {
  return (
    <span className="stars" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 24 24" width={size} height={size}><path d={STAR} fill={i < Math.round(n) ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
      ))}
    </span>
  );
}
