/**
 * @file CourseTrailArrows.tsx
 * @description Renders the vessel's course trail as a continuous polyline in isometric projection,
 * with an arrowhead at the leading tip showing current direction of travel.
 */
import React from 'react';
import { GLOBAL_CELL_SIZE } from '../../types.js';
import type { Cell } from '../../types.js';
import { DEFAULT_SCENE_COLORS, type SceneColors } from '../../colors.js';

export interface CourseTrailArrowsProps {
    toScreen?: (x: number, y: number, z: number) => Cell;
    /** Recorded course trail points, in world grid units. */
    courseTrail: { x: number; y: number }[];
    /** Whether the trail should render at all. */
    visible: boolean;
    /** Color overrides. Defaults to {@link DEFAULT_SCENE_COLORS}. */
    colors?: Partial<SceneColors>;
}

/**
 * Renders the vessel's recorded course trail as a coloured polyline with a directional arrowhead
 * at the leading tip. Returns null if not visible or if the trail has fewer than two points.
 */
export const CourseTrailArrows: React.FC<CourseTrailArrowsProps> = ({
    toScreen = (x, y) => ({ x, y }),
    courseTrail,
    visible,
    colors,
}) => {
    const trailColor = colors?.map?.courseTrail ?? DEFAULT_SCENE_COLORS.map.courseTrail;

    if (!visible || courseTrail.length < 2) return null;

    const pts = courseTrail.map(({ x, y }) => toScreen(x * GLOBAL_CELL_SIZE, y * GLOBAL_CELL_SIZE, 0));
    const polylinePoints = pts.map(p => `${p.x},${p.y}`).join(' ');

    // Arrowhead at the last point, oriented by screen-space direction from previous point.
    // Guaranteed to exist: courseTrail.length >= 2 is checked above.
    const last = pts[pts.length - 1]!;
    const prev = pts[pts.length - 2]!;

    // Calculate direction vector from previous point to last point
    const dx = last.x - prev.x;
    const dy = last.y - prev.y;

    // Normalize the direction vector to get unit vector
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx = dx / len;
    const ny = dy / len;
    const as = 8;

    // Arrowhead points: left and right of the tip, offset by normal vector
    const lx = last.x - nx * as + (-ny) * as * 0.5;
    const ly = last.y - ny * as + nx * as * 0.5;
    const rx = last.x - nx * as - (-ny) * as * 0.5;
    const ry = last.y - ny * as - nx * as * 0.5;

    return (
        <g>
            <polyline
                points={polylinePoints}
                fill="none"
                stroke={trailColor}
                strokeWidth={3}
                opacity={0.75}
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            <path
                d={`M ${last.x},${last.y} L ${lx},${ly} L ${rx},${ry} Z`}
                fill={trailColor}
                opacity={0.95}
            />
        </g>
    );
};
