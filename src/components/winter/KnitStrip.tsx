import { useEffect, useRef } from "react";
import { currentMotion } from "./effects";

export function KnitStrip({ percent }: { percent: number }) {
  const cover = useRef<HTMLSpanElement>(null);
  const needles = useRef<HTMLSpanElement>(null);
  const bow = useRef<SVGGElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const knitted = useRef(0);
  const full = percent >= 100;

  useEffect(() => {
    const node = root.current;
    const from = Math.min(knitted.current, percent);
    if (!node || !cover.current || !needles.current || percent <= from || currentMotion() !== "on") {
      knitted.current = percent;
      return;
    }
    const part = (percent - from) / percent;
    const stitches = Math.max(4, Math.round((percent - from) / 3));
    const timing = { duration: 400 + stitches * 20, easing: `steps(${stitches}, end)`, fill: "backwards" as const };
    const running = [
      cover.current.animate([{ transform: `scaleX(${part})` }, { transform: "scaleX(0)" }], timing),
      needles.current.animate(
        [{ transform: `translateX(${-part * 100}%)`, opacity: 1 }, { transform: "translateX(0)", opacity: 1 }],
        timing,
      ),
    ];
    if (full && bow.current) {
      running.push(
        bow.current.animate(
          [
            { transform: "scale(.2) rotate(-40deg)", opacity: 0 },
            { transform: "scale(1.35) rotate(8deg)", opacity: 1, offset: 0.6 },
            { transform: "none", opacity: 1 },
          ],
          { duration: 420, delay: timing.duration, easing: "ease-out", fill: "backwards" },
        ),
      );
    }
    running.forEach((animation) => animation.pause());
    let played = false;
    const observer = new IntersectionObserver(
      (records) => {
        if (played || !records.some((record) => record.isIntersecting)) return;
        played = true;
        running.forEach((animation) => animation.play());
        observer.disconnect();
      },
      { threshold: 0.4 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      running.forEach((animation) => animation.cancel());
      knitted.current = played ? percent : from;
    };
  }, [percent, full]);

  return (
    <div className="ribbon" ref={root} role="progressbar" aria-label="Funding" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} data-full={full}>
      <div className="knit-track">
        <div className="knit-fill" style={{ width: `${percent}%` }}>
          <span className="knit-cover" ref={cover} />
        </div>
      </div>
      <div className="knit-needle-run" style={{ width: `${percent}%` }}>
        <span className="knit-needles" ref={needles}>
          <svg viewBox="0 0 60 60" aria-hidden="true" focusable="false">
            <path d="M8 54L44 10M52 54L16 10" stroke="var(--fawn)" strokeWidth="5" strokeLinecap="round" />
            <circle cx="46" cy="8" r="6" fill="var(--marigold)" />
            <circle cx="14" cy="8" r="6" fill="var(--marigold)" />
          </svg>
        </span>
      </div>
      <svg className="knit-bow" viewBox="-4 -2 68 58" aria-hidden="true" focusable="false">
        {full ? (
          <g ref={bow} className="bow-tied">
            <path d="M30 27L10 50L24 48L30 34Z" fill="var(--berry)" />
            <path d="M30 27L50 50L36 48L30 34Z" fill="var(--berry-deep)" />
            <path d="M30 26C18 4 -2 2 2 18C4 32 18 34 30 28Z" fill="var(--berry)" />
            <path d="M30 26C42 4 62 2 58 18C56 32 42 34 30 28Z" fill="var(--berry-deep)" />
            <circle cx="30" cy="27" r="7" fill="var(--berry-dark)" />
          </g>
        ) : (
          <g fill="#b3c6c4">
            <path d="M30 27C20 10 2 10 5 22C8 31 20 32 30 27ZM30 27C40 10 58 10 55 22C52 31 40 32 30 27Z" />
            <path d="M27 28C20 36 22 44 12 52L20 53C28 46 28 38 32 30ZM32 28C40 36 36 46 48 50L42 55C32 48 32 38 28 30Z" />
          </g>
        )}
      </svg>
    </div>
  );
}
