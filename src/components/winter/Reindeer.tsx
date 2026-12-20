export type ReindeerPose = "trotting" | "peeking" | "sleeping" | "hiding" | "map";

function Antler({ flip = false }: { flip?: boolean }) {
  return (
    <path
      d="M0 0C-6 -18 -18 -26 -22 -46M-8 -20C-18 -22 -30 -22 -38 -32"
      transform={flip ? "scale(-1 1)" : undefined}
      fill="none"
      stroke="var(--fawn-deep)"
      strokeWidth="9"
      strokeLinecap="round"
    />
  );
}

function Leg({ x, y, name, back = false }: { x: number; y: number; name: string; back?: boolean }) {
  const colour = back ? "var(--fawn-deep)" : "var(--fawn)";
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={`leg ${name}`}>
        <path d="M0 0C4 22 -4 34 2 62" fill="none" stroke={colour} strokeWidth="15" strokeLinecap="round" />
        <path d="M-7 56H11L13 72H-7Z" fill="var(--ink)" />
      </g>
    </g>
  );
}

export function TrottingReindeer({ scarf = "var(--berry)", legs = true }: { scarf?: string; legs?: boolean }) {
  return (
    <g className="reindeer-trot">
      {legs && (
        <>
          <Leg x={74} y={158} name="leg-b" back />
          <Leg x={154} y={158} name="leg-a" back />
        </>
      )}
      <path className="tail" d="M42 124C24 112 18 100 26 94C38 92 50 104 54 116Z" fill="var(--snow)" />
      <path d="M44 138C42 106 74 102 106 106C130 108 140 102 152 88L186 108C188 140 180 172 146 176C112 182 48 186 44 138Z" fill="var(--fawn)" />
      <path d="M186 108C188 140 180 172 146 176C124 180 88 182 66 172C110 172 152 160 162 94Z" fill="var(--fawn-deep)" />
      {legs && (
        <>
          <Leg x={62} y={156} name="leg-a" />
          <Leg x={142} y={158} name="leg-b" />
        </>
      )}
      <path d="M146 96L170 52L206 72L188 116Z" fill="var(--fawn)" />
      <g transform="translate(184 40) rotate(14)"><Antler /></g>
      <g transform="translate(198 40) rotate(40)"><Antler /></g>
      <ellipse cx="168" cy="52" rx="20" ry="9" transform="rotate(24 168 52)" fill="var(--fawn-deep)" />
      <path d="M176 44C188 30 212 34 222 48C240 54 258 60 258 74C258 90 240 94 222 90C200 92 176 84 172 66Z" fill="var(--fawn)" />
      <path d="M222 48C240 54 258 60 258 74C258 90 240 94 222 90C232 80 234 62 222 48Z" fill="#d9a878" />
      <ellipse cx="252" cy="68" rx="9" ry="7" fill="var(--ink)" />
      <circle cx="207" cy="58" r="5" fill="var(--ink)" />
      <path d="M226 80Q234 85 243 80" fill="none" stroke="var(--fawn-deep)" strokeWidth="4" strokeLinecap="round" />
      <g className="scarf-tails">
        <path d="M152 92C128 84 112 96 88 84L84 102C108 112 130 104 152 110Z" fill={scarf} />
        <path d="M150 100C130 104 116 118 98 114L98 130C122 134 138 120 154 114Z" fill={scarf} opacity=".82" />
      </g>
      <path d="M146 84C160 98 178 106 196 106L192 122C172 124 152 112 140 98Z" fill={scarf} />
    </g>
  );
}

function FrontHead({ asleep = false }: { asleep?: boolean }) {
  return (
    <g className="reindeer-head">
      <g transform="translate(78 42)"><Antler /></g>
      <g transform="translate(122 42)"><Antler flip /></g>
      <ellipse className="ear ear-left" cx="48" cy="62" rx="22" ry="11" transform="rotate(18 48 62)" fill="var(--fawn)" />
      <ellipse className="ear ear-right" cx="152" cy="62" rx="22" ry="11" transform="rotate(-18 152 62)" fill="var(--fawn-deep)" />
      <path d="M100 32C132 32 144 56 140 84C138 100 134 108 132 120C130 142 116 150 100 150S70 142 68 120C66 108 62 100 60 84C56 56 68 32 100 32Z" fill="var(--fawn)" />
      <path d="M100 32C132 32 144 56 140 84C138 100 134 108 132 120C130 142 116 150 100 150C122 130 126 60 100 32Z" fill="var(--fawn-deep)" />
      <ellipse cx="100" cy="122" rx="30" ry="26" fill="#d9a878" />
      <ellipse cx="100" cy="108" rx="13" ry="9" fill="var(--ink)" />
      <path d="M90 130Q100 138 110 130" fill="none" stroke="var(--fawn-deep)" strokeWidth="4" strokeLinecap="round" />
      {asleep ? (
        <path d="M74 80Q81 86 88 80M112 80Q119 86 126 80" fill="none" stroke="var(--ink)" strokeWidth="4.5" strokeLinecap="round" />
      ) : (
        <g className="reindeer-eyes" fill="var(--ink)">
          <circle cx="81" cy="79" r="5.5" />
          <circle cx="119" cy="79" r="5.5" />
        </g>
      )}
    </g>
  );
}

function Hoof({ x, y, turn = 0 }: { x: number; y: number; turn?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path d="M-14 -10A14 14 0 0 1 14 -10V60H-14Z" fill="var(--fawn)" />
      <path d="M4 -24A14 14 0 0 1 14 -10V60H4Z" fill="var(--fawn-deep)" />
      <path d="M-15 -6V-12A15 15 0 0 1 15 -12V-6Z" fill="var(--ink)" />
    </g>
  );
}

export function Reindeer({ pose, className = "" }: { pose: ReindeerPose; className?: string }) {
  if (pose === "trotting") {
    return (
      <svg className={`character ${className}`} viewBox="10 -20 254 256" aria-hidden="true" focusable="false">
        <TrottingReindeer />
      </svg>
    );
  }
  if (pose === "peeking") {
    return (
      <svg className={`character ${className}`} viewBox="20 -12 160 136" aria-hidden="true" focusable="false">
        <FrontHead />
        <path d="M42 124V112A13 13 0 0 1 68 112V124Z" fill="var(--ink)" />
        <path d="M132 124V112A13 13 0 0 1 158 112V124Z" fill="var(--ink)" />
      </svg>
    );
  }
  if (pose === "sleeping") {
    return (
      <svg className={`character reindeer-sleeping ${className}`} viewBox="0 0 320 190" aria-hidden="true" focusable="false">
        <ellipse cx="166" cy="176" rx="150" ry="14" fill="var(--mint)" />
        <path className="sleep-body" d="M60 150C56 90 108 64 170 66C238 68 288 104 286 150C284 176 250 180 172 180S62 178 60 150Z" fill="var(--fawn)" />
        <path d="M196 68C250 76 288 108 286 150C284 176 250 180 190 180C236 160 244 100 196 68Z" fill="var(--fawn-deep)" />
        <path d="M92 96C112 72 140 58 178 60C226 60 262 82 276 110C262 118 254 104 240 110C226 116 218 100 202 104C186 108 178 96 160 102C142 108 132 96 116 104C106 108 98 106 92 96Z" fill="var(--snow)" />
        <path d="M44 124C70 140 98 142 124 130L128 148C98 164 64 162 38 146Z" fill="var(--berry)" />
        <g transform="translate(-8 34) rotate(-9 90 90) scale(.86)"><FrontHead asleep /></g>
        <path d="M188 168H246A10 10 0 0 1 246 184H188Z" fill="var(--fawn)" />
        <path d="M236 168H248A8 8 0 0 1 248 184H236Z" fill="var(--ink)" />
        <g className="sleep-z" fill="var(--pine)" fontFamily="var(--accent)" fontWeight="700">
          <text x="150" y="46" fontSize="26">z</text>
          <text x="172" y="30" fontSize="32">z</text>
          <text x="198" y="20" fontSize="22">z</text>
        </g>
      </svg>
    );
  }
  if (pose === "map") {
    return (
      <svg className={`character ${className}`} viewBox="0 -14 220 264" aria-hidden="true" focusable="false">
        <path d="M60 250C56 190 70 148 110 148S164 190 160 250Z" fill="var(--fawn)" />
        <path d="M124 150C156 160 164 200 160 250H128C142 214 140 176 124 150Z" fill="var(--fawn-deep)" />
        <path d="M72 140C92 158 128 158 148 140L154 160C128 180 92 180 66 160Z" fill="var(--berry)" />
        <g transform="translate(10 4)"><FrontHead /></g>
        <g transform="rotate(180 110 206)">
          <path d="M30 176L70 166L110 176L150 166L190 176V242L150 232L110 242L70 232L30 242Z" fill="var(--snow)" />
          <path d="M70 166L110 176V242L70 232ZM150 166L190 176V242L150 232Z" fill="var(--mint)" />
          <path d="M44 222C64 196 84 226 104 204S144 190 172 208" fill="none" stroke="var(--berry)" strokeWidth="5" strokeDasharray="9 8" />
          <text x="112" y="194" fontFamily="var(--accent)" fontWeight="700" fontSize="24" fill="var(--pine)">Jaipur</text>
        </g>
        <path d="M22 190H44V218H22A14 14 0 0 1 22 190Z" fill="var(--ink)" />
        <path d="M198 190H176V218H198A14 14 0 0 0 198 190Z" fill="var(--ink)" />
      </svg>
    );
  }
  return (
    <svg className={`character reindeer-hiding ${className}`} viewBox="-10 -14 220 244" aria-hidden="true" focusable="false">
      <path d="M44 230C40 178 58 140 100 140S160 178 156 230Z" fill="var(--fawn)" />
      <path d="M114 142C146 152 160 188 156 230H122C138 198 134 164 114 142Z" fill="var(--fawn-deep)" />
      <FrontHead />
      <path d="M62 138C82 156 118 156 138 138L146 158C120 180 80 180 54 158Z" fill="var(--berry)" />
      <path d="M128 150L146 158L152 206H128Z" fill="var(--berry-deep)" />
      <g className="hoof hoof-left"><Hoof x={58} y={172} turn={-12} /></g>
      <g className="hoof hoof-right"><Hoof x={142} y={172} turn={12} /></g>
    </svg>
  );
}

export function Camel() {
  return (
    <g className="reindeer-trot camel">
      <Leg x={70} y={158} name="leg-b" back />
      <Leg x={142} y={158} name="leg-a" back />
      <path d="M40 130C34 118 26 130 24 146" fill="none" stroke="var(--fawn-deep)" strokeWidth="7" strokeLinecap="round" />
      <path d="M40 142C40 112 66 112 78 92C88 70 112 70 120 92C128 108 144 104 158 120C172 112 170 84 176 58L204 64C204 104 198 170 150 176C112 182 42 182 40 142Z" fill="#d9a878" />
      <path d="M120 92C128 108 144 104 158 120C172 112 178 92 182 60L204 64C204 104 198 170 150 176C120 180 86 182 62 172C120 170 138 138 108 78C114 80 118 86 120 92Z" fill="var(--fawn)" />
      <path d="M66 116C80 96 116 92 134 108L130 142C108 150 88 150 72 142Z" fill="var(--berry)" />
      <path d="M70 130C90 138 112 138 132 128" fill="none" stroke="var(--marigold)" strokeWidth="6" strokeDasharray="2 9" strokeLinecap="round" />
      <Leg x={60} y={158} name="leg-a" />
      <Leg x={132} y={158} name="leg-b" />
      <path d="M170 60C166 38 188 28 206 34C226 38 246 46 246 60C246 76 226 78 208 74C192 78 174 76 170 60Z" fill="#d9a878" />
      <ellipse cx="238" cy="54" rx="6" ry="4.5" fill="var(--ink)" />
      <circle cx="204" cy="48" r="5" fill="var(--ink)" />
      <g transform="translate(182 34) scale(.72)"><Antler /></g>
      <g transform="translate(194 34) rotate(24) scale(.72)"><Antler /></g>
      <path d="M170 40Q188 24 210 34" fill="none" stroke="var(--berry)" strokeWidth="6" strokeLinecap="round" />
      <path d="M172 62Q176 84 200 76" fill="none" stroke="var(--berry)" strokeWidth="5" strokeLinecap="round" />
    </g>
  );
}
