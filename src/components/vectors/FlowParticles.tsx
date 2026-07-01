/**
 * @file FlowParticles.tsx
 * @description Animated particles that visualize fluid flow direction and speed. Renders a grid
 * of animated particles that drift in the direction and speed of a given velocity vector,
 * projected onto a 2D SVG canvas using a provided projection function.
 */
import React from 'react';
import { type Cell } from '../../types.js';
import { DEFAULT_SCENE_COLORS, alpha, type SceneColors } from '../../colors.js';

export interface FlowParticlesProps {
    velocity: Cell;
    time: number;
    toScreen?: (x: number, y: number, z: number) => Cell;
    numParticles?: number;
    color?: string;
    bounds?: number;
    /** Color overrides. Defaults to {@link DEFAULT_SCENE_COLORS}. */
    colors?: Partial<SceneColors>;
}

/**
 * Renders a grid of animated particles that drift in the direction and speed of the given
 * velocity vector. Returns null if the speed is below a threshold.
 */
export const FlowParticles: React.FC<FlowParticlesProps> = ({
    velocity,
    time,
    toScreen = (x, y) => ({ x, y }),
    numParticles = 36,
    color,
    bounds = 320,
    colors,
}) => {
    const particleColor = color ?? alpha(colors?.map?.current ?? DEFAULT_SCENE_COLORS.map.current, 0.5);
    const speed = Math.sqrt(velocity.x ** 2 + velocity.y ** 2);
    if (speed < 0.1) return null;

    const dirX = velocity.x / speed;
    const dirY = velocity.y / speed;

    // Animation factor controls the speed of particle movement relative to the flow speed
    const animFactor = speed * 0.6;

    const cols = 6;
    const spacing = 100;

    const particles: React.ReactNode[] = [];

    // Generate particles in a grid pattern, offset by time to create a flowing effect
    for (let i = 0; i < numParticles; i++) {
        const baseX = ((i % cols) - (cols - 1) / 2) * spacing;
        const baseY = (Math.floor(i / cols) - (cols - 1) / 2) * spacing;

        const animOffset = ((time * animFactor + i * 0.4) % 4) - 2;

        const x = baseX + animOffset * 50 * dirX;
        const y = baseY + animOffset * 50 * dirY;

        if (Math.abs(x) > bounds || Math.abs(y) > bounds) continue;

        const fadeT = (animOffset + 2) / 4;
        const opacity = Math.sin(Math.PI * fadeT) * 0.9;

        const pos = toScreen(x, y, -3);
        particles.push(
            <circle key={i} cx={pos.x} cy={pos.y} r={3} fill={particleColor} opacity={opacity} />
        );
    }

    return <g>{particles}</g>;
};
