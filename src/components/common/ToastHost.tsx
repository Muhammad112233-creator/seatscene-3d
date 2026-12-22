import { CheckCircle2, Info, AlertTriangle, XCircle } from "lucide-react";
import { useToast } from "../../contexts/ToastContext";

const icons = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
};

export function ToastHost() {
  const { toasts, dismiss } = useToast();
  return (
    <div className="toast-host" aria-live="polite" aria-atomic="false">
      {toasts.map((t) => {
        const Icon = icons[t.tone];
        return (
          <button
            key={t.id}
            className={`toast ${t.tone}`}
            onClick={() => dismiss(t.id)}
            type="button"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              border: 0,
              cursor: "pointer",
            }}
          >
            <Icon size={15} aria-hidden />
            {t.message}
          </button>
        );
      })}
    </div>
  );
}
