"use client";

import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cx } from "@/shared/lib";
import styles from "./Toast.module.css";

export type ToastVariant = "success" | "error" | "warning" | "info";

export type ToastOptions = {
  variant?: ToastVariant;
  message: string;
  /** Durée d'affichage en ms ; 0 = reste jusqu'à fermeture. Par défaut : 6000, et jamais de disparition automatique pour une erreur. */
  duration?: number;
};

type ToastItem = Required<Pick<ToastOptions, "variant" | "message">> & { id: number; duration: number };

type ToastContextValue = {
  show: (options: ToastOptions) => number;
  dismiss: (id: number) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const DEFAULT_DURATION_MS = 6000;
const ICONS = { success: CircleCheck, error: CircleAlert, warning: TriangleAlert, info: Info } as const;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setToasts(current => current.filter(toast => toast.id !== id)), []);

  const show = useCallback((options: ToastOptions) => {
    const id = nextId.current++;
    const variant = options.variant ?? "info";
    const duration = options.duration ?? (variant === "error" ? 0 : DEFAULT_DURATION_MS);
    setToasts(current => [...current, { id, variant, message: options.message, duration }]);
    return id;
  }, []);

  const value = useMemo(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className={styles.region} role="region" aria-label="Notifications">
        {toasts.map(toast => (
          <ToastView key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastView({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: number) => void }) {
  const Icon = ICONS[toast.variant];
  const [paused, setPaused] = useState(false);

  // La disparition automatique est suspendue au survol et au focus (WCAG 2.2.1 : le temps de lecture est ajustable).
  useEffect(() => {
    if (toast.duration === 0 || paused) return;
    const timer = setTimeout(() => onDismiss(toast.id), toast.duration);
    return () => clearTimeout(timer);
  }, [toast.duration, toast.id, paused, onDismiss]);

  return (
    <div
      role={toast.variant === "error" ? "alert" : "status"}
      className={cx(styles.toast, styles[toast.variant])}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={event => {
        if (event.key === "Escape") onDismiss(toast.id);
      }}
    >
      <Icon className={styles.icon} size={20} aria-hidden="true" focusable="false" />
      <p className={styles.message}>{toast.message}</p>
      <button type="button" className={styles.close} onClick={() => onDismiss(toast.id)} aria-label="Fermer la notification">
        <X size={18} aria-hidden="true" focusable="false" />
      </button>
    </div>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast doit être utilisé dans un <ToastProvider>.");
  return context;
}
