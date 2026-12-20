import { GiftBox } from "./Santa";

interface Spot {
  x: number;
  y: number;
}

const WINDOWS: Spot[] = [
  { x: 770, y: 160 }, { x: 500, y: 262 }, { x: 1080, y: 206 }, { x: 110, y: 276 }, { x: 870, y: 160 }, { x: 1330, y: 176 },
  { x: 250, y: 284 }, { x: 770, y: 268 }, { x: 590, y: 262 }, { x: 1170, y: 206 }, { x: 870, y: 268 }, { x: 40, y: 276 },
  { x: 1400, y: 176 }, { x: 330, y: 284 },
];

const ARCH = "M-17 24V-6C-17 -12 -12 -13 -11 -18C-6 -18 -4 -24 0 -28C4 -24 6 -18 11 -18C12 -13 17 -12 17 -6V24Z";

function Jharokha({ x, y, lit, fresh, wall }: Spot & { lit: boolean; fresh: boolean; wall: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-30 -36C-30 -58 -12 -60 0 -72C12 -60 30 -58 30 -36Z" fill={wall} />
      <path d="M-31 -42C-28 -58 -12 -61 0 -73C12 -61 28 -58 31 -42C22 -50 16 -44 8 -51C0 -44 -8 -52 -14 -46C-20 -50 -26 -46 -31 -42Z" fill="var(--snow)" />
      <rect x="-33" y="-38" width="66" height="8" rx="3" fill="var(--pink)" />
      <rect x="-27" y="-30" width="54" height="58" fill={wall} />
      <path d={ARCH} fill="var(--pine-deep)" />
      {lit && <path className={fresh ? "window-lit window-fresh" : "window-lit"} d={ARCH} fill="var(--marigold)" />}
      <path d="M0 -26V24M-17 2H17" stroke={wall} strokeWidth="3" />
      <rect x="-33" y="26" width="66" height="8" rx="3" fill="var(--pink)" />
      <path d="M-24 34H24L10 50H-10Z" fill={wall} />
    </g>
  );
}

function Building({ x, width, top, fill, shade }: { x: number; width: number; top: number; fill: string; shade: string }) {
  const w = (part: number) => x + width * part;
  return (
    <g>
      <rect x={x} y={top} width={width} height={440 - top} fill={fill} />
      <rect x={x + width - 26} y={top} width="26" height={440 - top} fill={shade} />
      <rect x={x - 5} y={top} width={width + 10} height="12" fill="var(--pink)" />
      <path
        d={`M${x - 8} ${top + 3}C${x} ${top - 14} ${w(0.14)} ${top - 24} ${w(0.3)} ${top - 14}S${w(0.55)} ${top - 6} ${w(0.7)} ${top - 20}S${w(1)} ${top - 12} ${x + width + 8} ${top + 3}C${w(0.8)} ${top + 9} ${w(0.7)} ${top - 1} ${w(0.5)} ${top + 6}S${w(0.2)} ${top} ${x - 8} ${top + 3}Z`}
        fill="var(--snow)"
      />
    </g>
  );
}

const BULBS = ["var(--marigold)", "var(--berry)", "var(--pink)", "var(--snow)"];

function Strand({ from, to, sag, start }: { from: Spot; to: Spot; sag: number; start: number }) {
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 + sag * 2 };
  const count = Math.round((to.x - from.x) / 40);
  return (
    <g>
      <path d={`M${from.x} ${from.y}Q${middle.x} ${middle.y} ${to.x} ${to.y}`} fill="none" stroke="var(--pine-deep)" strokeWidth="3" />
      {Array.from({ length: count }, (_, i) => {
        const t = (i + 0.5) / count;
        const x = (1 - t) ** 2 * from.x + 2 * (1 - t) * t * middle.x + t ** 2 * to.x;
        const y = (1 - t) ** 2 * from.y + 2 * (1 - t) * t * middle.y + t ** 2 * to.y;
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <rect x="-3" y="-1" width="6" height="6" fill="var(--pine-deep)" />
            <ellipse className="bulb" cy="11" rx="6" ry="8" fill={BULBS[(i + start) % BULBS.length]} style={{ animationDelay: `${(i + start) * 0.18}s` }} />
          </g>
        );
      })}
    </g>
  );
}

const wallAt = (x: number) => {
  if (x > 1260) return "#2f7a67";
  return x < 180 || (x > 690 && x < 950) ? "#b8384b" : "var(--fawn)";
};

export function Lane({ delivered }: { delivered: number }) {
  const lit = Math.min(WINDOWS.length, delivered);
  const target = WINDOWS[Math.max(0, lit - 1)];
  return (
    <svg className="lane" viewBox="0 0 1440 440" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <path d="M0 300C200 250 340 296 520 262S900 230 1100 262S1320 240 1440 268V440H0Z" fill="#0f3d32" />
      <Building x={0} width={180} top={206} fill="var(--berry-deep)" shade="var(--berry-dark)" />
      <Building x={180} width={220} top={218} fill="var(--fawn-deep)" shade="#6d411b" />
      <Building x={430} width={230} top={194} fill="var(--fawn-deep)" shade="#6d411b" />
      <Building x={1010} width={240} top={128} fill="var(--fawn-deep)" shade="#6d411b" />
      <Building x={690} width={260} top={76} fill="var(--berry-deep)" shade="var(--berry-dark)" />
      <Building x={1260} width={190} top={94} fill="#1f6352" shade="#175041" />
      <path d="M790 410V368C790 344 820 342 820 328C820 342 850 344 850 368V410Z" fill="var(--pine-deep)" />
      <g>
        <rect x="952" y="282" width="190" height="130" fill="var(--pine)" />
        <rect x="1116" y="282" width="26" height="130" fill="#0f3d32" />
        <path d="M940 282C950 264 980 260 1004 268S1060 258 1090 268S1140 266 1154 282L1148 296H946Z" fill="var(--snow)" />
        <path d="M978 412V342C978 318 996 316 1010 308C1024 316 1042 318 1042 342V412Z" fill="var(--marigold)" />
        <path d="M1062 366V342C1062 328 1072 326 1080 320C1088 326 1098 328 1098 342V366Z" fill="var(--marigold)" />
        <path d="M1010 310V412M1080 320V366" stroke="var(--pine)" strokeWidth="4" />
      </g>
      {WINDOWS.map((spot, i) => (
        <Jharokha key={i} {...spot} lit={i < lit} fresh={i === lit - 1} wall={wallAt(spot.x)} />
      ))}
      <Strand from={{ x: -10, y: 196 }} to={{ x: 430, y: 186 }} sag={30} start={0} />
      <Strand from={{ x: 430, y: 186 }} to={{ x: 700, y: 120 }} sag={36} start={11} />
      <Strand from={{ x: 940, y: 112 }} to={{ x: 1270, y: 122 }} sag={40} start={18} />
      <g transform={`translate(${target.x} ${target.y - 40})`}>
        <g className="gift-drop">
          <path d="M-46 -84C-46 -116 -24 -132 0 -132S46 -116 46 -84C36 -92 26 -92 16 -84C8 -92 -8 -92 -16 -84C-26 -92 -36 -92 -46 -84Z" fill="var(--snow)" />
          <path d="M0 -132C24 -132 46 -116 46 -84C36 -92 26 -92 16 -84C18 -104 12 -120 0 -132Z" fill="var(--pink)" />
          <path d="M-44 -84L-5 -36M-16 -84L-2 -36M16 -84L2 -36M44 -84L5 -36" stroke="var(--snow)" strokeWidth="2" />
          <GiftBox y={-14} size={0.44} tone="berry" />
        </g>
      </g>
      <path d="M0 408C140 388 260 402 420 398S720 380 900 396S1240 382 1440 398V440H0Z" fill="var(--mint)" />
      <path d="M0 420C180 400 320 424 520 414S860 400 1040 416S1300 404 1440 418V440H0Z" fill="var(--frost)" />
    </svg>
  );
}
