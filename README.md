# react-isometric-engine

[![Build](https://github.com/TheFujirose/react-isometric-engine/actions/workflows/build.yml/badge.svg)](https://github.com/TheFujirose/react-isometric-engine/actions/workflows/build.yml)
[![Docs](https://github.com/TheFujirose/react-isometric-engine/actions/workflows/docs.yml/badge.svg)](https://thefujirose.github.io/react-isometric-engine/)
![License](https://img.shields.io/badge/license-MIT-blue.svg)
![npm version](https://img.shields.io/npm/v/react-isometric-engine.svg)
![React](https://img.shields.io/badge/react-18%20%7C%2019-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

Isometric SVG rendering engine for React: scene renderer, grid overlays, force vectors, and flow particles.

## Installation

```bash
npm install react-isometric-engine
```

## Features

- **Scene rendering** — `SceneRenderer` and `SceneEnvironment` compose an isometric scene from your scene data.
- **Grids** — `IsometricGrid`, `LocalGrid`, and `GlobalGridOverlay` for local and world-space grid overlays.
- **Vectors & motion** — `Arrow3D`, `CourseTrailArrows`, and `FlowParticles` visualize forces and flow.
- **Scene objects** — `FloatingObject`, `WaterBlock`, `GridCellIcon`, and `ObjectiveMarker` for placing and marking objects in the scene.
- **Axes** — `IsometricAxes` for orientation reference.
- **Hooks** — `useEngineCoordinates` and `useEnginePhysics` for coordinate transforms and physics integration.

## Quick usage

`SceneRenderer` is the main entry point: it's driven entirely by props (`sceneState`, `mappingData`, `forcesData`), so it stays portable across any state layer. `useEnginePhysics` drives a vessel's position from a velocity and heading, which feeds straight into `mappingData`:

```tsx
import { SceneRenderer, useEnginePhysics, type SceneState } from 'react-isometric-engine';

function MappingScene() {
  const { globalX, globalY, setGlobalX, setGlobalY } = useEnginePhysics(/* velocity */ 0.5, /* heading */ 90);

  const sceneState: SceneState = {
    activeSceneId: 'mapping',
    showGlobalGrid: true,
    showGlobalAxes: true,
    showLocalAxes: true,
    showLocalGrid: true,
    currentHeading: 0,
    currentSpeed: 0,
    effectiveSpeed: 0.5,
    effectiveHeading: 90,
    fineGrid: [],
    courseTrail: [],
    showCourseTrail: true,
    occupancyGrid: [],
    navigationGrid: [],
    discoveredCells: [],
    obstacleOverrides: {},
    showFogOfWar: false,
  };

  return (
    <SceneRenderer
      width={750}
      height={550}
      sceneState={sceneState}
      mappingData={{ globalX, globalY, setGlobalX, setGlobalY }}
    />
  );
}
```

Set `sceneState.activeSceneId` to `'forces'` (with a `forcesData.time` driving the animation) to render the force-visualization scene instead.

## Development

```bash
pnpm install
pnpm dev
pnpm build
pnpm docs
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full contributor workflow.

## License

MIT © [Carson Fujita](mailto:carsonfujita@gmail.com) — see [LICENSE](LICENSE).
