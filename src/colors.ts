/**
 * @file colors.ts
 * @description Default color scheme for the scene renderer, plus a small color-mixing helper
 * so the package has no dependency on a UI library's theming utilities. Consumers can override
 * any subset of these colors via the `colors` prop threaded through `SceneRenderer`.
 */

export interface SceneColors {
    map: {
        grid: string;
        weight: string;
        buoyancy: string;
        current: string;
        drag: string;
        xAxis: string;
        yAxis: string;
        localXY: string;
        localXZ: string;
        localOrigin: string;
        globalOrigin: string;
        heading: string;
        courseTrail: string;
    };
    water: {
        surface: string;
        mid: string;
        deep: string;
        deeper: string;
        abyss: string;
        highlight: string;
    };
    scene: {
        skyLight: string;
        skyDark: string;
        skyMid: string;
    };
    error: { main: string; light: string };
    warning: { main: string; light: string; dark: string };
    success: { main: string; light: string };
    info: { main: string; light: string };
    common: { black: string; white: string };
    textPrimary: string;
}

/** Default color scheme — matches MUI's default light palette plus HumberASV-Website's `theme.ts` overrides. */
export const DEFAULT_SCENE_COLORS: SceneColors = {
    map: {
        grid: '#cbd5e1',
        weight: '#ef4444',
        buoyancy: '#22c55e',
        current: '#3b82f6',
        drag: '#f59e0b',
        xAxis: '#eab308',
        yAxis: '#10b981',
        localXY: '#3b82f6',
        localXZ: '#f59e0b',
        localOrigin: '#10b981',
        globalOrigin: '#cbd5e1',
        heading: '#ef4444',
        courseTrail: '#b45309',
    },
    water: {
        surface: '#0ea5e9',
        mid: '#0284c7',
        deep: '#0369a1',
        deeper: '#075985',
        abyss: '#0c4a6e',
        highlight: '#38bdf8',
    },
    scene: {
        skyLight: '#1e3a5f',
        skyDark: '#0f172a',
        skyMid: '#1e293b',
    },
    error: { main: '#d32f2f', light: '#ef5350' },
    warning: { main: '#ed6c02', light: '#ff9800', dark: '#e65100' },
    success: { main: '#2e7d32', light: '#4caf50' },
    info: { main: '#0288d1', light: '#03a9f4' },
    common: { black: '#000000', white: '#ffffff' },
    textPrimary: '#002e2e',
};

/** Merges a partial color override onto the defaults, one namespace deep. */
export const resolveSceneColors = (overrides?: Partial<SceneColors>): SceneColors => ({
    ...DEFAULT_SCENE_COLORS,
    ...overrides,
    map: { ...DEFAULT_SCENE_COLORS.map, ...overrides?.map },
    water: { ...DEFAULT_SCENE_COLORS.water, ...overrides?.water },
    scene: { ...DEFAULT_SCENE_COLORS.scene, ...overrides?.scene },
    error: { ...DEFAULT_SCENE_COLORS.error, ...overrides?.error },
    warning: { ...DEFAULT_SCENE_COLORS.warning, ...overrides?.warning },
    success: { ...DEFAULT_SCENE_COLORS.success, ...overrides?.success },
    info: { ...DEFAULT_SCENE_COLORS.info, ...overrides?.info },
    common: { ...DEFAULT_SCENE_COLORS.common, ...overrides?.common },
});

/** Returns the given CSS color (hex or rgb/rgba) at the given opacity, without a UI library dependency. */
export const alpha = (color: string, opacity: number): string => {
    const clamped = Math.min(1, Math.max(0, opacity));

    if (color.startsWith('#')) {
        let hex = color.slice(1);
        if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
        const num = parseInt(hex, 16);
        const r = (num >> 16) & 255;
        const g = (num >> 8) & 255;
        const b = num & 255;
        return `rgba(${r}, ${g}, ${b}, ${clamped})`;
    }

    const rgbMatch = color.match(/rgba?\(([^)]+)\)/);
    if (rgbMatch?.[1]) {
        const [r, g, b] = rgbMatch[1].split(',').map((s) => s.trim());
        return `rgba(${r}, ${g}, ${b}, ${clamped})`;
    }

    return color;
};
