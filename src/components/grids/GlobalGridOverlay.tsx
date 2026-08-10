/**
 * @file GlobalGridOverlay.tsx
 * @description Unified global grid overlay combining obstacle rendering, navigation path
 * rendering, and fog-of-war at GLOBAL_CELL_SIZE precision.
 * @remarks
 * Discovery states per global cell:
 *   0 UNKNOWN  — full fog; everything hidden even if occupancyGrid/navigationGrid knows about it
 *   1 VISIBLE  — vessel nearby; shown at full brightness, no fog
 *   2 VISITED  — vessel was here; shown dimly, fog haze applied on top
 *
 * Render layer order (painter's algorithm):
 *   visited obstacles  → visited nav cells → fog haze → visible obstacles → visible nav cells → full fog
 *
 * Obstacle geometry is merged into SVG <path> strings. Navigation cells use GridCellIcon
 * (individual polygons) since each cell type has a distinct color.
 */
import React from 'react';
import {
    CellTypes,
    GLOBAL_CELL_SIZE,
    gridMetrics,
    dimsOfGrid,
    type Cell,
    type Grid,
    type GridDims,
    type CellDiscoveryState,
} from '../../types.js';
import { DEFAULT_SCENE_COLORS, resolveSceneColors, alpha, type SceneColors } from '../../colors.js';
import { GridCellIcon } from '../entity/GridCellIcon.js';
import { ObjectiveMarker } from '../entity/ObjectiveMarker.js';

export interface GlobalGridOverlayProps {
    /** Projection function to convert 3D coordinates to 2D screen coordinates. */
    toScreen: (x: number, y: number, z: number) => Cell;
    /** Occupancy grid — cells marked `CellTypes.occupied` render as obstacles. */
    occupancyGrid: Grid;
    /** Navigation grid — non-empty cells render as GridCellIcon tiles. */
    navigationGrid: Grid;
    /** Flat row-major discovery state per global cell. Index = row * dims.cols + col. */
    discoveredCells: CellDiscoveryState[];
    /** Flat row-major map of manually-overridden obstacle cells. Same stride as `discoveredCells`. */
    obstacleOverrides: Record<number, boolean>;
    /** Whether fog-of-war should be applied to undiscovered/visited cells. */
    showFogOfWar: boolean;
    /**
     * Grid dimensions in cells. Defaults to the dimensions of `occupancyGrid` itself, and
     * failing that to the legacy 20x20 square — so an occupancy grid of any size renders
     * correctly without the caller having to say so twice.
     */
    dims?: GridDims;
    /** Color overrides. Defaults to {@link DEFAULT_SCENE_COLORS}. */
    colors?: Partial<SceneColors>;
}

interface NavCellEntry {
    cx: number;
    cy: number;
    type: number;
    key: string;
    discoveryState: CellDiscoveryState;
}

/**
 * Renders a unified global grid overlay combining obstacle rendering, navigation path
 * rendering, and fog-of-war.
 */
export const GlobalGridOverlay: React.FC<GlobalGridOverlayProps> = React.memo(({
    toScreen,
    occupancyGrid,
    navigationGrid,
    discoveredCells,
    obstacleOverrides,
    showFogOfWar,
    dims,
    colors,
}) => {
    const c = resolveSceneColors(colors);

    // Prefer explicit dims, else the occupancy grid's own shape, else the legacy square.
    // Deriving from the payload means a resized map is picked up automatically rather
    // than silently cropped to 20x20, which is what used to happen.
    const { cols, rows, halfSpanX, halfSpanY } = React.useMemo(
        () => gridMetrics(dims ?? dimsOfGrid(occupancyGrid)),
        [dims, occupancyGrid],
    );

    /**
     * Build four SVG path strings (obstacles + fog) in a single grid pass:
     *   visibleObstacleD — obstacles in VISIBLE cells (discoveryState === 1)
     *   visitedObstacleD — obstacles in VISITED cells (discoveryState === 2)
     *   visitedD         — fog haze over VISITED cells (discoveryState === 2)
     *   unrevealedD      — full fog over UNKNOWN cells (discoveryState === 0)
     */
    const { visibleObstacleD, visitedObstacleD, visitedD, unrevealedD } = React.useMemo(() => {
        let visibleObs  = '';
        let visitedObs  = '';
        let visited     = '';
        let unrevealed  = '';

        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                const idx = row * cols + col;
                const discoveryState = (discoveredCells[idx] ?? 0) as CellDiscoveryState;
                const hasObstacle =
                    occupancyGrid[row]?.[col]?.type === CellTypes.occupied ||
                    obstacleOverrides[idx] === true;

                const wx = col * GLOBAL_CELL_SIZE - halfSpanX;
                const wy = row * GLOBAL_CELL_SIZE - halfSpanY;

                const tl = toScreen(wx,                    wy,                    0);
                const tr = toScreen(wx + GLOBAL_CELL_SIZE, wy,                    0);
                const br = toScreen(wx + GLOBAL_CELL_SIZE, wy + GLOBAL_CELL_SIZE, 0);
                const bl = toScreen(wx,                    wy + GLOBAL_CELL_SIZE, 0);

                const seg = `M${tl.x},${tl.y}L${tr.x},${tr.y}L${br.x},${br.y}L${bl.x},${bl.y}Z`;

                if (showFogOfWar) {
                    if (discoveryState === 0) {
                        unrevealed += seg;
                    } else if (discoveryState === 2) {
                        visited += seg;
                        if (hasObstacle) visitedObs += seg;
                    } else {
                        // VISIBLE (state === 1)
                        if (hasObstacle) visibleObs += seg;
                    }
                } else {
                    // Fog disabled — show all obstacles immediately regardless of discovery
                    if (hasObstacle) visibleObs += seg;
                }
            }
        }

        return {
            visibleObstacleD: visibleObs,
            visitedObstacleD: visitedObs,
            visitedD: visited,
            unrevealedD: unrevealed,
        };
    }, [occupancyGrid, discoveredCells, obstacleOverrides, showFogOfWar, toScreen, rows, cols, halfSpanX, halfSpanY]);

    /** Collects navigation cells split by discovery state so they render in the correct fog layer. */
    const { visitedNavCells, visibleNavCells } = React.useMemo(() => {
        const navRows = navigationGrid.length;
        const navCols = navigationGrid[0]?.length ?? 0;
        // Centre the nav layer on the SAME span as the obstacle layer. Using the nav
        // grid's own dimensions here (as this did before) silently offsets the two
        // layers relative to each other whenever the grids differ in size.
        const offsetX = halfSpanX;
        const offsetY = halfSpanY;

        const visited: NavCellEntry[] = [];
        const visible: NavCellEntry[] = [];

        for (let ri = 0; ri < navRows; ri++) {
            for (let ci = 0; ci < navCols; ci++) {
                const cell = navigationGrid[ri]?.[ci];
                if (!cell || cell.type === undefined || cell.type === CellTypes.empty) continue;

                // Stride must be the DISCOVERY grid's width, not the nav grid's and not a
                // hardcoded 20. Reading with the wrong stride shifts every row's fog state
                // by (cols - navCols) and makes nav tiles wink in and out at random.
                const idx = ri * cols + ci;
                const discoveryState = (discoveredCells[idx] ?? 0) as CellDiscoveryState;

                // When fog is disabled show everything; otherwise hide unknown cells.
                if (showFogOfWar && discoveryState === 0) continue;

                const entry: NavCellEntry = {
                    cx: cell.x * GLOBAL_CELL_SIZE - offsetX,
                    cy: cell.y * GLOBAL_CELL_SIZE - offsetY,
                    type: cell.type,
                    key: `${cell.x}-${cell.y}`,
                    discoveryState,
                };

                if (!showFogOfWar || discoveryState === 1) {
                    visible.push(entry);
                } else {
                    // discoveryState === 2 (VISITED) — render under fog haze
                    visited.push(entry);
                }
            }
        }

        return { visitedNavCells: visited, visibleNavCells: visible };
    }, [navigationGrid, discoveredCells, showFogOfWar, cols, halfSpanX, halfSpanY]);

    return (
        <g data-layer="global-grid-overlay">
            {/* Obstacles in visited cells — dim; fog haze will overlay these */}
            {visitedObstacleD && (
                <path
                    d={visitedObstacleD}
                    fill={alpha(c.error.main, 0.25)}
                    stroke={alpha(c.error.light, 0.2)}
                    strokeWidth={0.5}
                />
            )}

            {/* Navigation cells in visited state — rendered under fog haze */}
            {visitedNavCells.map((cell) => (
                <GridCellIcon
                    key={cell.key}
                    cx={cell.cx}
                    cy={cell.cy}
                    toScreen={toScreen}
                    cellType={cell.type as Parameters<typeof GridCellIcon>[0]['cellType']}
                    opacity={0.35}
                    colors={colors}
                />
            ))}

            {/* Visited fog haze — sits on top of dim obstacles and visited nav cells */}
            {showFogOfWar && visitedD && (
                <path d={visitedD} fill={alpha(c.scene.skyDark, 0.55)} />
            )}

            {/* Obstacles in visible cells — full brightness, above fog haze */}
            {visibleObstacleD && (
                <path
                    d={visibleObstacleD}
                    fill={alpha(c.error.main, 0.6)}
                    stroke={c.error.light}
                    strokeWidth={0.5}
                />
            )}

            {/* Navigation cells in visible state (and fog-off cells) — above fog haze */}
            {visibleNavCells.map((cell) => (
                <React.Fragment key={cell.key}>
                    <GridCellIcon
                        cx={cell.cx}
                        cy={cell.cy}
                        toScreen={toScreen}
                        cellType={cell.type as Parameters<typeof GridCellIcon>[0]['cellType']}
                        colors={colors}
                    />
                    {cell.type === CellTypes.objective && (
                        <ObjectiveMarker cx={cell.cx} cy={cell.cy} toScreen={toScreen} colors={colors} />
                    )}
                </React.Fragment>
            ))}

            {/* Full fog — unrevealed cells; covers everything unknown */}
            {showFogOfWar && unrevealedD && (
                <path d={unrevealedD} fill={alpha(c.scene.skyDark, 0.92)} />
            )}
        </g>
    );
});
