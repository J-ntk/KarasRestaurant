/** Bougainvillea cluster drawn in SVG, hanging over the arch like on a Thassos wall. */
export function Bloom({ className = 'bloom' }: { className?: string }) {
  const petals = [[60, 40, 22], [95, 28, 18], [128, 46, 20], [40, 78, 18], [82, 70, 24], [120, 92, 16], [58, 112, 17], [150, 70, 14], [30, 130, 12], [100, 120, 13]];
  const leaves = [[74, 52], [112, 60], [48, 98], [92, 98], [138, 40]];
  return (
    <svg className={className} viewBox="0 0 190 170" aria-hidden="true">
      <path d="M10 8 C60 20 110 10 180 30" stroke="#6b4a2a" strokeWidth="3" fill="none" />
      {leaves.map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="10" ry="6" fill="#5f7a3d" transform={`rotate(${i * 37} ${x} ${y})`} />)}
      {petals.map(([x, y, r], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={r} fill={['#e0588f', '#ef7fac', '#c9447c'][i % 3]} />
          <circle cx={x - r / 3} cy={y - r / 3} r={r / 3} fill="#fff" opacity=".22" />
        </g>
      ))}
    </svg>
  );
}
