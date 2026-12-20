import type { ReactNode } from "react";
import type { ItemKeyword } from "../../types/models";
import { GiftBox } from "./Santa";

const berry = "var(--berry)";
const berryDeep = "var(--berry-deep)";
const pine = "var(--pine)";
const pineDeep = "var(--pine-deep)";
const gold = "var(--marigold)";
const goldDeep = "var(--marigold-deep)";
const snow = "var(--snow)";
const mint = "var(--mint)";
const pink = "var(--pink)";
const fawn = "var(--fawn)";
const fawnDeep = "var(--fawn-deep)";
const ink = "var(--ink)";

const ART: Record<ItemKeyword, ReactNode> = {
  Blanket: (
    <>
      <rect x="24" y="126" width="152" height="40" rx="18" fill={pine} />
      <path d="M134 126H158A20 20 0 0 1 158 166H134Z" fill={pineDeep} />
      <path d="M44 139L54 149L64 139L74 149L84 139L94 149L104 139L114 149L124 139" fill="none" stroke={mint} strokeWidth="5" strokeLinejoin="round" />
      <rect x="30" y="86" width="140" height="40" rx="18" fill={gold} />
      <path d="M130 86H152A20 20 0 0 1 152 126H130Z" fill={goldDeep} />
      <g fill={berry}><circle cx="52" cy="106" r="6" /><circle cx="76" cy="106" r="6" /><circle cx="100" cy="106" r="6" /><circle cx="124" cy="106" r="6" /></g>
      <rect x="26" y="44" width="148" height="42" rx="19" fill={berry} />
      <path d="M132 44H155A21 21 0 0 1 155 86H132Z" fill={berryDeep} />
      <path d="M50 44H74V92L68 100L62 92L56 100L50 92Z" fill={snow} />
      <path d="M92 58V72M108 58V72M85 65H115" stroke={pink} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  Jacket: (
    <>
      <path d="M58 52L24 82C14 92 16 132 22 154L50 152L58 100Z" fill={berry} />
      <path d="M142 52L176 82C186 92 184 132 178 154L150 152L142 100Z" fill={berryDeep} />
      <path d="M24 108L56 112M22 130L53 132" stroke={berryDeep} strokeWidth="4" strokeLinecap="round" />
      <path d="M176 108L145 112M178 130L148 132" stroke="var(--berry-dark)" strokeWidth="4" strokeLinecap="round" />
      <rect x="18" y="148" width="34" height="13" rx="6" fill={ink} />
      <rect x="148" y="148" width="34" height="13" rx="6" fill={ink} />
      <path d="M60 46H140C152 60 152 150 148 166H52C48 150 48 60 60 46Z" fill={berry} />
      <path d="M104 46H140C152 60 152 150 148 166H104Z" fill={berryDeep} />
      <path d="M52 84H98M51 112H98M52 140H98" stroke={berryDeep} strokeWidth="4" strokeLinecap="round" />
      <path d="M108 84H149M108 112H150M108 140H149" stroke="var(--berry-dark)" strokeWidth="4" strokeLinecap="round" />
      <path d="M100 52V166" stroke={gold} strokeWidth="7" />
      <rect x="93" y="76" width="14" height="18" rx="6" fill={goldDeep} />
      <path d="M62 54C58 24 80 14 100 14S142 24 138 54C122 66 78 66 62 54Z" fill={snow} />
      <path d="M78 48C76 32 88 26 100 26S124 32 122 48C112 54 88 54 78 48Z" fill={pineDeep} />
    </>
  ),
  Sweater: (
    <>
      <path d="M62 46L26 72C16 84 16 130 20 156H48L62 104Z" fill={pine} />
      <path d="M138 46L174 72C184 84 184 130 180 156H152L138 104Z" fill={pineDeep} />
      <rect x="17" y="148" width="34" height="14" rx="6" fill={gold} />
      <rect x="149" y="148" width="34" height="14" rx="6" fill={goldDeep} />
      <path d="M62 44H138C148 60 148 150 146 162H54C52 150 52 60 62 44Z" fill={pine} />
      <path d="M116 44H138C148 60 148 150 146 162H116Z" fill={pineDeep} />
      <rect x="52" y="156" width="96" height="15" rx="7" fill={gold} />
      <path d="M53 84L65 96L77 84L89 96L101 84L113 96L125 84L137 96L147 86" fill="none" stroke={snow} strokeWidth="7" strokeLinejoin="round" />
      <path d="M53 124L65 112L77 124L89 112L101 124L113 112L125 124L137 112L147 122" fill="none" stroke={berry} strokeWidth="7" strokeLinejoin="round" />
      <path d="M70 46C72 28 128 28 130 46C120 64 80 64 70 46Z" fill={gold} />
      <path d="M82 47C84 38 116 38 118 47C110 55 90 55 82 47Z" fill={ink} />
    </>
  ),
  Shoes: (
    <>
      <path d="M96 44H146V102C164 110 184 116 184 140V148H96Z" fill={fawnDeep} />
      <rect x="92" y="144" width="96" height="14" rx="7" fill={ink} />
      <path d="M26 56H78V112C98 120 124 124 124 150V158H26Z" fill={fawn} />
      <path d="M60 56H78V112C98 120 124 124 124 150V158H90C92 136 66 128 60 112Z" fill={fawnDeep} />
      <rect x="20" y="154" width="110" height="16" rx="8" fill={ink} />
      <rect x="18" y="40" width="68" height="24" rx="12" fill={snow} />
      <rect x="92" y="30" width="60" height="22" rx="11" fill={mint} />
      <path d="M56 82H84M58 98H86M66 114H96" stroke={gold} strokeWidth="6" strokeLinecap="round" />
    </>
  ),
  Book: (
    <>
      <path d="M22 130H166C176 130 176 162 166 162H22C12 162 12 130 22 130Z" fill={pine} />
      <path d="M30 138H172V154H30Z" fill={snow} />
      <path d="M22 130H60V162H22C12 162 12 130 22 130Z" fill={pineDeep} />
      <path d="M100 52C76 34 44 34 22 44V114C44 104 76 106 100 122Z" fill={snow} />
      <path d="M100 52C124 34 156 34 178 44V114C156 104 124 106 100 122Z" fill={mint} />
      <path d="M16 46L22 44V114C44 104 76 106 100 122C124 106 156 104 178 114V44L184 46V124C156 114 124 116 100 132C76 116 44 114 16 124Z" fill={berry} />
      <path d="M40 60C56 56 72 58 84 64M40 78C56 74 72 76 84 82M116 64C130 58 144 56 160 60M116 82C130 76 144 74 160 78" fill="none" stroke={fawn} strokeWidth="5" strokeLinecap="round" />
      <path d="M140 40H154V72L147 64L140 72Z" fill={gold} />
    </>
  ),
  Toy: (
    <>
      <circle cx="58" cy="40" r="20" fill={fawn} />
      <circle cx="142" cy="40" r="20" fill={fawnDeep} />
      <circle cx="58" cy="40" r="10" fill={pink} />
      <circle cx="142" cy="40" r="10" fill={pink} />
      <ellipse cx="60" cy="166" rx="26" ry="17" fill={fawn} />
      <ellipse cx="140" cy="166" rx="26" ry="17" fill={fawnDeep} />
      <ellipse cx="40" cy="122" rx="17" ry="25" transform="rotate(28 40 122)" fill={fawn} />
      <ellipse cx="160" cy="122" rx="17" ry="25" transform="rotate(-28 160 122)" fill={fawnDeep} />
      <ellipse cx="100" cy="134" rx="50" ry="44" fill={fawn} />
      <path d="M118 93C164 106 162 168 114 177C138 150 138 118 118 93Z" fill={fawnDeep} />
      <ellipse cx="97" cy="140" rx="27" ry="26" fill="#d9a878" />
      <circle cx="100" cy="66" r="46" fill={fawn} />
      <path d="M114 22C158 36 158 98 114 110C134 84 134 48 114 22Z" fill={fawnDeep} />
      <ellipse cx="100" cy="82" rx="22" ry="17" fill="#d9a878" />
      <ellipse cx="100" cy="75" rx="8" ry="6" fill={ink} />
      <circle cx="82" cy="58" r="5" fill={ink} />
      <circle cx="118" cy="58" r="5" fill={ink} />
      <path d="M92 86Q100 92 108 86" fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" />
      <path d="M100 112L70 98V126ZM100 112L130 98V126Z" fill={berry} />
      <circle cx="100" cy="112" r="8" fill={berryDeep} />
    </>
  ),
  Food: (
    <>
      <path className="item-steam" d="M72 62C60 48 84 40 72 24M100 56C88 42 112 34 100 18M128 62C116 48 140 40 128 24" fill="none" stroke={snow} strokeWidth="8" strokeLinecap="round" />
      <ellipse cx="100" cy="92" rx="76" ry="22" fill={goldDeep} />
      <ellipse cx="100" cy="90" rx="64" ry="15" fill={gold} />
      <ellipse cx="82" cy="88" rx="12" ry="5" fill={berry} />
      <ellipse cx="118" cy="92" rx="10" ry="4" fill={pine} />
      <path d="M24 92C24 142 56 164 100 164S176 142 176 92C160 118 40 118 24 92Z" fill={berry} />
      <path d="M176 92C176 142 144 164 108 164C140 152 152 128 154 107C164 103 172 98 176 92Z" fill={berryDeep} />
      <path d="M42 126C70 142 124 144 150 130" fill="none" stroke={gold} strokeWidth="6" strokeDasharray="2 12" strokeLinecap="round" />
      <rect x="66" y="160" width="68" height="14" rx="7" fill={berryDeep} />
    </>
  ),
  Bag: (
    <>
      <path d="M78 42C78 10 122 10 122 42" fill="none" stroke={pineDeep} strokeWidth="10" />
      <rect x="20" y="100" width="28" height="56" rx="13" fill={pineDeep} />
      <rect x="152" y="100" width="28" height="56" rx="13" fill={pineDeep} />
      <path d="M40 84C40 48 68 34 100 34S160 48 160 84V152C160 166 152 172 140 172H60C48 172 40 166 40 152Z" fill={pine} />
      <path d="M120 36C146 42 160 58 160 84V152C160 166 152 172 140 172H120C136 140 138 70 120 36Z" fill={pineDeep} />
      <rect x="54" y="106" width="92" height="52" rx="12" fill={gold} />
      <path d="M120 106H134A12 12 0 0 1 146 118V146A12 12 0 0 1 134 158H120Z" fill={goldDeep} />
      <path d="M62 122H138" stroke={berry} strokeWidth="6" strokeLinecap="round" />
      <rect x="93" y="118" width="14" height="18" rx="6" fill={berry} />
      <path d="M62 80C84 92 116 92 138 80" fill="none" stroke={mint} strokeWidth="6" strokeLinecap="round" />
    </>
  ),
  Other: <GiftBox x={100} y={112} size={1.5} tone="berry" />,
};

export function ItemArt({ keyword, className = "" }: { keyword: ItemKeyword; className?: string }) {
  return (
    <svg className={`item-art ${className}`} viewBox="0 0 200 190" aria-hidden="true" focusable="false">
      <g className="item-art-move">{ART[keyword]}</g>
    </svg>
  );
}
