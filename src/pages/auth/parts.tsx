import { useState, type ReactNode } from "react";
import { Field } from "../../components/ui";
import { Drift, Speech } from "../../components/winter/Decor";
import { usePauseOffscreen } from "../../components/winter/effects";
import { Snow } from "../../components/winter/Snow";

export function Gate({ speech, art, eyes = "open", children }: { speech: string; art: ReactNode; eyes?: Eyes; children: ReactNode }) {
  const ref = usePauseOffscreen<HTMLDivElement>();
  return (
    <div className="gate full">
      <div className="gate-night" ref={ref} data-eyes={eyes} aria-hidden="true">
        <Snow />
        <div className="gate-art">
          <Speech>{speech}</Speech>
          {art}
        </div>
        <Drift />
      </div>
      <div className="gate-form">{children}</div>
    </div>
  );
}

export type Eyes = "open" | "covered" | "peek";

export function PasswordField({
  value, autoComplete, hint, minLength, onChange, onEyes,
}: {
  value: string;
  autoComplete: "current-password" | "new-password";
  hint?: string;
  minLength?: number;
  onChange(value: string): void;
  onEyes?(eyes: Eyes): void;
}) {
  const [shown, setShown] = useState(false);
  return (
    <Field label="Password" hint={hint}>
      {(p) => (
        <div
          className="password"
          onFocus={() => onEyes?.(shown ? "peek" : "covered")}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) onEyes?.("open");
          }}
        >
          <input {...p} type={shown ? "text" : "password"} autoComplete={autoComplete} minLength={minLength} required value={value} onChange={(e) => onChange(e.target.value)} />
          <button
            type="button"
            aria-pressed={shown}
            onClick={() => {
              setShown(!shown);
              onEyes?.(shown ? "covered" : "peek");
            }}
          >
            {shown ? "Hide" : "Show"}<span className="sr-only"> password</span>
          </button>
        </div>
      )}
    </Field>
  );
}
