/**
 * @file SceneRenderer.tsx
 * @description Unified isometric SVG engine for mapping and force visualization scenes.
 * Pure/prop-driven: all state that used to come from a Redux store is passed in via `sceneState`,
 * and all colors default to {@link DEFAULT_SCENE_COLORS} unless overridden via `colors`.
 */
import React from 'react';
import { getToScreen } from 'isometric-physics';
import { GLOBAL_CELL_SIZE, CellTypes, type Grid, type CellDiscoveryState } from '../../types.js';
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
import { useWorldInstances, GRID_LIMIT, WORLD_SIZE, wrap } from '../../hooks/useWorldInstances.js';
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
    } = sceneState;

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

    const constrainedX = wrap(mappingData?.globalX ?? 0, GRID_LIMIT);
    const constrainedY = wrap(mappingData?.globalY ?? 0, GRID_LIMIT);

    const worldInstances = useWorldInstances(mappingData, toScreen);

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
            <WaterBlock size={WORLD_SIZE} toScreen={toScreen} colors={colors} />

            {showGlobalGrid && <IsometricGrid size={WORLD_SIZE} step={GLOBAL_CELL_SIZE} toScreen={toScreen} colors={colors} />}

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
                    colors={colors}
                />
            )}

            {activeSceneId === 'mapping' && mappingData && (
                <GridCellIcon
                    cx={Math.floor(constrainedX + GRID_LIMIT) * GLOBAL_CELL_SIZE - WORLD_SIZE}
                    cy={Math.floor(constrainedY + GRID_LIMIT) * GLOBAL_CELL_SIZE - WORLD_SIZE}
                    toScreen={toScreen}
                    cellType={CellTypes.current}
                    opacity={0.85}
                    colors={colors}
                />
            )}

            {activeSceneId === 'mapping' && mappingData && worldInstances.map((inst) => (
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
                        colors={colors}
                    />
                </g>
            ))}

            {showGlobalAxes && (
                <IsometricAxes
                    origin={{ x: WORLD_SIZE, y: WORLD_SIZE, z: 0 }}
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
