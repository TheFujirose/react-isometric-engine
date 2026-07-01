/**
 * @file useForceVectors.ts
 * @description Computes gravity, buoyancy, current, and drag force vectors from the
 * environment's current heading and speed, for force-visualization scenes.
 */
import { useMemo } from 'react';
import { type Cell } from '../types.js';

export interface ForceVectors {
  gravity: Cell;
  buoyancy: Cell;
  current: Cell;
  drag: Cell;
}

/**
 * @param currentHeading - Heading of the water current, in degrees.
 * @param currentSpeed - Speed of the water current.
 */
export const useForceVectors = (currentHeading: number, currentSpeed: number): ForceVectors => {
  const currentRad = useMemo(() => (currentHeading * Math.PI) / 180, [currentHeading]);

  return useMemo(() => {
    const currentMag = currentSpeed * 14;
    const dragMag = currentSpeed * 7;
    return {
      gravity: { x: 0, y: 0, z: -70 },
      buoyancy: { x: 0, y: 0, z: 70 },
      current: { x: Math.sin(currentRad) * currentMag, y: Math.cos(currentRad) * currentMag, z: 0 },
      drag: { x: -Math.sin(currentRad) * dragMag, y: -Math.cos(currentRad) * dragMag, z: 0 },
    };
  }, [currentRad, currentSpeed]);
};
