import { useEffect, useRef } from "react";
import type { PayoutLine } from "../lib/backend";
import { formatRupees } from "../lib/money";
import { currentMotion } from "./winter/effects";
import { SackSleigh } from "./winter/Sleigh";

type Stop = PayoutLine & { paid: boolean; leftPaise: number };

function routeStops(funded: PayoutLine[], skipped: PayoutLine[], startPaise: number): Stop[] {
  const paid = new Set(funded.map((line) => line.entryId));
  let leftPaise = startPaise;
  return [...funded, ...skipped]
    .sort((a, b) => b.score - a.score)
    .map((line) => {
      const isPaid = paid.has(line.entryId);
      if (isPaid) leftPaise -= line.amountPaise;
      return { ...line, paid: isPaid, leftPaise };
    });
}

export function PayoutRoute({
  funded, skipped, startPaise, travel = false,
}: {
  funded: PayoutLine[];
  skipped: PayoutLine[];
  startPaise: number;
  travel?: boolean;
}) {
  const stops = routeStops(funded, skipped, startPaise);
  const list = useRef<HTMLOListElement>(null);
  const sleigh = useRef<HTMLDivElement>(null);
  const amounts = stops.map((stop) => stop.leftPaise).join();

  useEffect(() => {
    const rows = Array.from(list.current?.children ?? []) as HTMLElement[];
    const vehicle = sleigh.current;
    if (!vehicle || !rows.length) return;
    const lefts = amounts.split(",").map(Number);
    const middle = (row: HTMLElement) => row.offsetTop + row.offsetHeight / 2 - vehicle.offsetHeight / 2;
    const sack = vehicle.querySelector<SVGGElement>(".sack-shrink");
    const size = (paise: number) => 0.35 + 0.65 * (startPaise > 0 ? Math.max(0, paise) / startPaise : 0);
    vehicle.style.transform = `translateY(${middle(rows[travel ? rows.length - 1 : 0])}px)`;
    if (sack) sack.style.transform = `scale(${travel ? size(lefts[lefts.length - 1]) : 1})`;
    if (!travel || currentMotion() !== "on") return;

    const duration = 1500;
    const each = 1 / rows.length;
    const drive: Keyframe[] = [];
    const shrink: Keyframe[] = [{ transform: "scale(1)", offset: 0 }];
    rows.forEach((row, i) => {
      const transform = `translateY(${middle(row)}px)`;
      drive.push({ transform, offset: i * each }, { transform, offset: (i + 0.55) * each });
      shrink.push(
        { transform: `scale(${size(i ? lefts[i - 1] : startPaise)})`, offset: (i + 0.2) * each },
        { transform: `scale(${size(lefts[i])})`, offset: (i + 0.5) * each },
      );
    });
    const running = [
      vehicle.animate(drive, { duration, easing: "linear" }),
      sack?.animate(shrink, { duration }),
      ...rows.map((row, i) =>
        row.querySelector(".route-result")?.animate(
          [{ opacity: 0, transform: "scale(1.6)" }, { opacity: 1, transform: "none" }],
          { duration: 180, delay: (i + 0.3) * each * duration, fill: "backwards", easing: "ease-out" },
        ),
      ),
    ];
    return () => running.forEach((animation) => animation?.cancel());
  }, [amounts, startPaise, travel]);

  return (
    <div className="route">
      <div className="route-sleigh" ref={sleigh}><SackSleigh /></div>
      <ol className="route-stops" ref={list}>
        {stops.map((stop, i) => (
          <li key={stop.entryId} data-paid={stop.paid}>
            <span className="route-rank">{i + 1}</span>
            <span className="route-what">
              <strong>{stop.item}</strong>
              <span>{stop.ngoName}, score {stop.score}</span>
            </span>
            <span className="route-result">
              <strong>{formatRupees(stop.amountPaise)}</strong>
              <span>{stop.paid ? "Funded" : "Skipped"}</span>
            </span>
            <span className="route-left">
              {stop.paid ? `${formatRupees(stop.leftPaise)} left in the fund` : `The fund has ${formatRupees(stop.leftPaise)}, so it passes this one`}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
