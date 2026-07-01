/**
 * @file FloorGrid.tsx
 * @description Floor wireframe grid lines for the local coordinate frame — lines running in
 * the local X and Y directions, rotated into world space and projected to screen space.
 */
import React from 'react';
import { type Cell } from '../../types.js';
import { type SceneColors } from '../../colors.js';

export interface FloorGridProps {
  half: number;
  step: number;
  nCells: number;
  rotate: (lx: number, ly: number) => { x: number; y: number };
  toScreen: (x: number, y: number, z: number) => Cell;
  colors: SceneColors;
}

/** Renders the floor wireframe as a set of rotated, projected grid lines. */
export const FloorGrid: React.FC<FloorGridProps> = ({ half, step, nCells, rotate, toScreen, colors }) => {
  const floorLines = React.useMemo(() => {
    const lines: React.ReactNode[] = [];

    // Lines running in the X direction (constant local-Y)
    for (let j = 0; j <= nCells; j++) {
      const ly = -half + j * step;
      const p1 = rotate(-half, ly);
      const p2 = rotate(half, ly);
      const s1 = toScreen(p1.x, p1.y, 0);
      const s2 = toScreen(p2.x, p2.y, 0);
      lines.push(
        <line key={`fx-${j}`} x1={s1.x} y1={s1.y} x2={s2.x} y2={s2.y}
          stroke={colors.info.light} strokeWidth={1} opacity={0.8} />
      );
    }
    // Lines running in the Y direction (constant local-X)
    for (let i = 0; i <= nCells; i++) {
      const lx = -half + i * step;
      const p1 = rotate(lx, -half);
      const p2 = rotate(lx, half);
      const s1 = toScreen(p1.x, p1.y, 0);
      const s2 = toScreen(p2.x, p2.y, 0);
      lines.push(
        <line key={`fy-${i}`} x1={s1.x} y1={s1.y} x2={s2.x} y2={s2.y}
          stroke={colors.info.light} strokeWidth={1} opacity={0.8} />
      );
    }

    return lines;
  }, [half, step, nCells, rotate, toScreen, colors]);

  return <g>{floorLines}</g>;
};
