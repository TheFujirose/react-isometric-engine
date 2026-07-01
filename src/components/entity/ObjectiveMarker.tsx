/**
 * @file ObjectiveMarker.tsx
 * @description Animated video-game-style icon for the navigation objective cell.
 * Bounces and waves using SVG native animations — no JS animation loop needed.
 */
import React from 'react';
import type { Cell } from '../../types.js';
import { GLOBAL_CELL_SIZE } from '../../types.js';
import { DEFAULT_SCENE_COLORS, resolveSceneColors, alpha, type SceneColors } from '../../colors.js';

/**
 * Path data for the first state of the waving flag fabric.
 * This path represents the flag in one extreme of its wave motion.
 * It is used in conjunction with {@link FLAG_PATH_2} to create a smooth waving animation.
 */
const FLAG_PATH_1 = "M 0,-12 Q 3.5,-16 7,-12 Q 10.5,-8 14,-12 L 14,-2 Q 10.5,2 7,-2 Q 3.5,-6 0,-2 Z";

/**
 * Path data for the second state of the waving flag fabric.
 * This path represents the flag in the opposite extreme of its wave motion.
 * It is used in conjunction with {@link FLAG_PATH_1} to create a smooth waving animation.
 */
const FLAG_PATH_2 = "M 0,-12 Q 3.5,-8 7,-12 Q 10.5,-16 14,-12 L 14,-2 Q 10.5,-6 7,-2 Q 3.5,2 0,-2 Z";

/**
 * Duration of the bouncing animation for the flag pole and fabric.
 * The flag smoothly translates up and down over this duration.
 * This duration is used in conjunction with {@link DUR_WAVE} to create a coordinated animation effect.
 */
const DUR_BOUNCE = '1s';

/**
 * Duration of the waving animation for the flag fabric.
 * The flag smoothly transitions between {@link FLAG_PATH_1} and {@link FLAG_PATH_2} over this duration.
 */
const DUR_WAVE   = '0.7s';

/**
 * Ease constant for SVG animations, defined as a cubic Bezier curve.
 * This ease is applied to both the bouncing and waving animations to create a natural motion.
 * The format is "x1 y1 x2 y2; x1 y1 x2 y2" for the two keyframes of the animation.
 */
const EASE       = '0.4 0 0.6 1; 0.4 0 0.6 1';

/**
 * props for the {@link ObjectiveMarker} component.
 * @see {@link ObjectiveMarker}
 * @interface
 */
export interface ObjectiveMarkerProps {
    /** World-space X origin of the cell in pixels. */
    cx: number;
    /** World-space Y origin of the cell in pixels. */
    cy: number;
    /** Projection function to convert 3D coordinates to 2D screen coordinates. */
    toScreen?: (x: number, y: number, z: number) => Cell;
    /** Color overrides. Defaults to {@link DEFAULT_SCENE_COLORS}. */
    colors?: Partial<SceneColors>;
}

/**
 * Renders an animated bouncing flag marker at the navigation objective cell.
 * The marker consists of a flag pole and a waving flag fabric.
 * The flag bounces up and down while the fabric waves back and forth.
 * The animation is implemented using SVG native animations for performance.
 * @see {@link ObjectiveMarkerProps} for prop definitions.
 * @param {ObjectiveMarkerProps} props - Props for the component.
 * @returns {JSX.Element} The rendered objective marker.
 */
export const ObjectiveMarker: React.FC<ObjectiveMarkerProps> = ({ cx, cy, toScreen = (x, y) => ({ x, y }), colors }) => {
    const c = resolveSceneColors(colors);
    const center = toScreen(cx + GLOBAL_CELL_SIZE / 2, cy + GLOBAL_CELL_SIZE / 2, 0);
    const gold = c.warning.main;
    const lite = c.warning.light;
    const poleColor = alpha(c.textPrimary, 0.7);

    // Bounce: screen-space translate from floor position up 10px and back
    const bVals = `${center.x} ${center.y}; ${center.x} ${center.y - 10}; ${center.x} ${center.y}`;

    return (
        <g>
            {/* Floor shadow — shrinks and fades as flag rises */}
            <ellipse cx={center.x} cy={center.y + 5} rx={7} ry={2.5} fill={alpha(c.common.black, 0.4)}>
                <animate attributeName="rx"      values="7;3.5;7"    dur={DUR_BOUNCE} repeatCount="indefinite" calcMode="spline" keySplines={EASE} />
                <animate attributeName="opacity" values="0.4;0.1;0.4" dur={DUR_BOUNCE} repeatCount="indefinite" calcMode="spline" keySplines={EASE} />
            </ellipse>

            {/* Bouncing group — translates from (cx,cy) to (cx, cy−10) and back */}
            <g>
                <animateTransform attributeName="transform" type="translate"
                    values={bVals} dur={DUR_BOUNCE}
                    repeatCount="indefinite" calcMode="spline" keySplines={EASE} />

                {/* Flag pole */}
                <rect x={-1} y={-12} width={2} height={16} rx={1} fill={poleColor} />

                {/* Waving flag fabric */}
                <path
                    fill={gold}
                    stroke={lite}
                    strokeWidth={1.2}
                    filter="url(#glow)"
                >
                    <animate
                        attributeName="d"
                        values={`${FLAG_PATH_1}; ${FLAG_PATH_2}; ${FLAG_PATH_1}`}
                        dur={DUR_WAVE}
                        repeatCount="indefinite"
                        calcMode="spline"
                        keySplines={EASE}
                    />
                </path>
            </g>
        </g>
    );
};
