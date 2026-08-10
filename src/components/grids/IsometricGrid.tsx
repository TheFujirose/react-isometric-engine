/**
 * @file IsometricGrid.tsx
 * @description A reusable isometric grid component: a flat isometric grid of horizontal and
 * vertical lines at a specified center point and rotation angle, projected onto a 2D SVG canvas.
 */
import React from 'react';
import { type Cell } from '../../types.js';
import { DEFAULT_SCENE_COLORS, type SceneColors } from '../../colors.js';

export interface IsometricGridProps {
    /** Half-extent of the grid from its center along X, in world pixels. */
    size: number;
    /** Half-extent along Y. Defaults to `size`, keeping the grid square. */
    sizeY?: number;
    /** Spacing between grid lines, in world pixels. */
    step: number;
    /** Projection function to convert 3D coordinates to 2D screen coordinates. */
    toScreen: (x: number, y: number, z: number) => Cell;
    /** Explicit stroke color. Defaults to `colors.map.grid` (or {@link DEFAULT_SCENE_COLORS} if `colors` is omitted). */
    color?: string;
    /** Stroke opacity of the grid lines. Defaults to 1. */
    opacity?: number;
    /** Center of the grid in world space. Defaults to the origin. */
    center?: { x: number, y: number, z: number };
    /** Rotation of the grid in the XY plane, in degrees. Defaults to 0. */
    rotation?: number;
    /** Color overrides. Defaults to {@link DEFAULT_SCENE_COLORS}. */
    colors?: Partial<SceneColors>;
}

/**
 * Renders a flat isometric grid of horizontal and vertical lines at the given center and rotation.
 */
export const IsometricGrid: React.FC<IsometricGridProps> = ({
    size,
    sizeY,
    step,
    toScreen = (x, y) => ({ x: x / 2, y: y / 2 }),
    color,
    opacity = 1,
    center = { x: 0, y: 0, z: 0 },
    rotation = 0,
    colors,
}) => {
    const gridColor = color ?? (colors?.map?.grid ?? DEFAULT_SCENE_COLORS.map.grid);
    const lines: React.ReactNode[] = [];
    // Negate rotation to match clockwise compass heading used in simulation and axes
    const rad = (-rotation * Math.PI) / 180;

    /** Rotates a local-frame point by the grid rotation and translates it to world space. */
    const getRotatedPoint = (lx: number, ly: number) => {
        const rx = lx * Math.cos(rad) - ly * Math.sin(rad);
        const ry = lx * Math.sin(rad) + ly * Math.cos(rad);
        return { x: center.x + rx, y: center.y + ry };
    };

    const spanY = sizeY ?? size;

    // X-axis lines
    for (let y = -spanY; y <= spanY; y += step) {
        const p1 = getRotatedPoint(-size, y);
        const p2 = getRotatedPoint(size, y);
        const start = toScreen(p1.x, p1.y, center.z);
        const end = toScreen(p2.x, p2.y, center.z);
        lines.push(<line key={`gx-${y}`} x1={start.x} y1={start.y} x2={end.x} y2={end.y} stroke={gridColor} opacity={opacity} strokeWidth="1" />);
    }

    // Y-axis lines
    for (let x = -size; x <= size; x += step) {
        const p1 = getRotatedPoint(x, -spanY);
        const p2 = getRotatedPoint(x, spanY);
        const start = toScreen(p1.x, p1.y, center.z);
        const end = toScreen(p2.x, p2.y, center.z);
        lines.push(<line key={`gy-${x}`} x1={start.x} y1={start.y} x2={end.x} y2={end.y} stroke={gridColor} opacity={opacity} strokeWidth="1" />);
    }

    return <g>{lines}</g>;
};
