"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

type Toast = {
  id: number;
  message: string;
  /** e.g. Undo. The toast closes once it has run. */
  action?: { label: string; run: () => Promise<void> | void };
};

const ToastContext = createContext<(t: Omit<Toast, "id">) => void>(() => {});

/** Show a short message at the bottom of the screen. */
export function useToast() {
  return useContext(ToastContext);
}

const VISIBLE_MS = 5000;

/** One toast at a time; a new one replaces the old. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const nextId = useRef(0);

  const show = useCallback((t: Omit<Toast, "id">) => {
    setToast({ ...t, id: ++nextId.current });
  }, []);
  const close = useCallback((id: number) => {
    setToast((cur) => (cur?.id === id ? null : cur));
  }, []);

  return (
    <ToastContext value={show}>
      {children}
      {/* Kept mounted so screen readers announce each new message. */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4"
      >
        {toast && <ToastView key={toast.id} toast={toast} close={close} />}
      </div>
    </ToastContext>
  );
}

function ToastView({
  toast,
  close,
}: {
  toast: Toast;
  close: (id: number) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [paused, setPaused] = useState(false);

  // Close after a few seconds, unless the mouse or keyboard focus is on it.
  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => close(toast.id), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [paused, close, toast.id]);

  return (
    <div
      role="status"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="toast-in pointer-events-auto flex items-center gap-1 rounded-xl bg-ink py-1.5 pr-1.5 pl-4 text-sm text-paper shadow-lg"
    >
      <span>{toast.message}</span>
      {toast.action && (
        <>
          <span aria-hidden className="opacity-50">
            ·
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await toast.action!.run();
              } finally {
                close(toast.id);
              }
            }}
            className="rounded-lg px-2.5 py-1 font-medium underline-offset-4 transition-colors hover:bg-paper/15 disabled:opacity-60"
          >
            {toast.action.label}
          </button>
        </>
      )}
    </div>
  );
}
