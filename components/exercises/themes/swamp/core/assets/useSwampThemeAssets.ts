import { useEffect, useRef, useState } from 'react';
import type { SkImage } from '@shopify/react-native-skia';
import { loadSkiaImage } from '../../../../core/assets/loadSkiaImage';
import type { SwampThemeImages } from './swampThemeAssets';
import {
  SWAMP_PRELOAD_TOTAL,
  SWAMP_PRIORITY_IMAGE_SOURCE,
  SWAMP_ALGAE_SOURCES,
  SWAMP_STONE_SOURCES,
  SWAMP_DROP_SOURCES,
  SWAMP_LILY_SOURCES,
  SWAMP_BUBBLE_SOURCES,
  SWAMP_IMAGE_ASSETS,
} from './swampThemeAssets';

export type SwampThemeAssetsLoading = {
  phase: 'loading';
  backgroundImage: SkImage | null;
  decorationImages: SwampThemeImages['stones'] | null;
  accentImages: SwampThemeImages['algae'] | null;
  dropImages: SwampThemeImages['drops'] | null;
  lilyImages: SwampThemeImages['lilies'] | null;
  goldfishBlankMask: SkImage | null;
  goldfishImage: SkImage | null;
  progress: number;
};

export type SwampThemeAssetsReady = {
  phase: 'ready';
  seafloorImage: SkImage;
  images: SwampThemeImages;
  progress: 100;
};

export type SwampThemeAssets = SwampThemeAssetsLoading | SwampThemeAssetsReady;

function loadTrackedImage(
  source: number,
  onLoaded: () => void,
): Promise<SkImage> {
  return loadSkiaImage(source).then(image => {
    onLoaded();
    return image;
  });
}

async function loadPriorityImages(
  onImageLoaded: () => void,
  onPartial: (partial: {
    seafloor?: SkImage;
    stones?: SwampThemeImages['stones'];
    algae?: SwampThemeImages['algae'];
    drops?: SwampThemeImages['drops'];
    lilies?: SwampThemeImages['lilies'];
    bubbles?: SwampThemeImages['bubbles'];
    goldfish?: SkImage;
    goldfishBlankMask?: SkImage;
    algaeBubble?: SkImage;
  }) => void,
): Promise<{
  seafloor: SkImage;
  stones: SwampThemeImages['stones'];
  algae: SwampThemeImages['algae'];
  drops: SwampThemeImages['drops'];
  lilies: SwampThemeImages['lilies'];
  bubbles: SwampThemeImages['bubbles'];
  goldfish: SkImage;
  goldfishBlankMask: SkImage;
  algaeBubble: SkImage;
}> {
  const track = (source: number) => loadTrackedImage(source, onImageLoaded);

  const seafloorPromise = track(SWAMP_PRIORITY_IMAGE_SOURCE).then(seafloor => {
    onPartial({ seafloor });
    return seafloor;
  });

  const stonesPromise = Promise.all(
    SWAMP_STONE_SOURCES.map(([variant, source]) =>
      track(source).then(image => ({ variant, image })),
    ),
  ).then(stoneResults => {
    const stones = Object.fromEntries(
      stoneResults.map(({ variant, image }) => [variant, image]),
    ) as SwampThemeImages['stones'];
    onPartial({ stones });
    return stones;
  });

  const algaePromise = Promise.all(
    SWAMP_ALGAE_SOURCES.map(([variant, source]) =>
      track(source).then(image => ({ variant, image })),
    ),
  ).then(algaeResults => {
    const algae = Object.fromEntries(
      algaeResults.map(({ variant, image }) => [variant, image]),
    ) as SwampThemeImages['algae'];
    onPartial({ algae });
    return algae;
  });

  const dropsPromise = Promise.all(
    SWAMP_DROP_SOURCES.map(([variant, source]) =>
      track(source).then(image => ({ variant, image })),
    ),
  ).then(dropsResults => {
    const drops = Object.fromEntries(
      dropsResults.map(({ variant, image }) => [variant, image]),
    ) as SwampThemeImages['drops'];
    onPartial({ drops });
    return drops;
  });

  const liliesPromise = Promise.all(
    SWAMP_LILY_SOURCES.map(([key, source]) =>
      track(source).then(image => ({ key, image })),
    ),
  ).then(results => {
    const lilies = Object.fromEntries(
      results.map(({ key, image }) => [key, image]),
    ) as SwampThemeImages['lilies'];
    onPartial({ lilies });
    return lilies;
  });

  const goldfishPromise = track(SWAMP_IMAGE_ASSETS.goldfish).then(goldfish => {
    onPartial({ goldfish });
    return goldfish;
  });
  const goldfishBlankMaskPromise = track(SWAMP_IMAGE_ASSETS.goldfishBlankMask).then(goldfishBlankMask => {
    onPartial({ goldfishBlankMask });
    return goldfishBlankMask;
  });
  const algaeBubblePromise = track(SWAMP_IMAGE_ASSETS.algaeBubble).then(algaeBubble => {
    onPartial({ algaeBubble });
    return algaeBubble;
  });
  const bubblesPromise = Promise.all(
    SWAMP_BUBBLE_SOURCES.map(([variant, source]) =>
      track(source).then(image => ({ variant, image })),
    ),
  ).then(results => {
    const bubbles = Object.fromEntries(
      results.map(({ variant, image }) => [variant, image]),
    ) as SwampThemeImages['bubbles'];
    onPartial({ bubbles });
    return bubbles;
  });

  const [seafloor, stones, algae, drops, lilies, bubbles, goldfish, goldfishBlankMask, algaeBubble] = await Promise.all([
    seafloorPromise,
    stonesPromise,
    algaePromise,
    dropsPromise,
    liliesPromise,
    bubblesPromise,
    goldfishPromise,
    goldfishBlankMaskPromise,
    algaeBubblePromise,
  ]);

  return { seafloor, stones, algae, drops, lilies, bubbles, goldfish, goldfishBlankMask, algaeBubble };
}

export function useSwampThemeAssets(): SwampThemeAssets {
  const [backgroundImage, setBackgroundImage] = useState<SkImage | null>(null);
  const [decorationImages, setDecorationImages] = useState<
    SwampThemeImages['stones'] | null
  >(null);
  const [accentImages, setAccentImages] = useState<
    SwampThemeImages['algae'] | null
  >(null);
  const [dropImages, setDropImages] = useState<
    SwampThemeImages['drops'] | null
  >(null);
  const [lilyImages, setLilyImages] = useState<
    SwampThemeImages['lilies'] | null
  >(null);
  const [goldfishImage, setGoldfishImage] = useState<SkImage | null>(null);
  const [goldfishBlankMask, setGoldfishBlankMask] = useState<SkImage | null>(null);
  const [progress, setProgress] = useState(0);
  const [readyAssets, setReadyAssets] = useState<Omit<
    SwampThemeAssetsReady,
    'phase' | 'progress'
  > | null>(null);
  const loadedCountRef = useRef(0);

  useEffect(() => {
    let cancelled = false;

    const tickProgress = () => {
      loadedCountRef.current += 1;
      const next = Math.min(
        100,
        Math.round((loadedCountRef.current / SWAMP_PRELOAD_TOTAL) * 100),
      );
      setProgress(next);
    };

    const preload = async () => {
      try {
        loadedCountRef.current = 0;
        setProgress(0);

        const priority = await loadPriorityImages(tickProgress, partial => {
          if (cancelled) {
            return;
          }
          if (partial.seafloor != null) {
            setBackgroundImage(partial.seafloor);
          }
          if (partial.stones != null) {
            setDecorationImages(partial.stones);
          }
          if (partial.algae != null) {
            setAccentImages(partial.algae);
          }
          if (partial.drops != null) {
            setDropImages(partial.drops);
          }
          if (partial.lilies != null) {
            setLilyImages(partial.lilies);
          }
          if (partial.goldfish != null) {
            setGoldfishImage(partial.goldfish);
          }
          if (partial.goldfishBlankMask != null) {
            setGoldfishBlankMask(partial.goldfishBlankMask);
          }
        });
        if (cancelled) {
          return;
        }

        setProgress(100);
        setReadyAssets({
          seafloorImage: priority.seafloor,
          images: {
            seafloor: priority.seafloor,
            stones: priority.stones,
            algae: priority.algae,
            drops: priority.drops,
            lilies: priority.lilies,
            bubbles: priority.bubbles,
            goldfish: priority.goldfish,
            goldfishBlankMask: priority.goldfishBlankMask,
            algaeBubble: priority.algaeBubble,
          },
        });
      } catch (error) {
        if (__DEV__) {
          console.warn(
            '[useSwampThemeAssets] Failed to preload assets:',
            error,
          );
        }
      }
    };

    preload();

    return () => {
      cancelled = true;
      loadedCountRef.current = 0;
      setBackgroundImage(null);
      setDecorationImages(null);
      setAccentImages(null);
      setDropImages(null);
      setLilyImages(null);
      setGoldfishImage(null);
      setGoldfishBlankMask(null);
      setProgress(0);
      setReadyAssets(null);
    };
  }, []);

  if (readyAssets != null) {
    return {
      phase: 'ready',
      progress: 100,
      ...readyAssets,
    };
  }

  return {
    phase: 'loading',
    backgroundImage,
    decorationImages,
    accentImages,
    dropImages,
    lilyImages,
    goldfishImage,
    goldfishBlankMask,
    progress,
  };
}
