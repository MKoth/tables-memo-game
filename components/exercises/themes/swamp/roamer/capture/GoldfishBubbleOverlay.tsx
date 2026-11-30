import { useLayoutEffect, useRef } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Canvas, Group } from '@shopify/react-native-skia';
import type { SkImage } from '@shopify/react-native-skia';
import type { SharedValue } from 'react-native-reanimated';
import { useDerivedValue } from 'react-native-reanimated';
import { GestureDetector } from 'react-native-gesture-handler';
import { useExerciseClock } from '../../../../core';
import { useBubbleTapGesture } from '../gestures/useBubbleTapGesture';
import { BubbleInstance } from '../bubbles/BubbleInstance';
import type { BubbleAnimState, BurstIntentValue } from '../bubbles/bubbleAnimTypes';

const SHARED_BUBBLE_WOBBLE_PHASE = 0;

export function GoldfishBubbleOverlay({
  anim,
  phase,
  escapeActive,
  startBurst,
  bubbleImage,
  capturedFish,
  interactive,
  rotations,
  captureActive,
  captureKey,
  onCaptureDismissed,
}: {
  anim: SharedValue<BubbleAnimState>;
  phase: SharedValue<number>;
  escapeActive: SharedValue<boolean>;
  startBurst: (intent?: BurstIntentValue) => void;
  bubbleImage: SkImage;
  capturedFish: React.ReactNode;
  interactive: boolean;
  rotations: { back: number; front: number };
  captureActive: boolean;
  captureKey: number;
  onCaptureDismissed: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const clock = useExerciseClock();
  const wasCaptureActive = useRef(false);

  useLayoutEffect(() => {
    if (captureActive) {
      wasCaptureActive.current = true;
      // TEMP-DIAG
      console.log(`[ROAMER-DIAG] t=${Date.now()%100000} overlay commit active key=${captureKey}`);
    } else if (wasCaptureActive.current) {
      wasCaptureActive.current = false;
      // TEMP-DIAG
      console.log(`[ROAMER-DIAG] t=${Date.now()%100000} overlay commit inactive`);
      onCaptureDismissed();
    }
  }, [captureActive, captureKey, onCaptureDismissed]);
  const backTransform = useDerivedValue(() => {
    const { centerX, centerY } = anim.value;
    return [
      { translateX: centerX },
      { translateY: centerY },
      { rotate: rotations.back },
      { translateX: -centerX },
      { translateY: -centerY },
    ];
  });
  const frontTransform = useDerivedValue(() => {
    const { centerX, centerY } = anim.value;
    return [
      { translateX: centerX },
      { translateY: centerY },
      { rotate: rotations.front },
      { translateX: -centerX },
      { translateY: -centerY },
    ];
  });
  const backOpacity = useDerivedValue(() => anim.value.opacity * 0.76);
  const frontOpacity = useDerivedValue(() => anim.value.opacity * 0.96);
  const tapGesture = useBubbleTapGesture({ anim, phase, escapeActive, startBurst });

  if (width === 0 || height === 0) return null;

  return (
    <View pointerEvents="box-none" style={styles.container}>
      {/* No key: the canvas stays mounted across captures. Remounting here
        tore down the already-painted bubbles on every tap, so the bubble
        vanished for the rebuild and popped back already inflated. The clone
        child toggles null/element and paints on the regular commit. */}
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        <Group transform={backTransform} opacity={backOpacity}>
          <BubbleInstance
            image={bubbleImage}
            anim={anim}
            clock={clock}
            phase={SHARED_BUBBLE_WOBBLE_PHASE}
            bgCutoff={0.01}
            centerClear={0.3}
            rimClear={0.9}
          />
        </Group>
        {capturedFish}
        <Group transform={frontTransform} opacity={frontOpacity}>
          <BubbleInstance
            image={bubbleImage}
            anim={anim}
            clock={clock}
            phase={SHARED_BUBBLE_WOBBLE_PHASE}
            bgCutoff={0.01}
            centerClear={0.3}
            rimClear={0.9}
          />
        </Group>
      </Canvas>
      {interactive && (
        <GestureDetector gesture={tapGesture}>
          <View style={StyleSheet.absoluteFill} />
        </GestureDetector>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
});
