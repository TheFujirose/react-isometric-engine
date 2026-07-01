/**
 * @file SceneRenderer.tsx
 * @description Unified isometric SVG engine for mapping and force visualization scenes.
 * Pure/prop-driven: all state that used to come from a Redux store is passed in via `sceneState`,
 * and all colors default to {@link DEFAULT_SCENE_COLORS} unless overridden via `colors`.
 */
import React from 'react';
import { getToScreen } from 'isometric-physics';
import { GLOBAL_CELL_SIZE, GLOBAL_GRID_SIZE, CellTypes, type Grid, type CellDiscoveryState } from '../types.js';
import type { SceneColors } from '../colors.js';

import { IsometricGrid } from './IsometricGrid.js';
import { IsometricAxes } from './IsometricAxes.js';
import { WaterBlock } from './WaterBlock.js';
import { SceneEnvironment } from './SceneEnvironment.js';
import { LocalGrid } from './LocalGrid.js';
import { GlobalGridOverlay } from './GlobalGridOverlay.js';
import { GridCellIcon } from './GridCellIcon.js';
import { CourseTrailArrows } from './CourseTrailArrows.js';
import { FlowParticles } from './FlowParticles.js';
import { FloatingObject } from './FloatingObject.js';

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

    const [internalTime, setInternalTime] = React.useState(0);

    /**
     * Sets up an animation loop to update the internal time state for animating forces
     * visualization, used only when the caller doesn't supply `forcesData.time`.
     */
    React.useEffect(() => {
        let frameId: number;
        const start = performance.now();
        const animate = (now: number) => {
            setInternalTime((now - start) / 1000);
            frameId = requestAnimationFrame(animate);
        };
        frameId = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(frameId);
    }, []);

    const toScreen = React.useMemo(
        () => getToScreen(width / 2 + offset.x, height / 2 + offset.y, scale),
        [width, height, offset.x, offset.y, scale],
    );

    const gridLimit = GLOBAL_GRID_SIZE / 2;
    const worldSize = gridLimit * GLOBAL_CELL_SIZE;
    const fadeThreshold = 0.4;

    // Wraps a value within the range [-limit, limit] for seamless grid wrapping.
    const wrap = (val: number, limit: number) => {
        const size = limit * 2;
        return ((((val + limit) % size) + size) % size) - limit;
    };
    const constrainedX = wrap(mappingData?.globalX ?? 0, gridLimit);
    const constrainedY = wrap(mappingData?.globalY ?? 0, gridLimit);

    /**
     * Memoized array of world instances for rendering local grids: calculates the positions
     * and opacities of local grid instances based on the current global coordinates and grid
     * limits, generating multiple instances to create a seamless wrapping effect when panning
     * across the global grid. Opacity fades with distance from the center.
     */
    const worldInstances = React.useMemo(() => {
        if (!mappingData) return [];

        const span = gridLimit * 2;
        const results = [];
        const searchRange = Math.max(1, Math.ceil(worldSize / (span * GLOBAL_CELL_SIZE)));

        for (let dx = -span * searchRange; dx <= span * searchRange; dx += span) {
            for (let dy = -span * searchRange; dy <= span * searchRange; dy += span) {
                const instX = constrainedX + dx;
                const instY = constrainedY + dy;
                const distToCenterX = Math.abs(instX);
                const distToCenterY = Math.abs(instY);
                const opacityX = Math.max(0, Math.min(1, (gridLimit + fadeThreshold / 2 - distToCenterX) / fadeThreshold));
                const opacityY = Math.max(0, Math.min(1, (gridLimit + fadeThreshold / 2 - distToCenterY) / fadeThreshold));
                const opacity = Math.pow(opacityX * opacityY, 1.5);

                if (opacity > 0.005) {
                    results.push({
                        x: instX,
                        y: instY,
                        opacity,
                        pointScreen: toScreen(instX * GLOBAL_CELL_SIZE, instY * GLOBAL_CELL_SIZE, 0),
                        globalOriginScreen: toScreen(0, 0, 0)
                    });
                }
            }
        }
        return results;
    }, [mappingData, constrainedX, constrainedY, gridLimit, fadeThreshold, toScreen, worldSize]);

    const currentRad = React.useMemo(() => currentHeading * Math.PI / 180, [currentHeading]);

    /**
     * Memoized force vectors for gravity, buoyancy, current, and drag, based on the current
     * speed and heading of the environment.
     */
    const forceVectors = React.useMemo(() => {
        const currentMag = envCurrentSpeed * 14;
        const dragMag = envCurrentSpeed * 7;
        return {
            gravity:  { x: 0, y: 0, z: -70 },
            buoyancy: { x: 0, y: 0, z: 70 },
            current:  { x: Math.sin(currentRad) * currentMag, y: Math.cos(currentRad) * currentMag, z: 0 },
            drag:     { x: -Math.sin(currentRad) * dragMag,   y: -Math.cos(currentRad) * dragMag,   z: 0 },
        };
    }, [currentRad, envCurrentSpeed]);

    return (
        <svg
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio={preserveAspectRatio}
            className="w-full h-auto bg-gradient-to-b from-slate-800 to-slate-900 shadow-xl"
            style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none' }}
            {...interactionProps}
        >
            <SceneEnvironment width={width} height={height} colors={colors} />
            <WaterBlock size={worldSize} toScreen={toScreen} colors={colors} />

            {showGlobalGrid && <IsometricGrid size={worldSize} step={GLOBAL_CELL_SIZE} toScreen={toScreen} colors={colors} />}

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
                    cx={Math.floor(constrainedX + gridLimit) * GLOBAL_CELL_SIZE - worldSize}
                    cy={Math.floor(constrainedY + gridLimit) * GLOBAL_CELL_SIZE - worldSize}
                    toScreen={toScreen}
                    cellType={CellTypes.current}
                    opacity={0.85}
                    colors={colors}
                />
            )}

            {activeSceneId === 'mapping' && mappingData && worldInstances.map((inst, idx) => (
                <g key={`${idx}-${inst.x}-${inst.y}`} opacity={inst.opacity}>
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
                    origin={{ x: worldSize, y: worldSize, z: 0 }}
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
                        time={forcesData?.time ?? internalTime}
                        toScreen={toScreen}
                        colors={colors}
                    />
                    <FloatingObject
                        time={forcesData?.time ?? internalTime}
                        objectHeading={effectiveHeading}
                        currentSpeed={envCurrentSpeed}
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
