import React, { useLayoutEffect, useMemo, type RefObject } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import type { SkImage } from '@shopify/react-native-skia';
import { useExerciseLayout } from '../../../core';
import { RoamerFishLayer } from './roamerFish/RoamerFishLayer';
import type { RoamerImageKey } from './config/roamerFishSettings';
import { useRoamerCaptureFlow } from './RoamerSwimZone/hooks/useRoamerCaptureFlow';

function repeatedImage(image: SkImage): Record<RoamerImageKey, SkImage> {
  return { goldfish: image };
}

export type GoldfishRoamerController = {
  getFishIndexForWord: (word: string) => number;
  armCaptureByWord: (word: string) => boolean;
  dispatchEscapeTo: (targetX: number, targetY: number, hitIdx?: number) => void;
};

export function GoldfishRoamerLayer({
  image,
  blankMask,
  bubbleImage,
  words,
  interactive = true,
  bubbleCaptureEnabled = true,
  bubbleTarget,
  controllerRef,
  swimRectOverride,
}: {
  image: SkImage;
  blankMask: SkImage;
  bubbleImage: SkImage;
  words: string[];
  interactive?: boolean;
  bubbleCaptureEnabled?: boolean;
  bubbleTarget?: {
    centerX: number;
    centerY: number;
    diameter?: number;
  };
  controllerRef?: RefObject<GoldfishRoamerController | null>;
  swimRectOverride?: import('../../../core/layout/computeExerciseLayout').ZoneRect;
}) {
  const { width, height } = useWindowDimensions();
  const { layoutKey, orientation, roamerRect } = useExerciseLayout();
  const images = useMemo(() => repeatedImage(image), [image]);
  const masks = useMemo(() => repeatedImage(blankMask), [blankMask]);
  const capture = useRoamerCaptureFlow({
    words,
    width,
    height,
    roamerRect: swimRectOverride ?? roamerRect,
    orientation,
    layoutKey,
    images,
    masks,
    bubbleImage,
    bubbleCaptureEnabled,
    bubbleTarget,
  });

  const controller = useMemo<GoldfishRoamerController>(
    () => ({
      getFishIndexForWord: capture.getFishIndexForWord,
      armCaptureByWord: capture.armCaptureByWord,
      dispatchEscapeTo: capture.dispatchEscapeTo,
    }),
    [capture.getFishIndexForWord, capture.armCaptureByWord, capture.dispatchEscapeTo],
  );

  useLayoutEffect(() => {
    if (controllerRef != null) {
      controllerRef.current = controller;
    }
  }, [controller, controllerRef]);

  if (width === 0 || height === 0) return null;

  return (
    <View pointerEvents="box-none" style={styles.layer}>
      <RoamerFishLayer
        sim={capture.sim}
        images={images}
        masks={masks}
        capturedFishIndex={capture.poolHiddenFishIndex}
        escapeActive={capture.escapeActiveSv}
        capturedFishIndexSv={capture.capturedFishIndexSv}
        sourceHiddenFishIndexSv={capture.sourceHiddenFishIndexSv}
        swapProgressSv={capture.swapProgressSv}
        releaseProgressSv={capture.releaseProgressSv}
        eliminatedFishSv={capture.eliminatedFishSv}
        eliminatedFishIndices={capture.eliminatedFishIndices}
        interactive={interactive && capture.selection == null}
        onFishSelect={capture.handleFishSelect}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    overflow: 'visible',
  },
});
