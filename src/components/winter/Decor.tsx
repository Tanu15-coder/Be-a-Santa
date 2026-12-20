import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from "react";
import { formatRupees } from "../../lib/money";
import { currentMotion, usePauseOffscreen, useSeen } from "./effects";
import { Snow } from "./Snow";

export function Drift({ className = "" }: { className?: string }) {
  return (
    <svg className={`drift ${className}`} viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M0 52C90 18 190 12 300 34C380 50 440 66 540 50C660 28 720 4 850 14C960 22 1010 58 1120 54C1240 48 1310 18 1440 40V90H0Z" fill="currentColor" />
    </svg>
  );
}

export function MittenLogo() {
  return (
    <svg className="mitten-logo" viewBox="0 0 60 64" aria-hidden="true" focusable="false">
      <ellipse cx="13" cy="33" rx="8" ry="13" transform="rotate(-34 13 33)" fill="var(--berry-deep)" />
      <path d="M16 46V22A17 18 0 0 1 50 22V46Z" fill="var(--berry)" />
      <path d="M38 6A17 18 0 0 1 50 22V46H38Z" fill="var(--berry-deep)" />
      <path d="M33 36C20 28 22 16 30 19L33 22L36 19C44 16 46 28 33 36Z" fill="var(--pink)" />
      <rect x="11" y="43" width="44" height="17" rx="8.5" fill="var(--snow)" />
    </svg>
  );
}

export function DropHeadline({ text }: { text: string }) {
  const words = text.split(" ");
  const starts = words.map((_, index) => words.slice(0, index).join("").length);
  return (
    <h1 className="drop-headline">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, wordIndex) => (
          <span key={`${word}-${wordIndex}`}>
            <span className="drop-word">
              {[...word].map((letter, letterIndex) => (
                <span
                  key={letterIndex}
                  className="drop-letter"
                  data-letter={letter}
                  style={{ "--i": starts[wordIndex] + letterIndex, "--shift": `${((starts[wordIndex] + letterIndex) % 4) * 0.17}em` } as CSSProperties}
                >
                  {letter}
                </span>
              ))}
            </span>{" "}
          </span>
        ))}
      </span>
    </h1>
  );
}

export function Stitched({ id, children }: { id?: string; children: ReactNode }) {
  const ref = useSeen<HTMLDivElement>();
  const mask = `${useId().replace(/:/g, "")}-sew`;
  return (
    <div className="stitched" ref={ref} data-seen="false">
      <h2 id={id}>{children}</h2>
      <svg viewBox="0 0 240 12" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="240" height="12">
          <path className="sew" d="M0 6H240" pathLength={1} stroke="#fff" strokeWidth="12" />
        </mask>
        <path d="M3 6C40 3 80 9 120 6S200 3 237 6" mask={`url(#${mask})`} fill="none" stroke="var(--berry)" strokeWidth="4" strokeLinecap="round" strokeDasharray="13 9" />
      </svg>
    </div>
  );
}

export function CountUp({ paise }: { paise: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef<number>();
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const from = shown.current ?? 0;
    const finish = () => {
      node.textContent = formatRupees(paise);
      shown.current = paise;
    };
    if (currentMotion() !== "on" || from === paise) {
      finish();
      return;
    }
    const started = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const part = Math.min(1, Math.max(0, (now - started) / 900));
      const eased = 1 - (1 - part) ** 3;
      node.textContent = formatRupees(Math.round((from + (paise - from) * eased) / 100) * 100);
      if (part < 1) frame = requestAnimationFrame(tick);
      else finish();
    });
    return () => cancelAnimationFrame(frame);
  }, [paise]);
  return (
    <span className="nowrap">
      <span className="sr-only">{formatRupees(paise)}</span>
      <span aria-hidden="true" ref={ref} />
    </span>
  );
}

export function Postmark({ day, stamped = false }: { day?: string; stamped?: boolean }) {
  const id = useId().replace(/:/g, "");
  const ref = useSeen<HTMLDivElement>();
  return (
    <div ref={ref} className={`postmark ${stamped ? "postmark-stamp" : ""}`} data-seen="false" role="img" aria-label={`Delivered with proof${day ? `, ${day}` : ""}`}>
      <svg viewBox="0 0 170 170" aria-hidden="true" focusable="false">
        <defs>
          <path id={`${id}-top`} d="M29 85A56 56 0 0 1 141 85" />
          <path id={`${id}-low`} d="M15 85A70 70 0 0 0 155 85" />
        </defs>
        <circle cx="85" cy="85" r="83" fill="var(--snow)" />
        <circle cx="85" cy="85" r="78" fill="none" stroke="var(--berry)" strokeWidth="4" />
        <circle cx="85" cy="85" r="47" fill="none" stroke="var(--berry)" strokeWidth="3" strokeDasharray="5 5" />
        <g fill="var(--berry)" fontFamily="var(--accent)" fontWeight="700">
          <text fontSize="24" textAnchor="middle"><textPath href={`#${id}-top`} startOffset="50%">Delivered</textPath></text>
          <text fontSize="24" textAnchor="middle"><textPath href={`#${id}-low`} startOffset="50%">with proof</textPath></text>
        </g>
        {day ? (
          <text x="85" y="94" textAnchor="middle" fontFamily="var(--display)" fontSize="24" fill="var(--berry)">{day}</text>
        ) : (
          <path d="M66 86L80 100L106 70" fill="none" stroke="var(--berry)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        )}
      </svg>
    </div>
  );
}

export function Speech({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`speech ${className}`}>{children}</p>;
}

export function Hero({
  tone = "pine", kicker, title, children, art, snow = false,
}: {
  tone?: "pine" | "berry" | "night";
  kicker?: ReactNode;
  title: string;
  children?: ReactNode;
  art?: ReactNode;
  snow?: boolean;
}) {
  const ref = usePauseOffscreen<HTMLElement>();
  return (
    <header ref={ref} className={`hero hero-${tone} full`}>
      {snow && <Snow />}
      <div className="hero-inner">
        <div className="hero-words">
          {kicker && <p className="kicker">{kicker}</p>}
          <h1><span className="snowcap">{title}</span></h1>
          {children}
        </div>
        {art && <div className="hero-art">{art}</div>}
      </div>
      <Drift />
    </header>
  );
}

export function Flurry() {
  return (
    <span className="flurry" aria-hidden="true">
      {Array.from({ length: 26 }, (_, i) => (
        <i key={i} style={{ "--y": `${(i * 37) % 100}%`, "--d": `${(i * 53) % 600}ms`, "--s": `${6 + ((i * 7) % 11)}px` } as CSSProperties} />
      ))}
    </span>
  );
}
