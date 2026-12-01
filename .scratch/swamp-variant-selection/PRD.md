# PRD — Swamp Variant Selection Exercise

## Goal
Add the variant selection exercise to the swamp theme, matching the undersea
theme's behavior with swamp visuals.

## User intent (from request)
- Same mechanic as the undersea variant selection exercise.
- Difference in visuals:
  - Sentence prompt tokens + blank-slot placeholder render as lilies
    (WordSprites, same as the swamp sentence transformation exercise).
  - The three variant options render as word bubbles in different colors
    (not lilies, not jellyfish).

## Scope
- New `SwampThemeTableVariantSelectionExercise` + public
  `SwampSentenceTransformationExercise`-style entry
  (`SwampVariantSelectionExercise`), wired into `App.tsx` menu and
  `themes/swamp/index.ts`.
- Reuse generic mechanic: `useVariantSelectionGame`.
- No sounds (swamp has no sound controller — pass no `play*` callbacks,
  same as `SwampThemeTableSentenceTransformationExercise`).
- Scenery: same full-screen treatment as the swamp sentence exercise
  (`evenDistribution` + full-screen goldfish swim rect, 5–7 decorative fish).
