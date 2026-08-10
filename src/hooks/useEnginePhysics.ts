/**
 * @file useEnginePhysics.ts
 * @description Physics animation loop for the mapping visualizer engine.
 * Drives vessel position from velocity and rotation at 60fps via requestAnimationFrame,
 * delegating the per-frame integration step to `isometric-physics`'s `stepVesselPosition`.
 */
import { useState, useEffect, useRef, useCallback, startTransition } from 'react';
import { stepVesselPosition } from 'isometric-physics';
import { type GridDims, gridMetrics } from '../types.js';

/**
 * `stepVesselPosition` wraps at ±gridSize/2 and only accepts a single scalar, so it
 * cannot express a rectangular world. Handing it a bound that can never be reached
 * disables its wrap entirely and lets this hook apply the correct per-axis behaviour
 * below, without needing to change the physics package.
 */
const NO_WRAP = Number.MAX_SAFE_INTEGER;

/** Wraps a value into [-limit, limit]. */
const wrapAxis = (value: number, limit: number): number => {
  const span = limit * 2;
  if (span <= 0) return value;
  return ((((value + limit) % span) + span) % span) - limit;
};

/**
 * Animates the vessel's position based on its velocity and local rotation.
 *
 * @param velocity - The vessel's velocity, in GRID CELLS per second. Callers holding a
 *   real-world speed must convert first — metres/second fed in directly is ~40x too fast
 *   at the default cell size, which used to send the vessel across the whole world in
 *   seconds.
 * @param localRotation - Heading in degrees (0 = north, 90 = east).
 * @param dims - World dimensions in cells. Defaults to the legacy 20x20 square.
 * @param toroidal - Whether the vessel wraps at the world edge. Pass false for a real
 *   map, which has hard edges; the position is then left unbounded so the vessel can be
 *   seen leaving the surveyed area instead of teleporting to the far side.
 */
export const useEnginePhysics = (
  velocity: number,
  localRotation: number,
  dims?: GridDims,
  toroidal: boolean = true,
) => {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const { limitX, limitY } = gridMetrics(dims);
  const boundsRef = useRef({ limitX, limitY, toroidal });
  boundsRef.current = { limitX, limitY, toroidal };

  // Refs updated synchronously each render so the stable RAF loop always reads
  // the latest values without needing to restart when they change.
  const velocityRef = useRef(velocity);
  const rotationRef = useRef(localRotation);
  velocityRef.current = velocity;
  rotationRef.current = localRotation;

  const lastTimeRef = useRef<number | null>(null);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    const animate = (currentTime: number) => {
      if (lastTimeRef.current === null) {
        lastTimeRef.current = currentTime;
      }
      const deltaTime = (currentTime - lastTimeRef.current) / 1000;
      lastTimeRef.current = currentTime;

      if (velocityRef.current !== 0) {
        // Marked as a transition so this per-frame update doesn't compete on equal priority
        // with more urgent work (e.g. a pending route navigation) in consuming apps.
        startTransition(() => {
          setPos(prev => {
            const next = stepVesselPosition(prev, velocityRef.current, rotationRef.current, deltaTime, NO_WRAP);
            const { limitX, limitY, toroidal } = boundsRef.current;
            if (!toroidal) return next;
            return { x: wrapAxis(next.x, limitX), y: wrapAxis(next.y, limitY) };
          });
        });
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      lastTimeRef.current = null;
    };
  }, []); // stable loop — velocity and rotation read from refs above

  const setGlobalX = useCallback((x: number) => setPos(prev => ({ ...prev, x })), []);
  const setGlobalY = useCallback((y: number) => setPos(prev => ({ ...prev, y })), []);

  return { globalX: pos.x, globalY: pos.y, setGlobalX, setGlobalY };
};
