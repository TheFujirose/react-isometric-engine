/**
 * @file AxisCross.tsx
 * @description Center Z-axis cross for the local coordinate frame — the XZ and YZ vertical
 * planes meeting at the vessel's local origin.
 */
import React from 'react';
import { LOCAL_WALL_HEIGHT, type Cell } from '../../types.js';
import { type SceneColors } from '../../colors.js';

export interface AxisCrossProps {
  half: number;
  step: number;
  nCells: number;
  nZStep: number;
  rotate: (lx: number, ly: number) => { x: number; y: number };
  toScreen: (x: number, y: number, z: number) => Cell;
  colors: SceneColors;
}

/** Renders the two vertical planes (XZ at y=0, YZ at x=0) that cross at the local origin. */
export const AxisCross: React.FC<AxisCrossProps> = ({ half, step, nCells, nZStep, rotate, toScreen, colors }) => {
  const centerGrids = React.useMemo(() => {
    const lines: React.ReactNode[] = [];

    // XZ plane at y=0 — horizontal lines (constant Z) + vertical lines (constant X)
    for (let zi = 0; zi <= nZStep; zi++) {
      const z = zi * step;
      const p1 = rotate(-half, 0);
      const p2 = rotate(half, 0);
      const s1 = toScreen(p1.x, p1.y, z);
      const s2 = toScreen(p2.x, p2.y, z);
      lines.push(
        <line key={`czxz-h-${zi}`} x1={s1.x} y1={s1.y} x2={s2.x} y2={s2.y}
          stroke={colors.warning.main} strokeWidth={1} opacity={0.65} />
      );
    }
    for (let i = 0; i <= nCells; i++) {
      const lx = -half + i * step;
      const p = rotate(lx, 0);
      const sB = toScreen(p.x, p.y, 0);
      const sT = toScreen(p.x, p.y, LOCAL_WALL_HEIGHT);
      lines.push(
        <line key={`czxz-v-${i}`} x1={sB.x} y1={sB.y} x2={sT.x} y2={sT.y}
          stroke={colors.warning.main} strokeWidth={1} opacity={0.65} />
      );
    }
    // YZ plane at x=0 — horizontal lines (constant Z) + vertical lines (constant Y)
    for (let zi = 0; zi <= nZStep; zi++) {
      const z = zi * step;
      const p1 = rotate(0, -half);
      const p2 = rotate(0, half);
      const s1 = toScreen(p1.x, p1.y, z);
      const s2 = toScreen(p2.x, p2.y, z);
      lines.push(
        <line key={`czyz-h-${zi}`} x1={s1.x} y1={s1.y} x2={s2.x} y2={s2.y}
          stroke={colors.warning.light} strokeWidth={1} opacity={0.55} />
      );
    }
    for (let j = 0; j <= nCells; j++) {
      const ly = -half + j * step;
      const p = rotate(0, ly);
      const sB = toScreen(p.x, p.y, 0);
      const sT = toScreen(p.x, p.y, LOCAL_WALL_HEIGHT);
      lines.push(
        <line key={`czyz-v-${j}`} x1={sB.x} y1={sB.y} x2={sT.x} y2={sT.y}
          stroke={colors.warning.light} strokeWidth={1} opacity={0.55} />
      );
    }

    return lines;
  }, [half, step, nCells, nZStep, rotate, toScreen, colors]);

  return <g>{centerGrids}</g>;
};
