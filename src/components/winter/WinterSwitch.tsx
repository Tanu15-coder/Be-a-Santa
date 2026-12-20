import { setWinterEffects, useMotion } from "./effects";

export function WinterSwitch() {
  const on = useMotion() !== "off";
  return (
    <button type="button" className="winter-switch" role="switch" aria-checked={on} onClick={() => setWinterEffects(!on)}>
      <span className="winter-knob" aria-hidden="true" />
      Winter effects {on ? "on" : "off"}
    </button>
  );
}
