"use client";

import { useEffect, useRef, useState } from "react";
import { Trash2 } from "lucide-react";

interface LongPressDeleteButtonProps {
  onConfirmDelete: () => Promise<void> | void;
  disabled?: boolean;
  loading?: boolean;
  holdDurationMs?: number;
}

/**
 * Interactive press-and-hold delete button requiring continuous hold for 2.5 seconds
 * (mouse, touch, or Space/Enter key) before triggering permanent account deletion.
 */
export function LongPressDeleteButton({
  onConfirmDelete,
  disabled = false,
  loading = false,
  holdDurationMs = 2500,
}: LongPressDeleteButtonProps) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [earlyHint, setEarlyHint] = useState(false);

  const startTimeRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  const cancelHold = (showHint: boolean) => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const wasPartial =
      holding && !completedRef.current && startTimeRef.current !== null;
    startTimeRef.current = null;
    setHolding(false);
    setProgress(0);
    if (showHint && wasPartial) {
      setEarlyHint(true);
    }
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const beginHold = () => {
    if (disabled || loading || holding) return;
    completedRef.current = false;
    setEarlyHint(false);
    setHolding(true);
    startTimeRef.current = performance.now();

    const step = (now: number) => {
      if (startTimeRef.current === null) return;
      const elapsed = now - startTimeRef.current;
      const pct = Math.min(100, (elapsed / holdDurationMs) * 100);
      setProgress(pct);

      if (elapsed >= holdDurationMs) {
        completedRef.current = true;
        rafRef.current = null;
        startTimeRef.current = null;
        setHolding(false);
        setProgress(100);
        void Promise.resolve(onConfirmDelete()).finally(() => {
          setProgress(0);
        });
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
  };

  const remainingSec = Math.max(
    0,
    (holdDurationMs * (1 - progress / 100)) / 1000,
  );

  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={disabled || loading}
        onPointerDown={e => {
          if (e.button !== 0 && e.pointerType === "mouse") return;
          beginHold();
        }}
        onPointerUp={() => cancelHold(true)}
        onPointerLeave={() => cancelHold(true)}
        onPointerCancel={() => cancelHold(false)}
        onKeyDown={e => {
          if ((e.key === " " || e.key === "Enter") && !e.repeat) {
            e.preventDefault();
            beginHold();
          }
        }}
        onKeyUp={e => {
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            cancelHold(true);
          }
        }}
        onBlur={() => cancelHold(false)}
        aria-label="Press and hold for 2.5 seconds to permanently delete your account"
        className="relative overflow-hidden h-11 px-4 w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#dc2626]/35 bg-[#fef2f2] text-[#b91c1c] text-[14px] font-medium select-none touch-none transition-colors duration-150 hover:bg-[#fee2e2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dc2626]/40 disabled:opacity-45 disabled:cursor-not-allowed"
      >
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 bg-[#dc2626]/20 transition-none pointer-events-none"
          style={{ width: `${progress}%` }}
        />
        <Trash2 className="relative z-10 w-4 h-4 shrink-0" strokeWidth={1.5} />
        <span className="relative z-10 tabular-nums">
          {loading
            ? "Deleting account..."
            : holding
              ? `Keep holding (${remainingSec.toFixed(1)}s)...`
              : "Hold 2.5s to permanently delete account"}
        </span>
      </button>

      {earlyHint && (
        <p className="text-[12px] text-[#b91c1c]">
          Released too soon — press and hold continuously for 2.5 seconds.
        </p>
      )}
    </div>
  );
}
