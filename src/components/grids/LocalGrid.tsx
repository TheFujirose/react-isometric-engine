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
import { IsometricAxes } from '../axes/IsometricAxes.js';
import { FloorGrid } from './FloorGrid.js';
import { TerrainBlocks } from './TerrainBlocks.js';
import { AxisCross } from './AxisCross.js';
import { GlobalOriginMarker } from './GlobalOriginMarker.js';
import {
    type Cell,
    type Grid,
    type GridDims,
    GLOBAL_CELL_SIZE,
    LOCAL_GRID_WORLD_SIZE,
    LOCAL_CELL_SIZE,
    LOCAL_WALL_HEIGHT,
    gridMetrics,
} from '../../types.js';
import { DEFAULT_SCENE_COLORS, resolveSceneColors, alpha, type SceneColors } from '../../colors.js';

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
    /**
     * Global grid dimensions in cells, used to locate the fine grid's origin. Defaults to
     * the legacy 20x20 square. The fine grid is assumed to cover the same world extent as
     * the global grid at LOCAL_CELL_SIZE resolution.
     */
    dims?: GridDims;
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
    dims,
    colors,
}) => {
    const { halfSpanX, halfSpanY } = React.useMemo(() => gridMetrics(dims), [dims]);
    const c = React.useMemo(() => resolveSceneColors(colors), [colors]);

    // Vessel world-space center — continuous, changes every animation frame during motion.
    const cx = globalX * GLOBAL_CELL_SIZE;
    const cy = globalY * GLOBAL_CELL_SIZE;

    // Quantized vessel center, snapped to the nearest LOCAL_CELL_SIZE (8px) step. Only
    // changes when the vessel crosses an 8px world-space boundary, not every frame — used
    // exclusively to key TerrainBlocks' fine-grid sampling so its geometry memo doesn't
    // thrash on every sub-pixel position update while the vessel is moving continuously.
    const qcx = Math.round(cx / LOCAL_CELL_SIZE) * LOCAL_CELL_SIZE;
    const qcy = Math.round(cy / LOCAL_CELL_SIZE) * LOCAL_CELL_SIZE;

    // Grid geometry (all derived from global constants)
    const half   = LOCAL_GRID_WORLD_SIZE / 2;   // 60 px — half-extent from center
    const step   = LOCAL_CELL_SIZE;              // 8 px  — cell size
    const nCells = LOCAL_GRID_WORLD_SIZE / step; // 15    — cells per axis
    const nZStep = LOCAL_WALL_HEIGHT / step;     // 5     — Z levels

    // Convert compass heading to radians (clockwise from north).
    // Convention: local +X = right (east when heading 0), local +Y = forward (–Y world when heading 0).
    // With this formula: rotate(1,0) = (cos h, sin h) and rotate(0,1) = (sin h, –cos h).
    const h = (localRotation * Math.PI) / 180;

    /** Rotate a local-frame offset into world space, WITHOUT adding the vessel center.
     *  Position-independent — identity only changes when heading changes, so the on-screen
     *  shape it drives (FloorGrid, AxisCross, TerrainBlocks corners) can stay memoized across
     *  continuous position updates; the vessel-center translation is applied once below via
     *  `originDelta` instead of being baked into every point. */
    const rotateLocal = React.useCallback((lx: number, ly: number) => ({
        x: lx * Math.cos(h) + ly * Math.sin(h),
        y: lx * Math.sin(h) - ly * Math.cos(h),
    }), [h]);

    /** Quantized absolute world-space point for a local-frame offset — used ONLY for the
     *  getFineCell sampling lookup in TerrainBlocks, never for screen geometry. Snapping to
     *  qcx/qcy means TerrainBlocks' obstacle content only recomputes on an 8px boundary
     *  crossing instead of every frame. */
    const worldPointQuantized = React.useCallback((lx: number, ly: number) => ({
        x: qcx + lx * Math.cos(h) + ly * Math.sin(h),
        y: qcy + lx * Math.sin(h) - ly * Math.cos(h),
    }), [qcx, qcy, h]);

    // Screen-space delta between world origin and the true continuous vessel center. Cheap
    // (2 toScreen calls) and recomputed every frame, but only feeds a <g transform> attribute
    // update downstream, not a geometry rebuild — this is what keeps motion pixel-smooth while
    // rotateLocal-driven geometry stays memoized across position-only changes.
    const originDelta = React.useMemo(() => {
        const s0 = toScreen(0, 0, 0);
        const s1 = toScreen(cx, cy, 0);
        return { dx: s1.x - s0.x, dy: s1.y - s0.y };
    }, [toScreen, cx, cy]);

    /** Fine grid cell at the given world-space point (null if out of bounds). */
    const getFineCell = React.useCallback((wx: number, wy: number) => {
        const col = Math.floor((wx + halfSpanX) / LOCAL_CELL_SIZE);
        const row = Math.floor((wy + halfSpanY) / LOCAL_CELL_SIZE);
        return fineGrid[row]?.[col] ?? null;
    }, [fineGrid, halfSpanX, halfSpanY]);

    return (
        <g>
            {showLocalGrid && (
                <g transform={`translate(${originDelta.dx}, ${originDelta.dy})`}>
                    {/* Center Z-axis cross (XZ and YZ planes at local origin) */}
                    <AxisCross half={half} step={step} nCells={nCells} nZStep={nZStep} rotate={rotateLocal} toScreen={toScreen} colors={c} />

                    {/* Floor wireframe */}
                    <FloorGrid half={half} step={step} nCells={nCells} rotate={rotateLocal} toScreen={toScreen} colors={c} />

                    {/* Topographic terrain blocks */}
                    <TerrainBlocks half={half} step={step} nCells={nCells} rotate={rotateLocal} sampleWorld={worldPointQuantized} toScreen={toScreen} getFineCell={getFineCell} colors={c} />
                </g>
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
