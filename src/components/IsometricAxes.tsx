/**
 * @file IsometricAxes.tsx
 * @description A reusable 3D coordinate axes indicator: three labelled coordinate-axis arrows
 * (X, Y, Z) in isometric projection at a specified origin, optionally rotated in the XY plane.
 */
import React from 'react';
import { Arrow3D } from './Arrow3D.js';
import { type Cell } from '../types.js';
import { DEFAULT_SCENE_COLORS, type SceneColors } from '../colors.js';

interface IsometricAxesProps {
    origin?: Cell;
    length?: number;
    lengthZ?: number;
    toScreen?: (x: number, y: number, z: number) => Cell;
    showOrigin?: boolean;
    rotation?: number; // Rotation in degrees for the XY plane
    colors?: Partial<SceneColors>;
}

/**
 * Renders three labelled coordinate-axis arrows (X, Y, Z) in isometric projection at the given origin.
 */
export const IsometricAxes: React.FC<IsometricAxesProps> = ({
    origin = { x: 0, y: 0, z: 0 },
    length = 100,
    lengthZ = length,
    toScreen = (x, y) => ({ x: x / 2, y: y / 2 }),
    showOrigin = true,
    rotation = 0,
    colors,
}) => {
    const c = { ...DEFAULT_SCENE_COLORS, ...colors };
    const originScreen = toScreen(origin.x, origin.y, (origin.z || 0));
    const h = (rotation * Math.PI) / 180;
    const ux =  Math.cos(h);
    const uy =  Math.sin(h);
    const xAxisDir = { x: -length * ux, y:  -length * uy, z: 0 };

    // The Y axis is rotated 90 degrees counter-clockwise from the X axis in the XY plane
    const yAxisDir = { x: length * uy, y:  -length * ux, z: 0 };
    const zAxisDir = { x: 0, y: 0, z: lengthZ };

    // Calculate label offsets to position the labels slightly away from the arrow tips
    const LABEL_DIST = 20;
    const xLabel = { x: -ux * LABEL_DIST, y: uy * LABEL_DIST, z: 0 };
    const yLabel = { x: uy * LABEL_DIST, y:  -ux * LABEL_DIST, z: 0 };

    return (
        <g>
            <Arrow3D start={origin} direction={xAxisDir} color="error" label="X" labelOffset={xLabel} toScreen={toScreen} colors={colors} />
            <Arrow3D start={origin} direction={yAxisDir} color="success" label="Y" labelOffset={yLabel} toScreen={toScreen} colors={colors} />
            <Arrow3D start={origin} direction={zAxisDir} color="info" label="Z" labelOffset={{ x: 0, y: 0, z: 12 }} toScreen={toScreen} colors={colors} />

            {showOrigin && (
                <circle cx={originScreen.x} cy={originScreen.y} r="5" fill={c.common.white} stroke={c.common.black} strokeWidth="2" />
            )}
        </g>
    );
};
