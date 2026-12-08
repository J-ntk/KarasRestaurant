/**
 * Limewash wall details: blue shutters, bougainvillea and a few falling petals.
 * Purely decorative, sits at the edges of a section and never behind text on phones.
 * Petals only move while the section is on screen ([data-anim].run).
 */
type Kind = 'shutter' | 'vine' | 'pot';

const Vine = ({ flip }: { flip?: boolean }) => (
  <svg viewBox="0 0 220 170" className="d-vine" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
    <path d="M220 8C170 14 140 34 116 66S76 120 40 150" fill="none" stroke="#6f7a45" strokeWidth="3" strokeLinecap="round" />
    <path d="M150 30c-6-10-2-20 8-22 2 10-2 18-8 22ZM104 80c-10-4-14-14-8-22 8 4 12 14 8 22ZM70 120c-4-10 0-20 10-22 2 10-2 18-10 22Z" fill="#7d8a4c" />
    <g fill="#e0588f">
      <circle cx="196" cy="14" r="12" /><circle cx="176" cy="28" r="10" /><circle cx="160" cy="14" r="9" /><circle cx="140" cy="44" r="10" />
      <circle cx="124" cy="60" r="9" /><circle cx="186" cy="44" r="8" /><circle cx="210" cy="34" r="9" /><circle cx="98" cy="96" r="8" />
      <circle cx="84" cy="108" r="7" /><circle cx="54" cy="138" r="7" />
    </g>
    <g fill="#c7437a"><circle cx="188" cy="24" r="5" /><circle cx="150" cy="34" r="5" /><circle cx="130" cy="52" r="4" /><circle cx="92" cy="102" r="4" /><circle cx="204" cy="20" r="4" /></g>
  </svg>
);

export function Decor({ kind, side = 'right' }: { kind: Kind; side?: 'left' | 'right' }) {
  return (
    <div className={`decor d-${kind} d-${side}`} aria-hidden="true">
      {kind === 'shutter' && (
        <div className="d-win">
          <span className="d-sh" /><span className="d-sh" />
          <span className="d-sill" />
        </div>
      )}
      {kind === 'vine' && <Vine flip={side === 'left'} />}
      {kind === 'pot' && (
        <svg viewBox="0 0 90 120" className="d-potsvg">
          <path d="M45 70C40 40 20 30 10 10M45 70C48 44 62 30 78 16M45 70C44 52 40 36 44 6" fill="none" stroke="#6f7a45" strokeWidth="3" strokeLinecap="round" />
          <g fill="#7d8a4c"><ellipse cx="14" cy="16" rx="8" ry="4" transform="rotate(40 14 16)" /><ellipse cx="74" cy="20" rx="8" ry="4" transform="rotate(-40 74 20)" /><ellipse cx="44" cy="10" rx="4" ry="8" /><ellipse cx="28" cy="38" rx="8" ry="4" transform="rotate(30 28 38)" /><ellipse cx="60" cy="40" rx="8" ry="4" transform="rotate(-30 60 40)" /></g>
          <g fill="#e0588f"><circle cx="20" cy="22" r="5" /><circle cx="68" cy="26" r="5" /><circle cx="46" cy="16" r="4" /></g>
          <path d="M22 70h46l-6 46H28Z" fill="#b06a3a" /><path d="M18 66h54v10H18Z" fill="#c27b47" />
        </svg>
      )}
      {(kind === 'vine' || kind === 'shutter') && (
        <span className="petals"><i /><i /><i /><i /></span>
      )}
    </div>
  );
}
