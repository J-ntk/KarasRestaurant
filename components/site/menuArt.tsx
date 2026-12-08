/** Line drawings and colours for the menu section cards. Unknown sections get the plate. */
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

const ART: Record<string, React.ReactNode> = {
  bread: <path {...P} d="M6 30c0-9 8-15 18-15s18 6 18 15v5H6z M14 22l2 6 M24 20v7 M34 22l-2 6" />,
  cold: <><path {...P} d="M6 24h36a18 18 0 0 1-36 0z" /><path {...P} d="M16 18c3-3 6-2 8-5 M27 18c2-3 5-3 7-6" /></>,
  hot: <path {...P} d="M24 42c-8 0-12-6-12-12 0-8 8-12 8-20 6 4 4 10 4 10s4-2 4-8c6 6 8 12 8 18 0 6-4 12-12 12z" />,
  salads: <><path {...P} d="M6 24h36a18 18 0 0 1-36 0z" /><path {...P} d="M14 23c0-6 4-10 9-10 M24 23c2-6 6-10 12-10 M20 22c-2-4-1-8 2-11" /></>,
  cheese: <><path {...P} d="M6 32l30-18 6 6v12z M6 32v6h36v-6" /><circle {...P} cx="20" cy="30" r="2" /><circle {...P} cx="31" cy="26" r="1.6" /></>,
  soups: <><path {...P} d="M6 26h36a18 18 0 0 1-36 0z" /><path {...P} d="M18 18c0-3 3-3 3-6 M26 18c0-3 3-3 3-6" /></>,
  pasta: <><path {...P} d="M10 38c8-4 20-4 28 0" /><path {...P} d="M24 34c-6 0-8-4-6-7s8-3 9 1-3 6-6 4 M30 10l-6 20" /></>,
  cooked: <><path {...P} d="M8 20h32v12a8 8 0 0 1-8 8H16a8 8 0 0 1-8-8z M4 22h4 M40 22h4" /><path {...P} d="M18 14c0-3 3-3 3-6 M27 14c0-3 3-3 3-6" /></>,
  special: <path {...P} d="M24 7l5 10 11 1.5-8 7.6 2 11L24 31.8 14 37l2-11-8-7.6 11-1.5z" />,
  seafood: <path {...P} d="M36 14c-10-4-22 2-24 12-1 6 4 10 9 8 4-2 3-7-1-7 M36 14c2 4-2 8-6 7 M12 26l-6 4 M12 30l-5 6 M36 14l6-4 M36 14l5 1" />,
  fish: <><path {...P} d="M5 24c7-9 18-11 27-6l10-6v24l-10-6c-9 5-20 3-27-6z" /><circle cx="15" cy="22" r="1.6" fill="currentColor" /></>,
  grill: <path {...P} d="M6 18h36 M6 24h36 M10 18v12a6 6 0 0 0 6 6h16a6 6 0 0 0 6-6V18 M16 36l-3 6 M32 36l3 6" />,
  king: <path {...P} d="M8 34l-2-18 10 8 8-12 8 12 10-8-2 18z M8 40h32" />,
  wine: <path {...P} d="M16 6h16c0 10-2 16-8 16s-8-6-8-16z M24 22v14 M16 42h16 M17 14h14" />,
  spirits: <path {...P} d="M20 4h8v8l4 6v24H16V18l4-6z M16 28h16" />,
  beer: <path {...P} d="M10 14h22v26H10z M32 20h4a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-4 M10 14c0-4 4-6 6-4 2-4 8-4 10 0 3-2 6 0 6 4 M16 22v12 M22 22v12" />,
  soft: <path {...P} d="M14 14h20l-3 28H17z M24 14l6-10h6 M15 22h18" />,
};
const PLATE = <><circle {...P} cx="24" cy="24" r="16" /><circle {...P} cx="24" cy="24" r="10" /></>;

const COLOUR: Record<string, string> = {
  bread: '#a8743f', cold: '#6f7a45', hot: '#b65a3a', salads: '#4f7d46', cheese: '#c08a2e', soups: '#8a5a2f',
  pasta: '#b65a3a', cooked: '#7a4b2a', special: '#c9437a', seafood: '#1d5fa0', fish: '#2a6f97', grill: '#6b3f22',
  king: '#1b2a3a', wine: '#7b2742', spirits: '#3d6b6b', beer: '#b07b1e', soft: '#2c7a7b',
};
const FALLBACK = ['#1d5fa0', '#6f7a45', '#8a5a2f', '#c9437a', '#b65a3a', '#1b2a3a'];

export function catArt(slug: string) {
  return <svg viewBox="0 0 48 48" aria-hidden="true">{ART[slug] ?? PLATE}</svg>;
}
export function catColour(slug: string, i: number) {
  return COLOUR[slug] ?? FALLBACK[i % FALLBACK.length];
}
