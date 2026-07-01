/**
 * @file GlobalOriginMarker.tsx
 * @description Marker for the global coordinate origin, elevated to the top of the local
 * frame's Z walls and connected to the floor by a thin dashed pole.
 */
import React from 'react';
import { LOCAL_WALL_HEIGHT, type Cell } from '../../types.js';
import { type SceneColors } from '../../colors.js';

export interface GlobalOriginMarkerProps {
  globalOriginScreen: Cell;
  toScreen: (x: number, y: number, z: number) => Cell;
  colors: SceneColors;
}

/** Renders the global-origin pole and marker, elevated to the top of the local Z walls. */
export const GlobalOriginMarker: React.FC<GlobalOriginMarkerProps> = ({ globalOriginScreen, toScreen, colors }) => {
  const top = toScreen(0, 0, LOCAL_WALL_HEIGHT);

  return (
    <g>
      {/* Thin pole from floor to top */}
      <line
        x1={globalOriginScreen.x} y1={globalOriginScreen.y}
        x2={top.x} y2={top.y}
        stroke={colors.info.light}
        strokeWidth={1}
        opacity={0.5}
        strokeDasharray="2 2"
      />
      {/* Marker at the top */}
      <circle
        cx={top.x} cy={top.y}
        r="6"
        fill={colors.common.white}
        stroke={colors.info.light}
        strokeWidth="2"
        filter="url(#glow)"
      />
    </g>
  );
};
