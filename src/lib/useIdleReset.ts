import { useCallback, useEffect, useRef, useState } from 'react';
import { kiosk } from '../config';

const ACTIVITY = ['pointerdown', 'keydown', 'touchstart', 'wheel'] as const;

/**
 * Shared-tablet privacy guard: if nobody touches the screen for a while, warn,
 * then wipe the part-completed form so the next patient cannot read it.
 * Inactive while `enabled` is false (welcome screen, and after submission).
 */
export function useIdleReset(enabled: boolean, onTimeout: () => void) {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const deadline = useRef(0);
  const fired = useRef(false);
  const armRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    if (!enabled) {
      setSecondsLeft(null);
      return;
    }

    const arm = () => {
      deadline.current = Date.now() + kiosk.idleTimeoutSeconds * 1000;
      fired.current = false;
      setSecondsLeft(null);
    };
    arm();
    armRef.current = arm;

    for (const evt of ACTIVITY) window.addEventListener(evt, arm, { passive: true });

    const tick = window.setInterval(() => {
      const remaining = Math.ceil((deadline.current - Date.now()) / 1000);
      if (remaining <= 0) {
        if (fired.current) return;
        fired.current = true;
        setSecondsLeft(null);
        onTimeout();
      } else if (remaining <= kiosk.idleWarningSeconds) {
        setSecondsLeft(remaining);
      }
    }, 1000);

    return () => {
      for (const evt of ACTIVITY) window.removeEventListener(evt, arm);
      window.clearInterval(tick);
    };
  }, [enabled, onTimeout]);

  /** Dismiss the warning and restart the countdown. */
  const keepAlive = useCallback(() => armRef.current(), []);

  return { secondsLeft, keepAlive };
}
