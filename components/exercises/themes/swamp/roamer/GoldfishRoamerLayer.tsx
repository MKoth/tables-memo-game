import React, { useMemo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import type { SkImage } from '@shopify/react-native-skia';
import { useExerciseLayout } from '../../../core';
import { RoamerFishLayer } from './roamerFish/RoamerFishLayer';
import type { RoamerImageKey } from './config/roamerFishSettings';
import { useRoamerCaptureFlow } from './RoamerSwimZone/hooks/useRoamerCaptureFlow';

function repeatedImage(image: SkImage): Record<RoamerImageKey, SkImage> {
  return { goldfish: image };
}

export function GoldfishRoamerLayer({
  image,
  blankMask,
  bubbleImage,
  words,
  interactive = true,
}: {
  image: SkImage;
  blankMask: SkImage;
  bubbleImage: SkImage;
  words: string[];
  interactive?: boolean;
}) {
  const { width, height } = useWindowDimensions();
  const { layoutKey, orientation } = useExerciseLayout();
  const swimRect = useMemo(
    () => ({ x: 0, y: height * 0.49, w: width, h: height * 0.51 }),
    [height, width],
  );
  const images = useMemo(() => repeatedImage(image), [image]);
  const masks = useMemo(() => repeatedImage(blankMask), [blankMask]);
  const capture = useRoamerCaptureFlow({
    words,
    width,
    height,
    roamerRect: swimRect,
    orientation,
    layoutKey,
    images,
    masks,
    bubbleImage,
  });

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
