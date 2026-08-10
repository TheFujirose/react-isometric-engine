/**
 * @file SceneRenderer.tsx
 * @description Unified isometric SVG engine for mapping and force visualization scenes.
 * Pure/prop-driven: all state that used to come from a Redux store is passed in via `sceneState`,
 * and all colors default to {@link DEFAULT_SCENE_COLORS} unless overridden via `colors`.
 */
import React from 'react';
import { getToScreen } from 'isometric-physics';
import {
    GLOBAL_CELL_SIZE,
    CellTypes,
    DEFAULT_GRID_DIMS,
    gridMetrics,
    dimsOfGrid,
    type Grid,
    type GridDims,
    type CellDiscoveryState,
} from '../../types.js';
import type { SceneColors } from '../../colors.js';

import { IsometricGrid } from '../grids/IsometricGrid.js';
import { IsometricAxes } from '../axes/IsometricAxes.js';
import { WaterBlock } from '../entity/WaterBlock.js';
import { SceneEnvironment } from './SceneEnvironment.js';
import { LocalGrid } from '../grids/LocalGrid.js';
import { GlobalGridOverlay } from '../grids/GlobalGridOverlay.js';
import { GridCellIcon } from '../entity/GridCellIcon.js';
import { CourseTrailArrows } from '../vectors/CourseTrailArrows.js';
import { FlowParticles } from '../vectors/FlowParticles.js';
import { FloatingObject } from '../entity/FloatingObject.js';
import { useAnimationClock } from '../../hooks/useAnimationClock.js';
import { useWorldInstances, wrap } from '../../hooks/useWorldInstances.js';
import { useForceVectors } from '../../hooks/useForceVectors.js';

/** State that would otherwise be read from a store — lifted to a prop so this component stays portable. */
export interface SceneState {
    activeSceneId: string;
    showGlobalGrid: boolean;
    showGlobalAxes: boolean;
    showLocalAxes: boolean;
    showLocalGrid: boolean;
    currentHeading: number;
    currentSpeed: number;
    effectiveSpeed: number;
    effectiveHeading: number;
    /** Fine-resolution occupancy grid sampled beneath the vessel for the local grid's terrain blocks. */
    fineGrid: Grid;
    courseTrail: { x: number; y: number }[];
    showCourseTrail: boolean;
    occupancyGrid: Grid;
    navigationGrid: Grid;
    discoveredCells: CellDiscoveryState[];
    obstacleOverrides: Record<number, boolean>;
    showFogOfWar: boolean;
    /**
     * Global grid dimensions in cells. Omit to fall back to `occupancyGrid`'s own shape,
     * and failing that the legacy 20x20 square. Supply explicitly when the discovery
     * arrays must match a grid that hasn't arrived yet.
     */
    gridDims?: GridDims;
    /**
     * Whether the world wraps at its edges. True (default) preserves the endless demo
     * world; set false for a real occupancy grid, which has hard edges — see
     * {@link useWorldInstances}.
     */
    toroidal?: boolean;
    /**
     * Whether to draw the vessel at all — its local grid and current-cell highlight.
     * True by default.
     *
     * @remarks
     * Set false when the caller has no trustworthy position. Drawing a vessel is a claim
     * about where it is, and a scene that also renders real occupancy data makes that
     * claim look authoritative; omitting it is the only honest option when the position
     * is unknown. Everything else — map, obstacles, fog, trail — still renders.
     */
    showVessel?: boolean;
}

export interface SceneRendererProps {
    width?: number;
    height?: number;
    scale?: number;
    offset?: { x: number, y: number };
    interactionProps?: React.SVGProps<SVGSVGElement>;
    preserveAspectRatio?: string;

    mappingData?: {
        globalX: number;
        globalY: number;
        setGlobalX?: (val: number) => void;
        setGlobalY?: (val: number) => void;
        localRotationOverride?: number;
    };

    forcesData?: {
        time: number;
    };

    /** State that would otherwise be read from a store. */
    sceneState: SceneState;
    /** Color overrides. Defaults to {@link DEFAULT_SCENE_COLORS}. */
    colors?: Partial<SceneColors>;
}

/**
 * Unified isometric SVG engine for mapping and force visualization scenes.
 */
export const SceneRenderer: React.FC<SceneRendererProps> = ({
    width = 750,
    height = 550,
    scale = 1.0,
    offset = { x: 0, y: 0 },
    interactionProps = {},
    mappingData,
    forcesData,
    preserveAspectRatio,
    sceneState,
    colors,
}) => {
    const {
        showGlobalGrid,
        showGlobalAxes,
        showLocalAxes,
        showLocalGrid,
        currentHeading,
        currentSpeed: envCurrentSpeed,
        effectiveSpeed,
        effectiveHeading,
        activeSceneId,
        fineGrid,
        courseTrail,
        showCourseTrail,
        occupancyGrid,
        navigationGrid,
        discoveredCells,
        obstacleOverrides,
        showFogOfWar,
        gridDims,
        toroidal = true,
        showVessel = true,
    } = sceneState;

    // One resolution of the grid's shape, shared by every layer below, so the overlay,
    // water plane, wireframe, vessel-cell highlight and axis marker cannot drift apart.
    const dims = React.useMemo(
        () => gridDims ?? dimsOfGrid(occupancyGrid) ?? DEFAULT_GRID_DIMS,
        [gridDims, occupancyGrid],
    );
    const { limitX, limitY, halfSpanX, halfSpanY } = React.useMemo(() => gridMetrics(dims), [dims]);

    // Fallback animation clock, used only when the caller doesn't supply `forcesData.time` AND
    // the active scene actually consumes it (only the 'forces' scene does) — otherwise this
    // would tick at 60fps for no reason on scenes that never read `time`.
    const forcesTimeNeeded = activeSceneId === 'forces' && forcesData?.time === undefined;
    const internalTime = useAnimationClock(forcesTimeNeeded);
    const time = forcesData?.time ?? internalTime;

    const toScreen = React.useMemo(
        () => getToScreen(width / 2 + offset.x, height / 2 + offset.y, scale),
        [width, height, offset.x, offset.y, scale],
    );

    // Only wrap in a toroidal world; a real map has edges, so the vessel keeps its true
    // (possibly out-of-bounds) coordinates and the highlight simply leaves the grid.
    const constrainedX = toroidal ? wrap(mappingData?.globalX ?? 0, limitX) : (mappingData?.globalX ?? 0);
    const constrainedY = toroidal ? wrap(mappingData?.globalY ?? 0, limitY) : (mappingData?.globalY ?? 0);

    const worldInstances = useWorldInstances(mappingData, toScreen, dims, toroidal);

    const currentRad = React.useMemo(() => (currentHeading * Math.PI) / 180, [currentHeading]);
    const forceVectors = useForceVectors(currentHeading, envCurrentSpeed);

    return (
        <svg
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio={preserveAspectRatio}
            className="w-full h-auto bg-gradient-to-b from-slate-800 to-slate-900 shadow-xl"
            style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none' }}
            {...interactionProps}
        >
            <SceneEnvironment width={width} height={height} colors={colors} />
            <WaterBlock size={halfSpanX} sizeY={halfSpanY} toScreen={toScreen} colors={colors} />

            {showGlobalGrid && (
                <IsometricGrid size={halfSpanX} sizeY={halfSpanY} step={GLOBAL_CELL_SIZE} toScreen={toScreen} colors={colors} />
            )}

            {activeSceneId === 'mapping' && (
                <CourseTrailArrows toScreen={toScreen} courseTrail={courseTrail} visible={showCourseTrail} colors={colors} />
            )}

            {activeSceneId === 'mapping' && (
                <GlobalGridOverlay
                    toScreen={toScreen}
                    occupancyGrid={occupancyGrid}
                    navigationGrid={navigationGrid}
                    discoveredCells={discoveredCells}
                    obstacleOverrides={obstacleOverrides}
                    showFogOfWar={showFogOfWar}
                    dims={dims}
                    colors={colors}
                />
            )}

            {activeSceneId === 'mapping' && mappingData && showVessel && (
                <GridCellIcon
                    cx={Math.floor(constrainedX + limitX) * GLOBAL_CELL_SIZE - halfSpanX}
                    cy={Math.floor(constrainedY + limitY) * GLOBAL_CELL_SIZE - halfSpanY}
                    toScreen={toScreen}
                    cellType={CellTypes.current}
                    opacity={0.85}
                    colors={colors}
                />
            )}

            {activeSceneId === 'mapping' && mappingData && showVessel && worldInstances.map((inst) => (
                <g key={`${inst.x}-${inst.y}`} opacity={inst.opacity}>
                    <LocalGrid
                        globalX={inst.x}
                        globalY={inst.y}
                        localRotation={mappingData.localRotationOverride ?? effectiveHeading}
                        showLocalAxes={showLocalAxes}
                        showLocalGrid={showLocalGrid}
                        toScreen={toScreen}
                        pointScreen={inst.pointScreen}
                        globalOriginScreen={inst.globalOriginScreen}
                        fineGrid={fineGrid}
                        dims={dims}
                        colors={colors}
                    />
                </g>
            ))}

            {showGlobalAxes && (
                <IsometricAxes
                    origin={{ x: halfSpanX, y: halfSpanY, z: 0 }}
                    length={3 * GLOBAL_CELL_SIZE}
                    lengthZ={3 * GLOBAL_CELL_SIZE}
                    toScreen={toScreen}
                    colors={colors}
                />
            )}

            {activeSceneId === 'forces' && (
                <>
                    <FlowParticles
                        velocity={forceVectors.current}
                        time={time}
                        toScreen={toScreen}
                        colors={colors}
                    />
                    <FloatingObject
                        time={time}
                        objectHeading={effectiveHeading}
                        currentRad={currentRad}
                        forces={forceVectors}
                        toScreen={toScreen}
                        colors={colors}
                    />
                </>
            )}
        </svg>
    );
};
