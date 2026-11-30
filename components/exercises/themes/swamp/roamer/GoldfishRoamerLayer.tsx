import React, { useMemo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import type { SkImage } from '@shopify/react-native-skia';
import { useExerciseLayout } from '../../../core';
import { RoamerFishLayer } from './roamerFish/RoamerFishLayer';
import { useBubbleAnimation } from './bubbles/useBubbleAnimation';
import { BUBBLE_DIAMETER_RATIO } from './RoamerSwimZone/types';
import { useRoamerCaptureSharedState } from './RoamerSwimZone/hooks/useRoamerCaptureSharedState';
import {
  useRoamerFishSimulation,
  type RoamerCaptureSharedState,
} from './simulation/useRoamerFishSimulation';
import type { RoamerImageKey } from './config/roamerFishSettings';

function repeatedImage(image: SkImage): Record<RoamerImageKey, SkImage> {
  return { goldfish: image };
}

export function GoldfishRoamerLayer({
  image,
  blankMask,
  fishCount,
}: {
  image: SkImage;
  blankMask: SkImage;
  fishCount: number;
}) {
  const { width, height } = useWindowDimensions();
  const { layoutKey } = useExerciseLayout();
  const swimRect = useMemo(
    () => ({ x: 0, y: height * 0.49, w: width, h: height * 0.51 }),
    [height, width],
  );
  const words = useMemo(
    () => Array.from({ length: fishCount }, (_, index) => `__goldfish_${index}`),
    [fishCount],
  );
  const shared = useRoamerCaptureSharedState(width);
  const bubbleConfig = useMemo(
    () => ({
      originX: 0,
      originY: 0,
      targetCenterX: width * 0.5,
      targetCenterY: height * 0.5,
      targetDiameter: Math.min(width, height) * BUBBLE_DIAMETER_RATIO,
    }),
    [height, width],
  );
  const { anim, phase, enterProgress } = useBubbleAnimation(
    bubbleConfig,
    () => {},
    false,
    () => {},
  );
  const captureState = useMemo<RoamerCaptureSharedState>(
    () => ({
      capturedFishIndex: shared.capturedFishIndexSv,
      captureOriginX: shared.captureOriginXSv,
      captureOriginY: shared.captureOriginYSv,
      bubbleAnim: anim,
      bubblePhase: phase,
      enterProgress,
      escapeActive: shared.escapeActiveSv,
      escapeStage: shared.escapeStageSv,
      escapeTargetX: shared.escapeTargetXSv,
      escapeTargetY: shared.escapeTargetYSv,
      offScreenTargetX: shared.offScreenTargetXSv,
      offScreenTargetY: shared.offScreenTargetYSv,
      escapeExitEdge: shared.escapeExitEdgeSv,
      escapeCompleteTriggered: shared.escapeCompleteTriggeredSv,
      escapeOverlayDismissTriggered: shared.escapeOverlayDismissTriggeredSv,
    }),
    [anim, enterProgress, phase, shared],
  );
  const sim = useRoamerFishSimulation({
    width,
    height,
    roamerRect: swimRect,
    layoutKey,
    words,
    captureState,
    releaseRequestSv: shared.releaseRequestSv,
    eliminatedFishSv: shared.eliminatedFishSv,
    onEscapeOverlayDismiss: () => {},
    onEscapeComplete: () => {},
  });

  if (width === 0 || height === 0) return null;

  return (
    <View pointerEvents="none" style={styles.layer}>
      <RoamerFishLayer
        sim={sim}
        images={repeatedImage(image)}
        masks={repeatedImage(blankMask)}
        interactive={false}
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
