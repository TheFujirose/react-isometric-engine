# Contributing

Thanks for considering a contribution to `react-isometric-engine`!

## Setup

This package depends on a sibling package, [`isometric-physics`](https://github.com/TheFujirose/isometric-physics), linked locally via `file:../isometric-physics` (see `pnpm-workspace.yaml`). Before installing, clone it next to this repo:

```bash
git clone https://github.com/TheFujirose/react-isometric-engine.git
git clone https://github.com/TheFujirose/isometric-physics.git
cd react-isometric-engine
pnpm install
```

Without `isometric-physics` present as a sibling directory, `pnpm install` and `npm run build` will fail to resolve it.

## Development

```bash
npm run dev     # tsup in watch mode — rebuilds dist/ on save
npm run build   # production build, including the type-checking dts pass
```

There's no separate lint or test script yet — `npm run build` (via `tsup`'s declaration-file generation) is the type-checking gate a change needs to pass before opening a PR.

## Code style

The codebase follows a few conventions worth matching:

- **Functional components only**, with props destructured (and defaulted) directly in the function signature.
- **Business logic lives in `src/hooks/`**, not inline in components — see `src/hooks/useDampedVector.ts` for an example of moving animation/interpolation logic out of a component and into a hook.
- **Split components by concern** when one gets large — see how `LocalGrid.tsx` composes `FloorGrid`, `TerrainBlocks`, and `AxisCross` rather than doing everything itself.
- **No side effects during render.** State updates driven by time/animation belong in a `useEffect`, not a ref mutated mid-render.
- **`React.memo`** on components that do non-trivial render work and can be skipped when their props haven't changed (e.g. `LocalGrid`, `GlobalGridOverlay`).

## Submitting a change

1. Create a feature branch off `main`.
2. Make your change, following the style above.
3. Confirm `npm run build` passes.
4. Open a pull request using the provided template — link any related issue and note whether the change affects the public API (anything exported from `src/index.ts`).

## Reporting bugs / requesting features

Please use the issue templates when opening a new issue — they help make sure we get the details needed to act on it.
