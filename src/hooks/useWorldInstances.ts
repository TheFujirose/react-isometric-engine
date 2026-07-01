/**
 * @file useWorldInstances.ts
 * @description Computes the positions and opacities of local-grid world instances for
 * seamless toroidal wrapping across the global grid as the vessel pans, fading with
 * distance from the vessel's wrapped position.
 */
import { useMemo } from 'react';
import { type Cell, GLOBAL_GRID_SIZE, GLOBAL_CELL_SIZE, GLOBAL_GRID_HALF_SPAN_PX } from '../types.js';

/** Half the global grid span, in grid cells. */
export const GRID_LIMIT = GLOBAL_GRID_SIZE / 2;
/** Half the global grid span, in world pixels. */
export const WORLD_SIZE = GLOBAL_GRID_HALF_SPAN_PX;

const FADE_THRESHOLD = 0.4;

/** Wraps a value within the range [-limit, limit] for seamless grid wrapping. */
export const wrap = (val: number, limit: number): number => {
  const size = limit * 2;
  return ((((val + limit) % size) + size) % size) - limit;
};

export interface WorldInstance {
  x: number;
  y: number;
  opacity: number;
  pointScreen: Cell;
  globalOriginScreen: Cell;
}

/**
 * @param mappingData - Global vessel coordinates, or undefined when mapping isn't active.
 * @param toScreen - Projection function to convert 3D coordinates to 2D screen coordinates.
 */
export const useWorldInstances = (
  mappingData: { globalX: number; globalY: number } | undefined,
  toScreen: (x: number, y: number, z: number) => Cell,
): WorldInstance[] => {
  const hasMappingData = mappingData !== undefined;
  const constrainedX = wrap(mappingData?.globalX ?? 0, GRID_LIMIT);
  const constrainedY = wrap(mappingData?.globalY ?? 0, GRID_LIMIT);

  return useMemo(() => {
    if (!hasMappingData) return [];

    const span = GRID_LIMIT * 2;
    const results: WorldInstance[] = [];
    const searchRange = Math.max(1, Math.ceil(WORLD_SIZE / (span * GLOBAL_CELL_SIZE)));
    // Invariant across every instance — computed once rather than per iteration.
    const globalOriginScreen = toScreen(0, 0, 0);

    for (let dx = -span * searchRange; dx <= span * searchRange; dx += span) {
      for (let dy = -span * searchRange; dy <= span * searchRange; dy += span) {
        const instX = constrainedX + dx;
        const instY = constrainedY + dy;
        const distToCenterX = Math.abs(instX);
        const distToCenterY = Math.abs(instY);
        const opacityX = Math.max(0, Math.min(1, (GRID_LIMIT + FADE_THRESHOLD / 2 - distToCenterX) / FADE_THRESHOLD));
        const opacityY = Math.max(0, Math.min(1, (GRID_LIMIT + FADE_THRESHOLD / 2 - distToCenterY) / FADE_THRESHOLD));
        const opacity = Math.pow(opacityX * opacityY, 1.5);

        if (opacity > 0.005) {
          results.push({
            x: instX,
            y: instY,
            opacity,
            pointScreen: toScreen(instX * GLOBAL_CELL_SIZE, instY * GLOBAL_CELL_SIZE, 0),
            globalOriginScreen,
          });
        }
      }
    }
    return results;
  }, [hasMappingData, constrainedX, constrainedY, toScreen]);
};
