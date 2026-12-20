import { useId } from "react";

export type SantaPose = "waving" | "sack" | "gift" | "asleep";

export function Sack({ rupee = true }: { rupee?: boolean }) {
  return (
    <g className="sack">
      <path d="M62 26C78 40 92 24 110 36C128 24 142 40 158 26L148 66H72Z" fill="var(--berry)" />
      <path d="M124 32C136 32 146 38 158 26L148 66H118Z" fill="var(--berry-deep)" />
      <path d="M72 62C20 98 2 150 12 196C18 228 60 236 110 236S202 228 208 196C218 150 200 98 148 62Z" fill="var(--berry)" />
      <path d="M148 62C200 98 218 150 208 196C202 228 160 236 124 236C176 206 176 108 128 62Z" fill="var(--berry-deep)" />
      <rect x="62" y="55" width="96" height="15" rx="7.5" fill="var(--marigold)" />
      {rupee && (
        <text x="102" y="184" textAnchor="middle" fontFamily="var(--display)" fontSize="96" fill="var(--marigold)">₹</text>
      )}
    </g>
  );
}

function Mitten({ x, y, flip = false, turn = 0 }: { x: number; y: number; flip?: boolean; turn?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${flip ? -1 : 1} 1)`}>
      <ellipse cx="-17" cy="4" rx="9" ry="13" transform="rotate(-32 -17 4)" fill="var(--berry-dark)" />
      <path d="M-19 14V-8A19 20 0 0 1 19 -8V14Z" fill="var(--berry-deep)" />
      <rect x="-23" y="10" width="46" height="17" rx="8.5" fill="var(--snow)" />
    </g>
  );
}

export function GiftBox({ x = 0, y = 0, size = 1, tone = "pine" }: { x?: number; y?: number; size?: number; tone?: "pine" | "marigold" | "berry" }) {
  const main = { pine: "var(--pine)", marigold: "var(--marigold)", berry: "var(--berry)" }[tone];
  const side = { pine: "var(--pine-deep)", marigold: "var(--marigold-deep)", berry: "var(--berry-deep)" }[tone];
  const band = tone === "marigold" ? "var(--berry)" : "var(--marigold)";
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <rect x="-46" y="-34" width="92" height="70" rx="7" fill={main} />
      <path d="M22 -34H39A7 7 0 0 1 46 -27V29A7 7 0 0 1 39 36H22Z" fill={side} />
      <rect x="-9" y="-34" width="18" height="70" fill={band} />
      <rect x="-52" y="-46" width="104" height="20" rx="7" fill={main} />
      <path d="M24 -46H45A7 7 0 0 1 52 -39V-33A7 7 0 0 1 45 -26H24Z" fill={side} />
      <rect x="-9" y="-46" width="18" height="20" fill={band} />
      <path d="M0 -46C-12 -72 -40 -70 -34 -54C-30 -45 -12 -45 0 -46C12 -72 40 -70 34 -54C30 -45 12 -45 0 -46Z" fill={band} />
      <circle cx="0" cy="-48" r="7" fill={side} />
    </g>
  );
}

export function SantaFigure({ pose }: { pose: SantaPose }) {
  const id = useId().replace(/:/g, "");
  const asleep = pose === "asleep";
  return (
    <g className={`santa santa-${pose}`}>
      <defs>
        <clipPath id={`${id}-egg`}>
          <path d="M150 112C214 112 254 196 254 258C254 316 208 340 150 340S46 316 46 258C46 196 86 112 150 112Z" />
        </clipPath>
        <pattern id={`${id}-print`} width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="7" cy="7" r="3.6" fill="var(--berry)" />
          <circle cx="20" cy="20" r="2.2" fill="var(--pine)" />
          <path d="M0 13H26M13 0V26" stroke="var(--marigold-deep)" strokeWidth="1.5" />
        </pattern>
      </defs>
      <path d="M84 326H142V350A8 8 0 0 1 134 358H78A15 15 0 0 1 80 330Z" fill="var(--pine-deep)" />
      <path d="M216 326H158V350A8 8 0 0 0 166 358H222A15 15 0 0 0 220 330Z" fill="var(--pine-deep)" />
      <g clipPath={`url(#${id}-egg)`}>
        <rect x="40" y="100" width="220" height="250" fill="var(--berry)" />
        <path d="M196 100C226 190 222 280 176 350H264V100Z" fill="var(--berry-deep)" />
        <path d="M40 150L104 160C130 210 138 270 128 350H40Z" fill="var(--marigold)" />
        <path d="M260 150L196 160C170 210 162 270 172 350H260Z" fill="var(--marigold)" />
        <path d="M236 150C246 220 240 290 208 350H262V150Z" fill="var(--marigold-deep)" />
        <path d="M40 150L104 160C130 210 138 270 128 350H40Z" fill={`url(#${id}-print)`} />
        <path d="M260 150L196 160C170 210 162 270 172 350H260Z" fill={`url(#${id}-print)`} />
        <path d="M104 160C130 210 138 270 128 350M196 160C170 210 162 270 172 350" fill="none" stroke="var(--snow)" strokeWidth="9" />
        <circle cx="150" cy="284" r="6" fill="var(--snow)" />
        <circle cx="150" cy="312" r="6" fill="var(--snow)" />
      </g>
      <g className="santa-head">
        <ellipse cx="150" cy="122" rx="60" ry="46" fill="#dda26f" />
        <path d="M172 80C214 92 218 140 190 160L170 150Z" fill="#c98b58" />
        <g fill="var(--mint)">
          <circle cx="212" cy="162" r="30" />
          <circle cx="205" cy="200" r="34" />
          <circle cx="172" cy="226" r="36" />
        </g>
        <g fill="var(--snow)">
          <circle cx="92" cy="160" r="30" />
          <circle cx="204" cy="160" r="30" />
          <circle cx="96" cy="197" r="34" />
          <circle cx="196" cy="197" r="34" />
          <circle cx="126" cy="222" r="36" />
          <circle cx="164" cy="222" r="36" />
          <ellipse cx="148" cy="190" rx="62" ry="42" />
        </g>
        <circle cx="104" cy="139" r="11" fill="var(--pink)" />
        <circle cx="196" cy="139" r="11" fill="var(--pink)" />
        <path d="M150 152C128 146 102 152 98 172C116 182 142 176 150 162C158 176 184 182 202 172C198 152 172 146 150 152Z" fill="var(--mint)" />
        <path d="M150 149C128 142 104 148 99 166C116 176 142 171 150 158C158 171 184 176 201 166C196 148 172 142 150 149Z" fill="var(--snow)" />
        <circle cx="150" cy="141" r="12" fill="#c57a4a" />
        {asleep ? (
          <path d="M117 124Q127 132 137 124M163 124Q173 132 183 124" fill="none" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />
        ) : (
          <g className="santa-eyes" fill="var(--ink)">
            <circle cx="127" cy="123" r="6" />
            <circle cx="173" cy="123" r="6" />
          </g>
        )}
        <g className="santa-hat">
          <path d="M92 94C94 44 128 6 176 12C216 17 244 44 248 78C230 62 214 60 202 66C208 76 208 84 208 94Z" fill="var(--berry)" />
          <path d="M176 12C216 17 244 44 248 78C230 62 214 60 202 66C208 76 208 84 208 94H180C188 64 188 36 160 11Z" fill="var(--berry-deep)" />
          <circle className="santa-pompom" cx="250" cy="88" r="18" fill="var(--snow)" />
          <path d="M255 71A18 18 0 0 1 250 106A26 26 0 0 0 255 71Z" fill="var(--mint)" />
          <rect x="80" y="78" width="140" height="32" rx="16" fill="var(--snow)" />
          <path d="M196 78H204A16 16 0 0 1 204 110H182A30 30 0 0 0 196 78Z" fill="var(--mint)" />
        </g>
      </g>
      {pose === "waving" && (
        <>
          <path d="M74 206Q40 244 78 270" fill="none" stroke="var(--berry)" strokeWidth="38" strokeLinecap="round" />
          <Mitten x={92} y={272} turn={110} />
          <g className="santa-arm">
            <path d="M228 208Q274 196 282 146" fill="none" stroke="var(--berry-deep)" strokeWidth="38" strokeLinecap="round" />
            <Mitten x={285} y={116} turn={10} />
          </g>
          <g className="santa-breath" fill="var(--snow)">
            <circle cx="66" cy="150" r="9" />
            <circle cx="48" cy="140" r="12" />
            <circle cx="28" cy="128" r="8" />
          </g>
        </>
      )}
      {pose === "asleep" && (
        <>
          <path d="M72 208Q46 252 92 274" fill="none" stroke="var(--berry)" strokeWidth="38" strokeLinecap="round" />
          <path d="M228 208Q254 252 208 274" fill="none" stroke="var(--berry-deep)" strokeWidth="38" strokeLinecap="round" />
          <Mitten x={114} y={280} turn={96} />
          <Mitten x={186} y={280} turn={-96} flip />
        </>
      )}
      {pose === "gift" && (
        <>
          <GiftBox x={150} y={286} size={1.05} />
          <path d="M68 210Q42 260 84 288" fill="none" stroke="var(--berry)" strokeWidth="38" strokeLinecap="round" />
          <path d="M232 210Q258 260 216 288" fill="none" stroke="var(--berry-deep)" strokeWidth="38" strokeLinecap="round" />
          <Mitten x={100} y={294} turn={84} />
          <Mitten x={200} y={294} turn={-84} flip />
        </>
      )}
      {pose === "sack" && (
        <>
          <path d="M72 208Q46 252 92 274" fill="none" stroke="var(--berry)" strokeWidth="38" strokeLinecap="round" />
          <Mitten x={112} y={280} turn={96} />
          <g className="sack-shrink">
            <g transform="translate(222 92) scale(1.12)"><Sack /></g>
          </g>
          <path d="M232 206Q268 214 304 176" fill="none" stroke="var(--berry-deep)" strokeWidth="38" strokeLinecap="round" />
          <Mitten x={322} y={158} turn={52} />
        </>
      )}
    </g>
  );
}

const FRAMES: Record<SantaPose, string> = {
  waving: "10 0 310 362",
  sack: "20 0 450 362",
  gift: "30 0 250 362",
  asleep: "30 0 250 362",
};

export function Santa({ pose = "waving", className = "" }: { pose?: SantaPose; className?: string }) {
  return (
    <svg className={`character ${className}`} viewBox={FRAMES[pose]} aria-hidden="true" focusable="false">
      <SantaFigure pose={pose} />
    </svg>
  );
}

export function SantaPop({ className = "" }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className={`character santa-pop ${className}`} viewBox="0 0 360 330" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={`${id}-mouth`}><path d="M0 -60H360V190C300 214 60 214 0 190Z" /></clipPath>
      </defs>
      <ellipse cx="180" cy="176" rx="104" ry="20" fill="var(--berry-dark)" />
      <g clipPath={`url(#${id}-mouth)`}>
        <g className="pop-up">
          <g transform="translate(46 2) scale(.9)"><SantaFigure pose="waving" /></g>
        </g>
      </g>
      <g className="pop-gift pop-gift-1"><GiftBox x={52} y={96} size={0.42} tone="berry" /></g>
      <g className="pop-gift pop-gift-2"><GiftBox x={314} y={44} size={0.36} tone="marigold" /></g>
      <g className="pop-gift pop-gift-3"><GiftBox x={98} y={34} size={0.34} tone="berry" /></g>
      <path d="M76 176C40 220 40 276 56 304C66 324 120 328 180 328S294 324 304 304C320 276 320 220 284 176C250 198 110 198 76 176Z" fill="var(--berry)" />
      <path d="M284 176C320 220 320 276 304 304C294 324 240 328 200 328C254 300 262 230 238 190C258 187 274 182 284 176Z" fill="var(--berry-deep)" />
      <path d="M76 176C110 198 250 198 284 176" fill="none" stroke="var(--marigold)" strokeWidth="12" strokeLinecap="round" />
      <text x="172" y="298" textAnchor="middle" fontFamily="var(--display)" fontSize="92" fill="var(--marigold)">₹</text>
    </svg>
  );
}
