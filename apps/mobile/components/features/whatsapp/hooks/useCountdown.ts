import { useEffect, useState } from 'react';
import dayjs from 'dayjs';

const secondsUntil = (target: string | null | undefined) =>
  target ? Math.max(0, dayjs(target).diff(dayjs(), 'second')) : 0;

/** Seconds left until `target` (ISO), ticking every second; 0 once expired or unset. */
export default function useCountdown(target: string | null | undefined) {
  const [secondsLeft, setSecondsLeft] = useState(() => secondsUntil(target));
  const [trackedTarget, setTrackedTarget] = useState(target);

  // Restart from the new expiry when the target changes (adjusting state while rendering).
  if (target !== trackedTarget) {
    setTrackedTarget(target);
    setSecondsLeft(secondsUntil(target));
  }

  useEffect(() => {
    if (!target) return undefined;
    const timer = setInterval(() => {
      const next = secondsUntil(target);
      setSecondsLeft(next);
      if (next <= 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [target]);

  return secondsLeft;
}

export const formatCountdown = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
