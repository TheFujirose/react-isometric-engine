/**
 * @file LocalGrid.tsx
 * @description Renders the local coordinate frame on the isometric scene.
 * @remarks
 * Layout (all dimensions derived from GLOBAL_CELL_SIZE):
 *   • Floor  (XY plane) — wireframe grid 3 global cells across, with obstacle cells
 *     highlighted in error-red when the local cell overlaps a fine-grid occupied cell.
 *   • Front wall (XZ plane) — vertical grid along the −Y edge of the local frame.
 *   • Side wall  (YZ plane) — vertical grid along the −X edge of the local frame.
 *
 * Coordinate convention: x = column (left→right), y = row (top→down), z = up.
 */
import React from 'react';
import { IsometricAxes } from './IsometricAxes.js';
import { FloorGrid } from './FloorGrid.js';
import { TerrainBlocks } from './TerrainBlocks.js';
import { AxisCross } from './AxisCross.js';
import { GlobalOriginMarker } from './GlobalOriginMarker.js';
import {
    type Cell,
    type Grid,
    GLOBAL_CELL_SIZE,
    GLOBAL_GRID_SIZE,
    LOCAL_GRID_WORLD_SIZE,
    LOCAL_CELL_SIZE,
    LOCAL_WALL_HEIGHT,
} from '../types.js';
import { DEFAULT_SCENE_COLORS, resolveSceneColors, alpha, type SceneColors } from '../colors.js';

export interface LocalGridProps {
    globalX: number;
    globalY: number;
    localRotation: number;
    showLocalAxes: boolean;
    showLocalGrid: boolean;
    toScreen: (x: number, y: number, z: number) => Cell;
    pointScreen: Cell;
    globalOriginScreen: Cell;
    /** Fine-resolution occupancy grid, sampled beneath the vessel to render obstacle blocks. */
    fineGrid: Grid;
    /** Color overrides. Defaults to {@link DEFAULT_SCENE_COLORS}. */
    colors?: Partial<SceneColors>;
}

/**
 * Renders the local coordinate frame (floor grid, Z-axis walls, terrain blocks,
 * vessel shadow, local origin marker, and global origin pole) centred on the vessel.
 */
export const LocalGrid: React.FC<LocalGridProps> = React.memo(({
    globalX,
    globalY,
    localRotation,
    showLocalAxes,
    showLocalGrid,
    toScreen = (x: number, y: number) => ({ x: x / 2, y: y / 2 }),
    pointScreen,
    globalOriginScreen,
    fineGrid,
    colors,
}) => {
    const c = resolveSceneColors(colors);

    // Vessel world-space center
    const cx = globalX * GLOBAL_CELL_SIZE;
    const cy = globalY * GLOBAL_CELL_SIZE;

    // Grid geometry (all derived from global constants)
    const half   = LOCAL_GRID_WORLD_SIZE / 2;   // 60 px — half-extent from center
    const step   = LOCAL_CELL_SIZE;              // 8 px  — cell size
    const nCells = LOCAL_GRID_WORLD_SIZE / step; // 15    — cells per axis
    const nZStep = LOCAL_WALL_HEIGHT / step;     // 5     — Z levels

    // Convert compass heading to radians (clockwise from north).
    // Convention: local +X = right (east when heading 0), local +Y = forward (–Y world when heading 0).
    // With this formula: rotate(1,0) = (cos h, sin h) and rotate(0,1) = (sin h, –cos h).
    const h = (localRotation * Math.PI) / 180;

    /** Rotate a local-frame offset to world space and add the vessel center. */
    const rotate = React.useCallback((lx: number, ly: number) => ({
        x: cx + lx * Math.cos(h) + ly * Math.sin(h),
        y: cy + lx * Math.sin(h) - ly * Math.cos(h),
    }), [cx, cy, h]);

    // Pixel offset that maps world coordinates to fine grid indices
    const fineOffset = (GLOBAL_GRID_SIZE / 2) * GLOBAL_CELL_SIZE; // = 400px

    /** Fine grid cell at the given world-space point (null if out of bounds). */
    const getFineCell = React.useCallback((wx: number, wy: number) => {
        const col = Math.floor((wx + fineOffset) / LOCAL_CELL_SIZE);
        const row = Math.floor((wy + fineOffset) / LOCAL_CELL_SIZE);
        return fineGrid[row]?.[col] ?? null;
    }, [fineGrid, fineOffset]);

    return (
        <g>
            {showLocalGrid && (
                <>
                    {/* Center Z-axis cross (XZ and YZ planes at local origin) */}
                    <AxisCross half={half} step={step} nCells={nCells} nZStep={nZStep} rotate={rotate} toScreen={toScreen} colors={c} />

                    {/* Floor wireframe */}
                    <FloorGrid half={half} step={step} nCells={nCells} rotate={rotate} toScreen={toScreen} colors={c} />

                    {/* Topographic terrain blocks */}
                    <TerrainBlocks half={half} step={step} nCells={nCells} rotate={rotate} toScreen={toScreen} getFineCell={getFineCell} colors={c} />
                </>
            )}

            {/* Local axes */}
            {showLocalAxes && (
                <IsometricAxes
                    origin={{ x: cx, y: cy, z: 0 }}
                    length={50}
                    toScreen={toScreen}
                    rotation={localRotation}
                    colors={colors}
                />
            )}

            {/* Vessel markers */}
            <ellipse
                cx={pointScreen.x} cy={pointScreen.y + 5}
                rx="12" ry="6"
                fill={c.common.black} opacity="0.3"
            />
            {/* Global-origin marker elevated to the top of the Z walls */}
            <GlobalOriginMarker globalOriginScreen={globalOriginScreen} toScreen={toScreen} colors={c} />
            <circle
                cx={pointScreen.x} cy={pointScreen.y}
                r="8"
                fill={c.map.localOrigin}
                stroke={alpha(c.map.localOrigin, 0.4)}
                strokeWidth="2"
                filter="url(#glow)"
            />
        </g>
    );
});
