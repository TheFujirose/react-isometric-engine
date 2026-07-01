/**
 * @file Arrow3D.tsx
 * @description A 3D vector arrow component projected onto a 2D SVG canvas.
 * @remarks
 * Renders a 3D arrow with a head and an optional label, projected onto a 2D SVG canvas
 * using a provided projection function. Color can be a `SceneColors` palette key
 * (error/warning/info/success/primary/secondary) or a custom CSS color string.
 */
import React from 'react';
import { type Cell } from '../../types.js';
import { DEFAULT_SCENE_COLORS, resolveSceneColors, alpha, type SceneColors } from '../../colors.js';

export interface Arrow3DProps {
    /** Starting point of the arrow in 3D space. */
    start: Cell;
    /** The vector representing the direction and magnitude of the arrow. */
    direction: Cell;
    /** Stroke and fill color of the arrow: a palette key or a custom color string. */
    color?: 'primary' | 'secondary' | 'error' | 'success' | 'info' | 'warning' | string;
    /** Text label to display at the tip of the arrow. */
    label?: string;
    /** Optional offset for the label relative to the arrow tip in 3D space. */
    labelOffset?: Cell;
    /** Projection function to convert 3D coordinates to 2D screen coordinates. */
    toScreen?: (x: number, y: number, z: number) => Cell;
    /** Color overrides. Defaults to {@link DEFAULT_SCENE_COLORS}. */
    colors?: Partial<SceneColors>;
}

/** Fallback colors for palette keys not present in `SceneColors` (primary/secondary have no scene equivalent). */
const COLOR_FALLBACKS: Record<string, string> = {
    secondary: '#a855f7',
    primary: '#3b82f6',
};

/**
 * Renders a 3D arrow with a head and a label in an SVG group.
 */
export const Arrow3D: React.FC<Arrow3DProps> = ({
    start = { x: 0, y: 0, z: 0 },
    direction = { x: 0, y: 0, z: 0 },
    color = 'primary',
    label = '',
    labelOffset = { x: 0, y: 0, z: 0 },
    toScreen = (x, y) => ({ x, y }),
    colors,
    //TypeScript allows functions with fewer parameters to be assigned to types expecting more.
}) => {
    const c = resolveSceneColors(colors);

    // Define default values for z-coordinates if they are not provided
    const dirZ = direction.z ?? 0;
    const startZ = start.z ?? 0;
    const labelOffsetZ = labelOffset.z ?? 0;

    // Resolve color:
    // 1. Check the scene palette (error/warning/info/success)
    // 2. Check local COLOR_FALLBACKS (primary/secondary)
    // 3. Fallback to the provided string (hex, rgb, etc.)
    const palette: Record<string, { main: string } | undefined> = {
        error: c.error, warning: c.warning, info: c.info, success: c.success,
    };
    const resolvedColor = palette[color]?.main || COLOR_FALLBACKS[color] || color;
    const length = Math.sqrt(direction.x ** 2 + direction.y ** 2 + dirZ ** 2);
    if (length < 5) return null;

    // Calculate the end point of the arrow in 3D space
    const end = {
        x: start.x + direction.x,
        y: start.y + direction.y,
        z: startZ + dirZ
    };

    // Project the start and end points to 2D screen coordinates
    const startScreen = toScreen(start.x, start.y, startZ);
    const endScreen = toScreen(end.x, end.y, end.z);

    // Calculate the angle of the arrow in 2D space for the arrowhead orientation
    const dx = endScreen.x - startScreen.x;
    const dy = endScreen.y - startScreen.y;
    const angle = Math.atan2(dy, dx);
    const headLength = Math.max(8, Math.min(length * 0.18, 18));
    const headAngle = Math.PI / 6;

    // Calculate the points for the arrowhead
    const head1X = endScreen.x - headLength * Math.cos(angle - headAngle);
    const head1Y = endScreen.y - headLength * Math.sin(angle - headAngle);
    const head2X = endScreen.x - headLength * Math.cos(angle + headAngle);
    const head2Y = endScreen.y - headLength * Math.sin(angle + headAngle);

    // Calculate the midpoint of the arrowhead base for the line end
    const lineEndX = (head1X + head2X) / 2;
    const lineEndY = (head1Y + head2Y) / 2;

    // Calculate the position for the label, applying the optional offset in 3D space
    const labelPos = toScreen(
        end.x + labelOffset.x,
        end.y + labelOffset.y,
        end.z + labelOffsetZ
    );

    return (
        <g style={{ filter: `drop-shadow(2px 2px 2px ${alpha(c.common.black, 0.5)})` }}>
            <line x1={startScreen.x} y1={startScreen.y} x2={lineEndX} y2={lineEndY} stroke={resolvedColor} strokeWidth="3" />
            <polygon points={`${endScreen.x},${endScreen.y} ${head1X},${head1Y} ${head2X},${head2Y}`} fill={resolvedColor} />
            <text x={labelPos.x} y={labelPos.y} fill={resolvedColor} fontSize="13" fontWeight="bold" textAnchor="middle">{label}</text>
        </g>
    );
};
