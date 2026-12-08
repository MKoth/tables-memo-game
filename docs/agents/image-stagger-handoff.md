# Handoff: chalk-cat images appear one-by-one (iOS)

## Symptom
On iOS, opening the Lessons / Words tabs shows images (stickers, paper notes, pins)
popping in sequentially instead of all at once. A loader gate was added, but the
stagger persisted after the loader.

## Environment
- iOS only (reporter is on iPhone). Android-specific work (`fadeDuration`) is a no-op here.
- App entry: `App.tsx` → `DashboardShell` with lazily-mounted tabs (`visitedTabs`),
  each wrapped in `AssetGate` (`components/app/ui/AssetGate.tsx`).

## Root causes found (with proof)
1. **iOS decoded-image cache is keyed per view size.** `RCTImageCache.mm:30`:
   `@"%@|%g|%g|%lld", imageTag, size.width, size.height, scale, resizeMode`.
   `RCTImageView.mm:307` skips loads for zero-size views and requests decode at
   `self.bounds.size` (`:328`). Consequence: hidden 1px proxy preloads (tried earlier
   in `AssetWarmer`, since deleted) decode at 1×1 and warm nothing for real views.
   Any fix must track the REAL views' `onLoadEnd`, not proxies.
2. **Skia text is two-phase and font-gated.** `PaperText.tsx` / `ChalkText.tsx` render
   transparent native text for measurement, then draw the Skia canvas on
   `onTextLayout` — only after `ChalkFontContext` (`useFonts`) resolves. Text pops in
   per element, independently of images. The gate must also wait for fonts.
3. **Remount-on-reveal bug (fixed this pass).** The gate previously returned two
   different trees (`View>View+overlay` vs bare `Provider`), so reveal unmounted and
   remounted every image view — native reload, stagger again. The gate now keeps one
   stable tree and only toggles `opacity` + overlay (`AssetGate.tsx`, single return).
4. **Stagger entrance animations (already removed).** `PartSticker` had
   `index * 90`ms `FadeIn` delays; word panel had 150ms. Now delay-free.

## Current implementation
- `AssetGate.tsx`: `ChalkImage` / `ChalkImageBackground` report real-view `onLoadEnd`
  via context; gate reveals when all registered sources reported AND Skia fonts are
  ready; 300ms registration quiescence; 6s absolute fallback. Children stay mounted
  (opacity toggle only) — no remount on reveal.
- 20 chalk image views converted across `LessonsScreen`, `WordsScreen`,
  `OfflineScreen`, `ChalkUI.PaperNote`, `FabricPocket`. `ImageBackground` forwards
  `onLoadEnd` (verified in `node_modules/.../Image/ImageBackground.js` — spreads
  `{...props}` onto inner `Image`).
- Deleted unused `MagnetPins/` (~12MB); blackboard tile 2.6MB → 300KB.
  **Asset changes need `npm start -- --reset-cache` and an iOS rebuild to take effect.**

## To verify you run current code
First visit to Lessons/Words must show a yellow spinner + "Loading…" overlay.
If there is no loader, the bundle is stale — reset Metro cache and rebuild.

## Open risks / next steps if stagger persists
1. Log the reveal path: which fired — full coverage, or the 6s fallback? If fallback,
   some view never reports (candidate: a `source` passed as URI object instead of
   `require` number, or an image inside an unmounted conditional branch).
2. Residual Skia-text stagger after fonts: per-element layout→canvas is 1–3 frames;
   acceptable, but confirm by testing with images only.
3. Cold-start decode of ~50 views may legitimately take seconds on old devices;
   consider downscaling pocket PNGs (currently ~350–550KB each) with the
   `scripts/optimize-assets.sh` pattern (must update 9-slice coords in
   `FabricPocket.tsx` if resized).
