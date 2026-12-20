import { Camel, TrottingReindeer } from "./Reindeer";
import { GiftBox, Sack, SantaFigure } from "./Santa";

function SleighBody() {
  return (
    <g>
      <path d="M18 78C6 44 40 34 50 60C60 92 92 98 130 98H196C212 98 220 84 218 62C232 60 240 70 238 92C234 134 206 148 166 148H92C48 148 28 116 18 78Z" fill="var(--pine)" />
      <path d="M196 98C212 98 220 84 218 62C232 60 240 70 238 92C234 134 206 148 166 148H140C178 140 196 122 196 98Z" fill="var(--pine-deep)" />
      <path d="M54 118C90 130 160 130 210 112" fill="none" stroke="var(--marigold)" strokeWidth="7" strokeLinecap="round" />
      <path d="M82 146V170M176 146V170" stroke="var(--marigold-deep)" strokeWidth="9" />
      <path d="M36 172H232C256 172 264 156 254 144" fill="none" stroke="var(--marigold)" strokeWidth="10" strokeLinecap="round" />
    </g>
  );
}

export function SleighTeam({ silhouette = false, className = "" }: { silhouette?: boolean; className?: string }) {
  return (
    <svg className={`character sleigh-team ${silhouette ? "silhouette" : ""} ${className}`} viewBox="0 -14 1240 264" aria-hidden="true" focusable="false">
      <g transform="translate(0 66)">
        <g transform="translate(18 -54) scale(.66)"><Sack rupee={!silhouette} /></g>
        <g transform="translate(100 -62) scale(.46)"><SantaFigure pose="waving" /></g>
        <SleighBody />
      </g>
      <path d="M232 150C300 168 330 150 400 152H1130" fill="none" stroke="var(--marigold-deep)" strokeWidth="4" />
      <g transform="translate(270 16)"><Camel /></g>
      <g transform="translate(506 10)"><TrottingReindeer scarf="var(--marigold)" /></g>
      <g transform="translate(740 4)"><TrottingReindeer /></g>
      <g transform="translate(974 10)"><TrottingReindeer scarf="var(--pink)" /></g>
    </svg>
  );
}

export function MiniSleigh({ className = "" }: { className?: string }) {
  return (
    <svg className={`character mini-sleigh ${className}`} viewBox="0 -44 530 250" aria-hidden="true" focusable="false">
      <GiftBox x={92} y={44} size={0.9} tone="pine" />
      <GiftBox x={160} y={58} size={0.68} tone="marigold" />
      <SleighBody />
      <path d="M232 110C256 124 276 122 320 118" fill="none" stroke="var(--marigold-deep)" strokeWidth="5" />
      <g transform="translate(268 -28)"><TrottingReindeer /></g>
    </svg>
  );
}

export function SackSleigh({ className = "" }: { className?: string }) {
  return (
    <svg className={`character ${className}`} viewBox="0 -72 270 256" aria-hidden="true" focusable="false">
      <g className="sack-shrink"><g transform="translate(34 -76) scale(.84)"><Sack /></g></g>
      <SleighBody />
    </svg>
  );
}
