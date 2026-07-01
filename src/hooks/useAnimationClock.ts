/**
 * @file useAnimationClock.ts
 * @description Elapsed-time clock driven by requestAnimationFrame, used as a fallback
 * animation source when no external time value is supplied.
 */
import { useEffect, useState } from 'react';

/**
 * Returns the elapsed time in seconds since the clock was enabled, updated every animation frame.
 * @param enabled - When false, the animation loop doesn't run and the clock holds its last value.
 */
export const useAnimationClock = (enabled: boolean = true): number => {
  const [time, setTime] = useState(0);

  useEffect(() => {
    if (!enabled) return;

    let frameId: number;
    const start = performance.now();
    const animate = (now: number) => {
      setTime((now - start) / 1000);
      frameId = requestAnimationFrame(animate);
    };
    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [enabled]);

  return time;
};
