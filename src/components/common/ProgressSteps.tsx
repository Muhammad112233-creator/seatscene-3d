import { Check } from "lucide-react";
import type { MessageKey } from "../../i18n";
import { useI18n } from "../../i18n";

interface Step {
  key: MessageKey;
}

/** Booking progress indicator: Search → Experience → Seats → Review → Confirm. */
export function ProgressSteps({
  steps,
  current,
}: {
  steps: Step[];
  current: number;
}) {
  const { t } = useI18n();
  return (
    <nav aria-label="Booking progress" className="progress-steps">
      {steps.map((s, i) => {
        const state = i < current ? "done" : i === current ? "active" : "";
        return (
          <div key={s.key} style={{ display: "contents" }}>
            {i > 0 && <span className="pstep-sep" aria-hidden />}
            <div
              className={`pstep ${state}`}
              aria-current={i === current ? "step" : undefined}
            >
              <span className="pstep-num">
                {i < current ? <Check size={12} /> : i + 1}
              </span>
              <span>{t(s.key)}</span>
            </div>
          </div>
        );
      })}
    </nav>
  );
}
