const WINDOWS = [[46, 78], [86, 78], [126, 78], [46, 128], [126, 128]];

export function House({ lit, className = "" }: { lit: number; className?: string }) {
  return (
    <svg className={`character house ${className}`} viewBox="0 0 190 200" aria-hidden="true" focusable="false">
      <path d="M22 46H168V200H22Z" fill="var(--berry)" />
      <path d="M142 46H168V200H142Z" fill="var(--berry-deep)" />
      <rect x="14" y="42" width="162" height="10" fill="var(--pink)" />
      <path d="M8 42C10 22 34 26 46 18C66 4 86 22 104 14C126 4 140 20 156 20C174 20 184 30 182 42C150 50 120 38 92 44C62 50 36 40 8 42Z" fill="var(--snow)" />
      {WINDOWS.map(([x, y], i) => (
        <g key={i}>
          <path d={`M${x - 13} ${y + 26}V${y + 2}Q${x - 12} ${y - 10} ${x} ${y - 15}Q${x + 12} ${y - 10} ${x + 13} ${y + 2}V${y + 26}Z`} fill={i < lit ? "var(--marigold)" : "var(--pine-deep)"} />
          <path d={`M${x} ${y - 14}V${y + 26}M${x - 13} ${y + 6}H${x + 13}`} stroke={i < lit ? "var(--berry-deep)" : "var(--berry)"} strokeWidth="3" />
          <rect x={x - 17} y={y + 25} width="34" height="6" rx="2" fill="var(--snow)" />
        </g>
      ))}
      <path d="M68 200V146Q70 128 86 120Q102 128 104 146V200Z" fill="var(--pine)" />
      <circle cx="96" cy="166" r="3.5" fill="var(--marigold)" />
    </svg>
  );
}
