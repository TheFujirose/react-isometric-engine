/**
 * @file useWorldInstances.ts
 * @description Computes the positions and opacities of local-grid world instances for
 * seamless toroidal wrapping across the global grid as the vessel pans, fading with
 * distance from the vessel's wrapped position.
 */
import { useMemo } from 'react';
import { type Cell, type GridDims, GLOBAL_GRID_SIZE, GLOBAL_CELL_SIZE, GLOBAL_GRID_HALF_SPAN_PX, gridMetrics } from '../types.js';

/** Half the legacy square grid span, in grid cells. @deprecated derive from {@link gridMetrics}. */
export const GRID_LIMIT = GLOBAL_GRID_SIZE / 2;
/** Half the legacy square grid span, in world pixels. @deprecated derive from {@link gridMetrics}. */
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
 * @param dims - Grid dimensions in cells. Defaults to the legacy 20x20 square.
 * @param toroidal - Whether the world wraps at its edges.
 *
 * @remarks
 * Toroidal wrapping is right for the synthetic demo world, where the vessel should be able
 * to drive forever, but wrong for a real occupancy grid: a SLAM map has hard edges, and a
 * vessel that reappears on the far side is a lie about where it is. Pass `toroidal: false`
 * for map-backed scenes — the vessel then renders at its true position, outside the grid
 * bounds included, so drifting off the surveyed area is visible rather than hidden.
 */
export const useWorldInstances = (
  mappingData: { globalX: number; globalY: number } | undefined,
  toScreen: (x: number, y: number, z: number) => Cell,
  dims?: GridDims,
  toroidal: boolean = true,
): WorldInstance[] => {
  const hasMappingData = mappingData !== undefined;
  const { limitX, limitY } = gridMetrics(dims);
  const rawX = mappingData?.globalX ?? 0;
  const rawY = mappingData?.globalY ?? 0;
  const constrainedX = toroidal ? wrap(rawX, limitX) : rawX;
  const constrainedY = toroidal ? wrap(rawY, limitY) : rawY;

  return useMemo(() => {
    if (!hasMappingData) return [];

    const globalOriginScreen = toScreen(0, 0, 0);

    // Non-toroidal: exactly one instance at the true position, fully opaque. No ghost
    // copies to tile and no edge fade — the grid simply ends where the map ends.
    if (!toroidal) {
      return [{
        x: constrainedX,
        y: constrainedY,
        opacity: 1,
        pointScreen: toScreen(constrainedX * GLOBAL_CELL_SIZE, constrainedY * GLOBAL_CELL_SIZE, 0),
        globalOriginScreen,
      }];
    }

    const spanX = limitX * 2;
    const spanY = limitY * 2;
    const results: WorldInstance[] = [];

    for (let dx = -spanX; dx <= spanX; dx += spanX) {
      for (let dy = -spanY; dy <= spanY; dy += spanY) {
        const instX = constrainedX + dx;
        const instY = constrainedY + dy;
        const opacityX = Math.max(0, Math.min(1, (limitX + FADE_THRESHOLD / 2 - Math.abs(instX)) / FADE_THRESHOLD));
        const opacityY = Math.max(0, Math.min(1, (limitY + FADE_THRESHOLD / 2 - Math.abs(instY)) / FADE_THRESHOLD));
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
  }, [hasMappingData, constrainedX, constrainedY, toScreen, limitX, limitY, toroidal]);
};
