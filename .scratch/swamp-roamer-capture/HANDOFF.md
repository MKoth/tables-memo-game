# Handoff: swamp goldfish capture transition + saturation investigation

Date: 2026-11-30. Session context full; continuing agent starts here.

## Goal
Seamless goldfish capture handoff in the swamp theme (`SwampThemeTableExercise`):
tap fish -> bubble inflates around the gliding fish -> fish swims inside ->
tap bubble -> fish released. No disappear gap, no double, no freeze.
Release path was liked before and must not regress.

## What works NOW (user-confirmed this session)
- Capture no longer loses the fish at tap; bubble + fish appear from the start.
- Release no longer flickers (scale-back during burst, see below).
- Sim trajectory proven smooth by `[ROAMER-DIAG]` traces (tap point -> bubble
  center, bubble grows 67->269 tracking the fish, Idle transition prompt,
  release worklet + dismiss intact).

## Remaining problems (user-reported, on iPhone 11, dev build + debugger attached)
1. **Saturation**: user reports drops from 60 to 1-5 fps during capture;
   traces show `dt≈0.04-0.05` CONSTANTLY (sim runs ~20fps even at idle) and
   tap-worklet -> `handleFishSelect` latency of 300-650ms (measured in traces).
   Both threads saturated. User refuses release builds ("fix it here").
2. **Residual capture artifact**: brief freeze/overlap ghost around the swap;
   previously: clone frozen while pool moved, then catch-up.

## Architecture of the current fix (all under `components/exercises/themes/swamp/roamer/`)
- `RoamerSwimZone/hooks/useRoamerCaptureFlow.tsx` (new, untracked): owns
  `selection`, `poolHiddenFishIndex`, `swapProgressSv` (0->1, 350ms), 
  `releaseProgressSv` (0->1 during release burst), `swapTimeoutRef` (400ms).
  `handleFishSelect`: arm + `startCapture` immediately, pool stays visible.
  `handleCaptureSwap` (timeout): starts cross-dissolve, hides pool.
  `startBurst` wrapper: on Release+Idle starts `releaseProgressSv` shrink.
  Cleanup (`cancelSwapTimeout`) in burst-end + overlay-dismiss + unmount.
- `capture/RoamerCapturedFishCanvas.tsx` (new): clone reads `swapProgress` /
  `releaseProgress`. Opacity = min(1, swap*2.5) [fade-in only; stays 1 through
  release]. Scale/shadow = lerp(1, 1.22, swap*(1-release)). NO clip node
  (deleted after giant-rect and undefined-clip both correlated with invisible
  fish; sim constrains fish inside bubble radius so clip is redundant).
- `capture/GoldfishBubbleOverlay.tsx` (new): Canvas `key={capture?capture-N:'idle'}`
  (fresh mount per capture paints promptly; persistent canvas didn't draw new
  children for ~1s). Overlay always published via runtime bridge.
- `bubbles/useBubbleAnimation.ts`: `startOnEnable=false` + manual
  `startCapture(originX, originY)`. Effect guard reordered so manual start
  isn't cancelled.
- `simulation/useSimFrameLoop.ts`: captured+`None`-phase branch runs
  `advanceFishCosmetics` (never freeze tail/position).
- `bubbles/bubbleAnimPresets.ts`: added `BUBBLE_SWAP_DELAY_MS=400`,
  `BUBBLE_SWAP_FADE_MS=350`, `BUBBLE_BURST_DURATION_MS` reused for shrink.
  `BUBBLE_IDLE_OPACITY` 0.68 (was defaults.opacity).
- Release untouched otherwise: worklet immediate resume + hide-until-dismiss.

## Ruled out (do not re-investigate)
- Logic diff swamp-vs-undersea(koi): sim, shaders (pure renames), presets,
  bounds math, BubbleInstance — ALL IDENTICAL. Koi works; difference is
  environmental/structural, not math.
- Bridge/publish timing, provider overlay reuse, clip variants, tap hit-test.
- Images fine (goldfish 307x904 colormap, blank-mask 1x1 intentional).
- Pool canvas proven live (sim traces); pool `isHidden` only via React state.

## The saturation problem (next agent's main job)
Evidence: dt clamp 0.05 constant; tap latency 300-650ms; 1fps drops on capture.
Suspects (unproven): per-frame `dropFlat.value.slice()` alloc in
`scenery/useDropParticles.ts:161`; ~160 scatter shader instances (50 stones +
30 algae x shadow+main) redrawing at 30fps clock; first-draw shader compiles;
debugger CDP tax (dev+attached); Hermes GC.
Diagnostics available to user (asked, pending results):
1. Perf Monitor (Dev Menu): JS fps vs UI fps split, idle vs capture.
2. Hermes sampling profile via React DevTools Performance tab.
3. Xcode Time Profiler (native symbols, both threads).
4. Detach debugger + reload (still dev build) to isolate CDP tax.

## About `profiling-data.11-30-2026.20-31-43.json` (repo root, UNTRACKED, 832KB)
It is a **React DevTools Profiler export** (component commit durations), NOT a
thread/CPU profile. It CANNOT explain the 1fps collapse (no Skia/UI/GPU data).
What it does show:
- `CellLilyLeafShadow` root: 2 commits x ~130-162ms, ~780 fibers,
  updater = createRoot() => lily table-layer MOUNT costs ~300ms JS. One-time.
- A `Group` root: 3 commits, 123ms total, 171 snapshots.
- Main root: 6 commits, 59.5ms total. Some passive effects 20-37ms.
Conclusion: mount is heavy (lily shadows), but nothing here correlates a
per-tap 1fps stall. Still need Hermes + Time Profiler + Perf Monitor split.
DO NOT COMMIT this file; delete or move out of the repo once mined.

## TEMP-DIAG leftovers to strip before merge (all tagged `TEMP-DIAG`)
- One-shot `console.log` in: `useRoamerTapGesture.ts` (tap),
  `useRoamerCaptureFlow.tsx` (armed/swap/burst/release/dismiss/commit),
  `GoldfishBubbleOverlay.tsx` (commit active/inactive).
- Sim loop: `diagTick`/`diagLastPhase` SharedValues + per-phase-change log
  (already throttled to phase-change + 1/120 ticks).
- Probes already REMOVED this session: red/blue dots, corner image, half-size
  probe B, debug props, pool render log, per-frame Enter sim logs.
- After stripping: `tsc --noEmit`, targeted eslint, `git diff --check`.
  Full-repo lint has pre-existing errors; no simulator verification done here.

## Suggested order for next agent
1. Get Perf Monitor JS/UI split + Hermes profile + debugger-detached retest
   from user. If release-build numbers needed, user currently refuses; respect.
2. If UI thread bound: profile scene (floor voronoi, 160 scatter instances,
   drops) with Time Profiler; quantize/reduce per-frame Skia work.
3. If JS thread bound: Hermes profile will name it (suspect: GC, bridge spam,
   mount costs like CellLilyLeafShadow).
4. Re-verify capture + release on device, strip TEMP-DIAG, run checks.

## User notes
Frustrated by many no-effect rounds; prefers blunt technical facts, no fluff.
Constraint: make it work in dev ("sacrifice something but make it work here").
Release path regressions are the most sensitive; retest release every change.
