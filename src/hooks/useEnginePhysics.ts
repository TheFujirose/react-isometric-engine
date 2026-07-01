/**
 * @file useEnginePhysics.ts
 * @description Physics animation loop for the mapping visualizer engine.
 * Drives vessel position from velocity and rotation at 60fps via requestAnimationFrame,
 * delegating the per-frame integration step to `isometric-physics`'s `stepVesselPosition`.
 */
import { useState, useEffect, useRef, useCallback, startTransition } from 'react';
import { stepVesselPosition } from 'isometric-physics';
import { GLOBAL_GRID_SIZE } from '../types.js';

/**
 * Animates the vessel's position based on its velocity and local rotation.
 * @param velocity - The current velocity of the vessel in units per second.
 * @param localRotation - The current local rotation of the vessel in degrees (0 = north, 90 = east).
 */
export const useEnginePhysics = (velocity: number, localRotation: number) => {
  const [pos, setPos] = useState({ x: 0, y: 0 });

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
          setPos(prev => stepVesselPosition(prev, velocityRef.current, rotationRef.current, deltaTime, GLOBAL_GRID_SIZE));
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
