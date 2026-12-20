import { useId, useLayoutEffect, useRef, type ReactNode } from "react";

export function ConfirmDialog({
  title, confirmLabel, onConfirm, onClose, children,
}: {
  title: string;
  confirmLabel: string;
  onConfirm(): void;
  onClose(): void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} className="confirm" aria-labelledby={id} onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <h2 id={id}>{title}</h2>
      <div className="confirm-body">{children}</div>
      <div className="row">
        <button type="button" className="button" onClick={() => { onClose(); onConfirm(); }}>{confirmLabel}</button>
        <button type="button" className="button button-quiet" onClick={onClose}>Cancel</button>
      </div>
    </dialog>
  );
}
