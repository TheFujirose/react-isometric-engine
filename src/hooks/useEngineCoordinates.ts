/**
 * @file useEngineCoordinates.ts
 * @description Memoized isometric coordinate calculations for the engine.
 */
import { useMemo } from 'react';
import { type Cell, GLOBAL_CELL_SIZE } from '../types.js';

/**
 * Calculates and memoizes the screen coordinates of a point in the engine's world space.
 * @param globalX - The global X coordinate in world units (grid cells).
 * @param globalY - The global Y coordinate in world units (grid cells).
 * @param toScreen - A projection function that converts 3D coordinates to 2D screen coordinates.
 */
export const useEngineCoordinates = (
  globalX: number,
  globalY: number,
  toScreen: (x: number, y: number, z: number) => Cell,
) => {
  const pointWorldX = globalX * GLOBAL_CELL_SIZE;
  const pointWorldY = globalY * GLOBAL_CELL_SIZE;

  const pointScreen       = useMemo(() => toScreen(pointWorldX, pointWorldY, 0), [pointWorldX, pointWorldY, toScreen]);
  const globalOriginScreen = useMemo(() => toScreen(0, 0, 0), [toScreen]);

  return { pointScreen, globalOriginScreen };
};
