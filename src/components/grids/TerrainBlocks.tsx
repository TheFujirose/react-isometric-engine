/**
 * @file TerrainBlocks.tsx
 * @description Topographic terrain blocks for the local grid floor — extruded polygons for
 * fine-grid cells marked as obstacles beneath the vessel, colored by normalised height.
 */
import React from 'react';
import { CellTypes, LOCAL_OBSTACLE_HEIGHT, type Cell } from '../../types.js';
import { alpha, type SceneColors } from '../../colors.js';

export interface TerrainBlocksProps {
  half: number;
  step: number;
  nCells: number;
  rotate: (lx: number, ly: number) => { x: number; y: number };
  /** Local-frame offset -> quantized world-space point, used only for the fine-grid obstacle
   *  lookup (kept separate from `rotate` so screen geometry stays position-independent). */
  sampleWorld: (lx: number, ly: number) => { x: number; y: number };
  toScreen: (x: number, y: number, z: number) => Cell;
  /** Fine grid cell at the given world-space point (null if out of bounds). */
  getFineCell: (wx: number, wy: number) => Cell | null;
  colors: SceneColors;
}

const TOPO_MAX_H = LOCAL_OBSTACLE_HEIGHT * 4; // 16px — max terrain extrusion

/** Returns top/left/right face fill colors for a terrain block at normalised height z in [0, 1]. */
const getTopoColors = (z: number, colors: SceneColors) => {
  const base = z >= 0.75 ? colors.error.main
             : z >= 0.5 ? colors.warning.main
             : z >= 0.25 ? colors.success.main
             : colors.info.main;
  return {
    top: alpha(base, 0.65),
    left: alpha(base, 0.45),
    right: alpha(base, 0.35),
  };
};

/** Renders extruded terrain blocks for occupied fine-grid cells beneath the vessel. */
export const TerrainBlocks: React.FC<TerrainBlocksProps> = ({ half, step, nCells, rotate, sampleWorld, toScreen, getFineCell, colors }) => {
  const topoCells = React.useMemo(() => {
    const cells: React.ReactNode[] = [];

    for (let i = 0; i < nCells; i++) {
      for (let j = 0; j < nCells; j++) {
        // Bottom-left corner of this cell in local (vessel-relative) space
        const lx = -half + i * step;
        const ly = -half + j * step;

        // Sample the occupancy map at the cell's centre (rotated into world space)
        // so the correct fineGrid bucket is queried regardless of vessel heading.
        const worldCenter = sampleWorld(lx + step / 2, ly + step / 2);
        const cell = getFineCell(worldCenter.x, worldCenter.y);

        // Skip cells that aren't marked as obstacles — nothing to draw
        if (cell?.type !== CellTypes.occupied) continue;

        const z = cell?.z ?? 0;
        // H is the rendered block height in SVG units. LOCAL_OBSTACLE_HEIGHT is the
        // minimum so even z=0 obstacles are visible; z scales up toward TOPO_MAX_H.
        const H = Math.max(LOCAL_OBSTACLE_HEIGHT, z * TOPO_MAX_H);

        // Rotate the four ground-plane corners of this cell into world space
        // so they align with the vessel's current heading on screen.
        const tl = rotate(lx, ly);
        const tr = rotate(lx + step, ly);
        const br = rotate(lx + step, ly + step);
        const bl = rotate(lx, ly + step);

        // Project each corner at ground level (z=0) and at full block height (z=H)
        // into 2-D screen coordinates using the isometric projection.
        const [, tr0, br0, bl0] = [tl, tr, br, bl].map(p => toScreen(p.x, p.y, 0)) as [Cell, Cell, Cell, Cell];
        const [tlH, trH, brH, blH] = [tl, tr, br, bl].map(p => toScreen(p.x, p.y, H)) as [Cell, Cell, Cell, Cell];

        // Helper: converts an array of {x,y} screen points to an SVG points string
        const pts = (arr: Cell[]) => arr.map(p => `${p.x},${p.y}`).join(' ');

        // Color band driven by normalised height z ∈ [0,1]: info → success → warning → error
        const colorBand = getTopoColors(z, colors);

        // Draw the three visible isometric faces: left side, right side, then top.
        // Left/right are rendered first (painter's algorithm) so the top face
        // appears to sit above them without z-index trickery.
        cells.push(
          <g key={`topo-${i}-${j}`}>
            <polygon points={pts([blH, brH, br0, bl0])} fill={colorBand.left} strokeWidth={0} />
            <polygon points={pts([trH, brH, br0, tr0])} fill={colorBand.right} strokeWidth={0} />
            <polygon points={pts([tlH, trH, brH, blH])} fill={colorBand.top}
              stroke={alpha(colorBand.top, 0.4)} strokeWidth={0.3} />
          </g>
        );
      }
    }

    return cells;
  }, [half, step, nCells, rotate, sampleWorld, toScreen, getFineCell, colors]);

  return <g>{topoCells}</g>;
};
