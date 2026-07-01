/**
 * @file useDampedVector.ts
 * @description Smoothly interpolates a vector toward a target value over time, using a
 * frame-rate-independent exponential decay.
 * @remarks
 * The displayed value updates via `useEffect` (after commit) rather than being mutated
 * on a ref during render, so the component consuming this hook stays pure. Callers whose
 * parent re-renders every animation frame anyway (e.g. driven by `useAnimationClock`) will
 * see the update on the very next render — an imperceptible one-frame lag at 60fps.
 */
import { useEffect, useRef, useState } from 'react';
import { type Cell } from '../types.js';

/**
 * @param target - The vector to interpolate toward.
 * @param time - Current animation time, in seconds. Drives the frame-rate-independent decay.
 * @param riseRate - Higher values reach the target faster.
 */
export const useDampedVector = (target: Cell, time: number, riseRate: number = 8): Cell => {
  const [value, setValue] = useState<Cell>({ x: 0, y: 0, z: 0 });
  const lastTimeRef = useRef(time);

  useEffect(() => {
    const dt = Math.max(0, time - lastTimeRef.current);
    lastTimeRef.current = time;

    // 1 - exp(-dt * riseRate) creates a frame-rate independent smooth transition
    const lerpFactor = dt > 0 ? 1 - Math.exp(-dt * riseRate) : 1;

    setValue(prev => ({
      x: prev.x + (target.x - prev.x) * lerpFactor,
      y: prev.y + (target.y - prev.y) * lerpFactor,
      z: (prev.z ?? 0) + ((target.z ?? 0) - (prev.z ?? 0)) * lerpFactor,
    }));
  }, [time, target.x, target.y, target.z, riseRate]);

  return value;
};
