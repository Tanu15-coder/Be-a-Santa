import { useEffect, useId, useRef, useState } from "react";
import QRCode from "qrcode";
import { formatRupees } from "../../lib/money";

const SCAN_MS = 5000;
const RECEIVED_MS = 1800;

/** Plain text rather than a UPI link, so scanning it with a payment app can't pay anyone. */
const qrText = (amountPaise: number) => `Be a Santa demo payment of ${formatRupees(amountPaise)}. Test mode, no real money moves.`;

function Qr({ text }: { text: string }) {
  const { size, data } = QRCode.create(text, { errorCorrectionLevel: "M" }).modules;
  let path = "";
  data.forEach((dark, i) => {
    if (dark) path += `M${i % size} ${Math.floor(i / size)}h1v1h-1z`;
  });
  return (
    <svg className="pay-qr" viewBox={`-3 -3 ${size + 6} ${size + 6}`} role="img" aria-label="Demo QR code" shapeRendering="crispEdges">
      <path d={`M-3 -3h${size + 6}v${size + 6}h-${size + 6}z`} fill="#fff" />
      <path d={path} fill="#12302a" />
    </svg>
  );
}

/**
 * The prototype's payment step. It stands in for a payment provider: the QR shows for five seconds, then
 * the gift is recorded. "Received" appears only once the gift really is saved.
 */
export function DemoPayment({ amountPaise, pay, onDone, onClose }: { amountPaise: number; pay(): Promise<boolean>; onDone(): void; onClose(): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [stage, setStage] = useState<"scan" | "saving" | "received">("scan");
  const handlers = useRef({ pay, onDone, onClose });
  useEffect(() => {
    handlers.current = { pay, onDone, onClose };
  });

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    const timer = setTimeout(() => {
      setStage("saving");
      void handlers.current.pay().then((saved) => (saved ? setStage("received") : handlers.current.onClose()));
    }, SCAN_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (stage !== "received") return;
    const timer = setTimeout(() => handlers.current.onDone(), RECEIVED_MS);
    return () => clearTimeout(timer);
  }, [stage]);

  return (
    <dialog
      ref={ref} className="confirm pay" aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        if (stage === "scan") onClose();
      }}
    >
      <p className="pay-mode">Demo payment: no real money moves</p>
      <h2 id={id}>{stage === "received" ? "Payment received" : `Scan to pay ${formatRupees(amountPaise)}`}</h2>
      {stage === "received" ? (
        <svg className="pay-qr pay-tick" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="40" fill="var(--pine)" />
          <path d="M31 51l13 13 26-28" fill="none" stroke="var(--snow)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : (
        <Qr text={qrText(amountPaise)} />
      )}
      <p aria-live="polite">
        {stage === "scan" ? "Waiting for payment…" : stage === "saving" ? "Confirming…" : `${formatRupees(amountPaise)} is on its way to the need.`}
      </p>
      <p className="pub-small pay-note">In future, this step will use a payment gateway such as Razorpay, with UPI, cards and net banking.</p>
      {stage === "scan" && <button type="button" className="button button-quiet" onClick={onClose}>Cancel</button>}
    </dialog>
  );
}
