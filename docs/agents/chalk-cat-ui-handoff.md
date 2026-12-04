# Chalk-cat UI implementation handoff

## User intent

Replace the placeholder app picker with the screen designs in `Spanish app – chalk-cat UI-png/`. Preserve the existing exercises and keep UI code modular rather than putting screens in `App.tsx`. The user expects iterative visual fixes and will bring more corrections.

## Current screen flow

- Lessons home shows learned, in-progress, and upcoming sections.
- “More details” opens section details; tapping a lesson opens lesson controls; tapping an exercise opens exercise controls.
- Lessons **Continue** opens the restored theme/exercise picker. All seven exercises remain selectable for Undersea, Flower Garden, and Swamp.
- The picker has a separate “Choose a session-end screen” route to preview the three session-end variants.
- Words has learned / in-progress / ahead groups, a filtered list, word detail, and word frequency screens.
- Exiting an exercise currently randomly shows a session-end variant; its action returns to Lessons.

## Code structure

- `App.tsx`: state-based screen routing and providers; keep it as routing/composition only.
- `components/app/model.ts`: sample lesson and exercise view data.
- `components/app/screens/`: Lessons, section details, lesson/exercise menus, frequency controls, Words, exercise picker, and session-end screens.
- `components/app/exercises/registry.ts`: maps all existing exercise components and keys.
- `components/app/ui/`: shared chalk UI, theme, asset manifest, blackboard background, and fabric pocket.
- Chalk-cat art assets are copied under `assets/images/chalk_cat_ui/`. App code must not import files from the reference folder. The reference folder is retained for now.

## Latest pocket and Lessons-home work

- `components/app/ui/pockets/FabricPocket.tsx` composes both pocket panels from clipped left / repeated-center / right regions of the original images. No source artwork is split or modified.
- Crop boundaries live in `POCKET_CONFIG`; green/yellow back and front panels have independent crop configurations and repetition counts. Front panel overlays the back, with the content layer between them.
- The user approved the split-and-repeat approach, then asked to reduce the home screen height. The two outer home sections use a smaller `tileScale`; the middle in-progress section is now a row of lesson stickers with no pocket.
- Lessons home is now a fixed `View`, not a `ScrollView`, and uses compact spacing. **This latest no-scroll layout has not yet been visually checked on a device.** Validate short and tall phone sizes and make any further sizing changes without adding scrolling to this screen.
- A local crop montage was generated at `/private/var/folders/4q/0vb8b6311hj5ql17gh9fhsvr0000gn/T/opencode/pocket-slice-preview.jpg`; it is not a repo asset.

## Validation and known gaps

- `npx tsc --noEmit` passes after the latest changes.
- `npx eslint App.tsx components/app` has no errors; `FabricPocket.tsx` has five inline-style warnings.
- `npm test -- --runInBand __tests__/App.test.tsx` is blocked by Jest parsing `react-native-gesture-handler` ESM (`import './globals'`). This issue predates the UI changes; avoid “fixing” unrelated tests unless requested.
- Lesson/word progress and scheduling are currently UI-level sample state, not persisted domain data. Some labels/counts are illustrative.
- No device/simulator screenshot validation has been run for the newly compact home layout or pocket rendering.

## Working-tree notes

Current work is uncommitted. At handoff, `git status --short` showed modified `App.tsx` and `.gitignore`, plus untracked `assets/images/chalk_cat_ui/` and `components/app/`.

The `.gitignore` change ignores `/Spanish app – chalk-cat UI-png`; preserve it. The seven swamp bubble images were restored after the user requested it; do not delete or alter them.

## Next recommended step

Run the app on a simulator/device, inspect Lessons home at the target portrait size, and tune section spacing and pocket scale based on the actual screenshot. Keep the three-section home fully visible without scrolling. Then ask the user which of their remaining UI fixes they want addressed first.
