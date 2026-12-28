import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: React.ReactNode;
  /** Text on the confirm button, e.g. "Delete". */
  confirmLabel: string;
  /** Show the confirm button in the warn color. */
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * ConfirmDialog
 *
 * Small "Are you sure?" dialog: bottom sheet on phone, centered card on web.
 * Escape or a click outside cancels.
 *
 * @param {ConfirmDialogProps} props
 */
const ConfirmDialog = ({
  open,
  title,
  message,
  confirmLabel,
  danger,
  busy,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) => {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => cancelRef.current?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  // In document.body, so a glass (blurred) panel around it can never trap this fixed layer.
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center md:items-center">
      <button type="button" data-dim aria-label="Cancel" className="absolute inset-0 bg-[#0b0b12]/45" onClick={onCancel} />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex w-full flex-col gap-3 rounded-t-[30px] bg-card p-6 pb-[max(24px,env(safe-area-inset-bottom))] text-foreground md:w-[400px] md:rounded-[30px]"
      >
        <h2 className="text-[22px] font-bold">{title}</h2>
        <div className="text-[15px] text-muted-foreground">{message}</div>
        <div className="mt-2 grid grid-cols-2 gap-2.5">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            data-frost
            className="h-[52px] rounded-[18px] border-[1.5px] border-foreground text-base font-bold"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            data-glossy={danger ? undefined : ""}
            className={`h-[52px] rounded-[18px] text-base font-bold text-white disabled:opacity-60 ${
              danger ? "bg-warn dark:text-[#0b0b12]" : "bg-blue"
            }`}
          >
            {busy ? "Please wait…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ConfirmDialog;
