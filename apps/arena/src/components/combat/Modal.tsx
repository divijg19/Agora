import { type ReactNode, useLayoutEffect, useRef } from "react";

export function Modal({
  label,
  onDismiss,
  children,
}: {
  label: string;
  onDismiss?: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onDismiss?.();
      }}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onDismiss?.();
      }}
      className="arena-modal m-auto bg-transparent text-white backdrop:bg-black/80 backdrop:backdrop-blur-sm"
    >
      {children}
    </dialog>
  );
}
