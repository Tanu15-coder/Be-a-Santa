import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";

export type Motion = "on" | "still" | "off";

const STORE = "be-a-santa-winter-effects";
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
const listeners = new Set<() => void>();

function readSwitch(): boolean {
  try {
    return localStorage.getItem(STORE) !== "off";
  } catch {
    return true;
  }
}

let switchedOn = readSwitch();

export function currentMotion(): Motion {
  if (!switchedOn) return "off";
  return reduced.matches ? "still" : "on";
}

function publish() {
  document.documentElement.dataset.motion = currentMotion();
  listeners.forEach((listener) => listener());
}

publish();
reduced.addEventListener("change", publish);
document.addEventListener("visibilitychange", () => {
  document.documentElement.dataset.tab = document.hidden ? "hidden" : "shown";
});

export function setWinterEffects(next: boolean) {
  switchedOn = next;
  try {
    localStorage.setItem(STORE, next ? "on" : "off");
  } catch {
    switchedOn = next;
  }
  publish();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useMotion(): Motion {
  return useSyncExternalStore(subscribe, currentMotion);
}

export function useSeen<T extends Element>(): RefObject<T> {
  const ref = useRef<T>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (records) => {
        if (!records.some((record) => record.isIntersecting)) return;
        node.setAttribute("data-seen", "true");
        observer.disconnect();
      },
      { threshold: 0.15 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return ref;
}

export function usePauseOffscreen<T extends Element>(): RefObject<T> {
  const ref = useRef<T>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver((records) => {
      node.setAttribute("data-paused", String(!records[records.length - 1].isIntersecting));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return ref;
}
