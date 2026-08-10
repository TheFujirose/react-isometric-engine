/**
 * @file WaterBlock.tsx
 * @description A 3D water block component with top and side faces, projected onto a 2D SVG canvas.
 */
import React from 'react';
import { type Cell } from '../../types.js';
import { DEFAULT_SCENE_COLORS, type SceneColors } from '../../colors.js';

/**
 * Props for the {@link WaterBlock} component.
 * @see {@link WaterBlock}
 */
export interface WaterBlockProps {
    /**
     * Half-extent of the water surface along X. Also used for Y unless {@link sizeY} is given.
     * @default 140
     */
    size?: number;

    /**
     * Half-extent along Y. Defaults to `size`, which keeps the plane square — supply it
     * when the grid is rectangular so the water matches the map's footprint.
     */
    sizeY?: number;

    /**
     * Depth of the water block.
     * @default 60
     */
    depth?: number;

    /**
     * Center position in 3D space.
     * @default { x: 0, y: 0, z: 0 }
     */
    center?: Cell;

    /**
     * Projection function to convert 3D coordinates to 2D screen coordinates. 
     * @default 
     * ```
     * (x, y, z) => ({ x: x / 2, y: y / 2 })
     * ```
     * @see {@link Cell} for the structure of the returned object.
     */
    toScreen?: (x: number, y: number, z: number) => Cell;

    /**
     * Color overrides.
     * @default {@link DEFAULT_SCENE_COLORS}
     */
    colors?: Partial<SceneColors>;
}

/**
 * Renders a 3D water block with top and side faces, projected onto a 2D SVG canvas.
 */
export const WaterBlock: React.FC<WaterBlockProps> = ({
    size = 140,
    sizeY,
    depth = 60,
    center = { x: 0, y: 0, z: 0 },
    toScreen = (x, y) => ({ x: x / 2, y: y / 2 }),
    colors,
}) => {
    const water = { ...DEFAULT_SCENE_COLORS.water, ...colors?.water };
    const sx = size;
    const sy = sizeY ?? size;
    const topCorners: [Cell, Cell, Cell, Cell] = [
        toScreen(center.x - sx, center.y - sy, (center.z || 0)),
        toScreen(center.x + sx, center.y - sy, (center.z || 0)),
        toScreen(center.x + sx, center.y + sy, (center.z || 0)),
        toScreen(center.x - sx, center.y + sy, (center.z || 0))
    ];

    const bottomCorners: [Cell, Cell, Cell, Cell] = [
        toScreen(center.x - sx, center.y - sy, (center.z || 0) - depth),
        toScreen(center.x + sx, center.y - sy, (center.z || 0) - depth),
        toScreen(center.x + sx, center.y + sy, (center.z || 0) - depth),
        toScreen(center.x - sx, center.y + sy, (center.z || 0) - depth)
    ];

    const faces = [
        { id: 'bottom',     points: bottomCorners,                                                       fill: water.abyss,           opacity: 0.9  },
        { id: 'side-right', points: [topCorners[1], topCorners[2], bottomCorners[2], bottomCorners[1]], fill: water.deep,            opacity: 0.85 },
        { id: 'side-left',  points: [topCorners[2], topCorners[3], bottomCorners[3], bottomCorners[2]], fill: water.deeper,          opacity: 0.85 },
        { id: 'top',        points: topCorners,                                                          fill: "url(#waterGradient3d)", opacity: 0.9  },
    ];

    return (
        <g>
            {faces.map(face => (
                <polygon
                    key={face.id}
                    points={face.points.map(c => `${c.x},${c.y}`).join(' ')}
                    fill={face.fill}
                    opacity={face.opacity}
                />
            ))}

            <line x1={topCorners[1].x} y1={topCorners[1].y} x2={topCorners[2].x} y2={topCorners[2].y} stroke={water.highlight} strokeWidth="2" />
            <line x1={topCorners[2].x} y1={topCorners[2].y} x2={topCorners[3].x} y2={topCorners[3].y} stroke={water.highlight} strokeWidth="2" />
        </g>
    );
};
