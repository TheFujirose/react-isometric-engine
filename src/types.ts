/**
 * @file types.ts
 * @description Grid types, cell constants, and world-space configuration for the isometric scene renderer.
 */

// Configuration Constants

/** Number of cells in the global grid. */
export const GLOBAL_GRID_SIZE = 20;
/** Size of each global grid cell in pixels. */
export const GLOBAL_CELL_SIZE = 40;
/** Total world-pixel span of the local grid (3 global cells). */
export const LOCAL_GRID_WORLD_SIZE = 3 * GLOBAL_CELL_SIZE;
/** Size of each local cell in pixels — 1/5 of one global cell. */
export const LOCAL_CELL_SIZE = GLOBAL_CELL_SIZE / 5;
/** Number of local cells per axis (derived). */
export const LOCAL_GRID_SIZE = LOCAL_GRID_WORLD_SIZE / LOCAL_CELL_SIZE;
/** Height of the Z walls in world pixels — one global cell tall. */
export const LOCAL_WALL_HEIGHT = GLOBAL_CELL_SIZE;
/** Extrusion height for obstacle cells in world pixels — a subtle lift above the floor. */
export const LOCAL_OBSTACLE_HEIGHT = LOCAL_CELL_SIZE / 2;

/** Half-span of the global grid in world pixels — the pixel offset that maps a world-space
 *  coordinate to a global-grid-relative (fine-grid) index.
 *
 *  @deprecated Only correct for the default square {@link GLOBAL_GRID_SIZE} grid. Anything
 *  rendering a real, arbitrarily-sized map must derive its half-spans per axis from
 *  {@link GridDims} via {@link gridMetrics} instead — a SLAM occupancy grid is rarely
 *  square, and a single scalar silently mis-centres one axis against the other. */
export const GLOBAL_GRID_HALF_SPAN_PX = (GLOBAL_GRID_SIZE / 2) * GLOBAL_CELL_SIZE;

/**
 * Dimensions of the global grid, in cells.
 *
 * @remarks
 * The engine originally hardcoded a square {@link GLOBAL_GRID_SIZE}. Real occupancy
 * grids (SLAM Toolbox's `/map`) are arbitrary rectangles, so every consumer-facing
 * surface now takes explicit dimensions and falls back to the legacy 20x20 square when
 * none are supplied.
 */
export type GridDims = {
    /** Cells along X (columns / grid width). */
    cols: number;
    /** Cells along Y (rows / grid height). */
    rows: number;
};

/** The legacy square grid, used whenever a consumer supplies no dimensions. */
export const DEFAULT_GRID_DIMS: GridDims = { cols: GLOBAL_GRID_SIZE, rows: GLOBAL_GRID_SIZE };

/** Derived per-axis measurements for a grid of the given dimensions. */
export type GridMetrics = {
    cols: number;
    rows: number;
    /** Half the grid span along each axis, in cells — the vessel-coordinate limit. */
    limitX: number;
    limitY: number;
    /** Half the grid span along each axis, in world pixels — the centring offset. */
    halfSpanX: number;
    halfSpanY: number;
};

/**
 * Resolves grid dimensions into the per-axis spans the renderer needs.
 *
 * @remarks
 * The grid is centred on world (0, 0), so a cell at (col, row) sits at world
 * `(col * GLOBAL_CELL_SIZE - halfSpanX, row * GLOBAL_CELL_SIZE - halfSpanY)`. Deriving
 * both axes here is what keeps the overlay, water plane, wireframe and axis marker from
 * drifting apart on a non-square grid.
 *
 * Guards against a zero/absent grid by falling back to the default square, since a
 * half-span of 0 would collapse the whole scene onto the origin.
 */
export const gridMetrics = (dims?: Partial<GridDims>): GridMetrics => {
    const cols = dims?.cols && dims.cols > 0 ? Math.floor(dims.cols) : DEFAULT_GRID_DIMS.cols;
    const rows = dims?.rows && dims.rows > 0 ? Math.floor(dims.rows) : DEFAULT_GRID_DIMS.rows;
    return {
        cols,
        rows,
        limitX: cols / 2,
        limitY: rows / 2,
        halfSpanX: (cols / 2) * GLOBAL_CELL_SIZE,
        halfSpanY: (rows / 2) * GLOBAL_CELL_SIZE,
    };
};

/** Reads the dimensions of an actual grid payload. Returns undefined for an empty grid. */
export const dimsOfGrid = (grid?: Grid): GridDims | undefined => {
    const rows = grid?.length ?? 0;
    const cols = grid?.[0]?.length ?? 0;
    if (rows <= 0 || cols <= 0) return undefined;
    return { cols, rows };
};

/** Horizontal offset to center the SVG origin. */
export const CENTER_X = 500;
/** Vertical offset to center the SVG origin. */
export const CENTER_Y = 500;

/** Default movement velocity for the local frame in units per second. */
export const DEFAULT_VELOCITY = 0.5;

/**
 * Grid item type for occupancy and navigation grids.
 */
export const CellTypes = {
    empty: 0,
    occupied: 1,
    path: 2,
    current: 3,
    objective: 4,
    error: 5,
    history: 6,
};

/** Type representing the possible grid item values. @see {@link CellTypes} */
export type CellType = typeof CellTypes[keyof typeof CellTypes];

/** Point on the grid for navigation and occupancy grids. */
export type Cell = {
    type?: CellType;
    x: number;
    y: number;
    z?: number; // optional z index for 3D grids
};

/** Initial cell state for the grid. */
export const InitialCell: Cell = {
    type: CellTypes.empty,
    x: 0,
    y: 0,
    z: 0,
};

/** Grid structure for occupancy and navigation grids, as a two or three-dimensional array of cells. */
export type Grid = Cell[][];

/** A path for the vessel, defined as an array of cells. */
export type Path = Cell[];

/** Discovery state for a single global cell in fog-of-war rendering: 0 unknown, 1 visible, 2 visited. */
export type CellDiscoveryState = 0 | 1 | 2;
