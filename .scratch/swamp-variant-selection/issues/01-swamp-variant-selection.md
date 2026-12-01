# 01 — Swamp variant selection (bubbles for options, lilies for sentence)

Status: ready-for-agent
Type: task

## Goal
Build `SwampThemeTableVariantSelectionExercise` so the swamp theme has the
same variant selection mechanic as undersea, but with:
- Sentence prompt row + blank slot rendered as lilies (WordSprites).
- The 3 option variants rendered as word bubbles in different colors.

## Reference behavior (do not change)
- `components/exercises/themes/undersea/UnderseaThemeTableVariantSelectionExercise.tsx`
  - Sentence row: `WordSpriteSentenceRowLayer` (undersea realisation: jellyfish).
  - Options: `OptionWordSpriteLayer` with `seamlessResolve`, `resolveFlight`,
    distractors exiting along remembered paths.
- `components/exercises/themes/flower-garden/FlowerGardenThemeTableVariantSelectionExercise.tsx`
  - Same mechanic; sentence row is roses, options are rose WordSprites.
  - Note the custom `rowRect`/`orbRect` 50/50 split, `rowSizeScale`,
    `rowLineHeightRatio`, and `RowTapSurface` → row tap controller pattern.
- Generic mechanic: `components/exercises/variantSelection/hooks/useVariantSelectionGame.ts`
  - Consume: `displaySlots`, `conjugatedForm`, `roundPos`, `roundPhase`,
    `motionPaths`, `blankSlotIndex`, `blankExiting`, `handleRowEnterComplete`,
    `handleRowExitComplete`, `options`, `optionMotionPaths`,
    `correctOptionIndex`, `handleOptionTap`, `resolveFlight`, `handleResolveComplete`,
    `handleExitComplete`, `translation`, `instruction`.

## What already exists in swamp (reuse, do not rebuild)
- Sentence row: `components/exercises/themes/swamp/exercises/sentenceTransformation/components/SwampLilyWordSpriteSentenceRowLayer.tsx`
  - Props take `spriteRect`/`roamerRect`/`sizeScale`/`lineHeightRatio`/`dropParticles`
    plus `controllerRef: SwampSentenceRowTapController`.
  - Internals already handle: swim-in on remembered `motionPaths`, open/close,
    swim spin (`spinSv`), blank exit, pop, tint-flash translation taps.
  - Draw order is fixed: all leaves → all lilies → all labels. Keep that
    three-pass structure if touched.
  - Images come from `useSwampThemeAssetsContext()` in the parent and are
    passed as props. Never call the assets context inside `<Canvas>`
    children (Skia subtree breaks context — this already bit once).
- Bubbles: `components/exercises/themes/swamp/wordTransformation/components/SwampLetterBubble.tsx`
  - Supports whole-word `char`, `font`, `image`, `moveDurationMs`,
    `initialCenterX/Y`, `initialDiameter`, `skipEnter`, `labelFixed`,
    `status`, `onMoveComplete`, `onPopComplete`, `wobbleBoostT`.
  - Precedents for whole-word bubbles: `SwampTransformationRoundResolutionBubble.tsx`,
    `SwampTransformationInsertFlight.tsx`, `SwampTransformationVariantPicker.tsx`.
  - Bubble images: `Object.values(images.bubbles)` (variants 1–7, different colors).
    Assign one distinct bubble image per option index.
- Scene assembly precedent: `components/exercises/themes/swamp/SwampThemeTableSentenceTransformationExercise.tsx`
  - `SwampThemeSceneryLayer` with `evenDistribution` + `goldfishSwimRect={fullScreen}`
    and 5–7 decorative words (copy that block verbatim).
  - `useDropParticles`, `algaeLayerGeneration` remount, z-order
    (scenery 1 / sentence row 5 / option-or-resolution 10–16).
- Theme contract: `components/exercises/themeContract/Theme.ts`
  - `wordSprite.sentenceRow`, `roundResolution.resolveFlight` exist but swamp
    `themeBundle.ts` intentionally leaves them as `Stub`. Follow the sentence
    exercise precedent: import swamp components directly, do not rewire the bundle.

## Build steps
1. New option layer, e.g. `themes/swamp/exercises/variantSelection/components/SwampVariantOptionBubbleLayer.tsx`:
   - Props mirror `OptionWordSpriteLayer` / `FlowerGardenOptionWordSpriteLayer`:
     `options`, `optionMotionPaths`, `roundPhase`, `roundPos`,
     `correctOptionIndex`, `onOptionTap`, `roamerRect` (or `orbRect`),
     `resolveFlight` fields (`toCenterX/Y`, `toSpawnX/Y`), `onResolveComplete`,
     `onExitComplete`, `translation`.
   - Render 3 `SwampLetterBubble`s with distinct `images.bubbles[i]` colors.
     Font sizing precedent for whole words:
     `(diameter * 0.5) / max(1, word.length * 0.52)` (see
     `SwampTransformationRoundResolutionBubble.tsx` / `SwampTransformationVariantPicker.tsx`).
   - Animate swim-in on remembered paths (enter), correct pick flies to
     blank-slot footprint (`resolveFlight.toCenterX/Y`), distractors exit
     along remembered exit paths; hold translation tap like undersea if cheap,
     else skip.
   - Hit handling: Skia `<Canvas pointerEvents="none">` + overlay tap targets
     (`Pressable` or gesture detector), same as `SwampTransformationWordBubbles.tsx`.
     Get `images` via context in the component body (outside `<Canvas>`).
2. New exercise component, e.g. `themes/swamp/SwampThemeTableVariantSelectionExercise.tsx`:
   - Mirror `SwampThemeTableSentenceTransformationExercise.tsx` structure but
     replace the orb + resolution layers with the option bubble layer.
   - `rowRect`/`orbRect` 50/50 split, `rowSizeScale = isLandscape ? 1.2 : 1.5`,
     `rowLineHeightRatio = isLandscape ? 0.6 : 0.75` (copy constants).
   - `useVariantSelectionGame({ table: spanishPresentTable2Plural, orientation,
     screenWidth, screenHeight, roamerRect: orbRect, spriteRect: rowRect,
     rowSizeScale, rowLineHeightRatio })` with no sound callbacks.
   - Sentence layer: `SwampLilyWordSpriteSentenceRowLayer` with
     `blankExitDurationMs={ROUND_RESOLVE_FLY_DURATION_MS}` (import from
     `variantSelection/domain/roundResolutionTiming`), `poppingSlotIndex={null}`,
     `dropParticles`, `controllerRef`.
   - Row taps: reuse `RowTapSurface`-style forwarder or `onNeutralTap` pattern
     from the sentence exercise (option layer covers lower half; upper-half
     taps must still reach the row controller).
   - Scenery: copy the sentence-exercise `SwampThemeSceneryLayer` block verbatim
     (`evenDistribution`, full-screen `goldfishSwimRect`, 5–7 random words).
   - Shell: `ExerciseShell storeConfig={WORD_TRANSFORMATION_STORE_CONFIG}` +
     `ExerciseRuntimeProvider` + `ExerciseClockProvider` (copy file skeleton).
3. Public entry `components/exercises/SwampVariantSelectionExercise.tsx`
   (copy `SwampSentenceTransformationExercise.tsx` wrapper with `ThemeProvider`).
4. Export from `themes/swamp/index.ts`; add `swampVariantSelection` key, menu
   label `Variant Selection`, and component mapping in `App.tsx` (copy the
   `swampSentenceTransformation` lines).

## Acceptance criteria
- [ ] Swamp menu shows Variant Selection; exercise loads without the
      `useSwampThemeAssetsContext must be used within SwampThemeAssetsProvider` error.
- [ ] Sentence prompt + `?` blank placeholder render as lilies, swim in/out,
      open/close, spin, and tap-to-translate exactly like the swamp sentence exercise.
- [ ] Three variant bubbles in distinct colors swim in below; wrong tap flashes
      red and waits; correct tap flies the bubble to the blank slot; distractors
      exit; next round enters.
- [ ] Algae/stones spread evenly full-screen; 5–7 decorative fish roam full screen.
- [ ] `npx tsc --noEmit` clean; ESLint clean on new/touched files.

## Gotchas (learned this session)
- Do not call `useSwampThemeAssetsContext()` inside `<Canvas>` children.
- `CellLily` takes `openness?` + `spin?` shared values; sentence row drives both.
- Keep leaf/flower/label three-pass draw order (lilies always above leaves).
- `themeBundle.ts` stubs stay as-is; import swamp components directly.
- Swamp has no sound controller — omit all `play*` props.

## Comments
- Handoff only; no implementation attempted here.
