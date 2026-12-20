import { useEffect, useRef } from "react";
import { useMotion } from "./effects";

interface Flake {
  x: number;
  y: number;
  radius: number;
  fall: number;
  sway: number;
  phase: number;
  depth: number;
}

const LAYERS = [
  { share: 0.5, radius: 1.4, fall: 22, alpha: 0.5 },
  { share: 0.32, radius: 2.4, fall: 36, alpha: 0.75 },
  { share: 0.18, radius: 3.8, fall: 54, alpha: 0.95 },
];

function makeFlakes(count: number, width: number, height: number): Flake[] {
  return LAYERS.flatMap((layer, depth) =>
    Array.from({ length: Math.round(count * layer.share) }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: layer.radius * (0.75 + Math.random() * 0.5),
      fall: layer.fall * (0.75 + Math.random() * 0.5),
      sway: 6 + Math.random() * 16,
      phase: Math.random() * Math.PI * 2,
      depth,
    })),
  );
}

export function Snow({ density = 1 }: { density?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const motion = useMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || motion === "off") return;

    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    let frame = 0;
    let last = 0;
    let visible = true;

    const draw = (time: number) => {
      const wind = Math.sin(time / 9000) * 14;
      context.clearRect(0, 0, width, height);
      context.fillStyle = "#ffffff";
      LAYERS.forEach((layer, depth) => {
        context.globalAlpha = layer.alpha;
        context.beginPath();
        for (const flake of flakes) {
          if (flake.depth !== depth) continue;
          const x = flake.x + Math.sin(time / 1600 + flake.phase) * flake.sway + wind * (depth + 1) * 0.6;
          context.moveTo(x + flake.radius, flake.y);
          context.arc(x, flake.y, flake.radius, 0, Math.PI * 2);
        }
        context.fill();
      });
    };

    const step = (time: number) => {
      const seconds = Math.min(0.05, (time - last) / 1000);
      last = time;
      for (const flake of flakes) {
        flake.y += flake.fall * seconds;
        if (flake.y > height + 6) {
          flake.y = -6;
          flake.x = Math.random() * width;
        }
      }
      draw(time);
      frame = requestAnimationFrame(step);
    };

    const start = () => {
      cancelAnimationFrame(frame);
      if (motion !== "on" || !visible || document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    };

    const resize = () => {
      const box = canvas.getBoundingClientRect();
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      width = box.width;
      height = box.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const limit = window.innerWidth < 768 ? 60 : 140;
      flakes = makeFlakes(Math.floor(limit * Math.min(1, density)), width, height);
      draw(0);
    };

    const sizes = new ResizeObserver(resize);
    const sight = new IntersectionObserver((records) => {
      visible = records[records.length - 1].isIntersecting;
      start();
    });
    resize();
    sizes.observe(canvas);
    sight.observe(canvas);
    document.addEventListener("visibilitychange", start);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      sight.disconnect();
      document.removeEventListener("visibilitychange", start);
    };
  }, [motion, density]);

  if (motion === "off") return null;
  return <canvas ref={canvasRef} className="snow" aria-hidden="true" />;
}
