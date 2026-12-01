import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Canvas, Glyphs, Group, matchFont, vec } from '@shopify/react-native-skia';
import type { SkImage } from '@shopify/react-native-skia';
import type { SharedValue } from 'react-native-reanimated';
import { useDerivedValue } from 'react-native-reanimated';
import { GestureDetector } from 'react-native-gesture-handler';
import { useExerciseClock, useExerciseLayout } from '../../../../core';
import { useBubbleTapGesture } from '../gestures/useBubbleTapGesture';
import { BubbleInstance } from '../bubbles/BubbleInstance';
import type { BubbleAnimState, BurstIntentValue } from '../bubbles/bubbleAnimTypes';

const SHARED_BUBBLE_WOBBLE_PHASE = 0;
const LABEL_STROKE_WIDTH = 2;
const LABEL_FILL_COLOR = '#ffffff';
const LABEL_STROKE_COLOR = '#0a2840';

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
  word,
  targetDiameter,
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
  word: string;
  targetDiameter: number;
  onCaptureDismissed: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const { labelRotationRad } = useExerciseLayout();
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
  const labelOpacity = useDerivedValue(() => anim.value.labelOpacity);
  const tapGesture = useBubbleTapGesture({ anim, phase, escapeActive, startBurst });

  const fontFamily = Platform.select({ ios: 'Helvetica', default: 'sans-serif' });
  const font = useMemo(
    () =>
      matchFont({
        fontFamily,
        fontSize: Math.max(18, targetDiameter * 0.09),
        fontWeight: '600',
      }),
    [fontFamily, targetDiameter],
  );

  const staticGlyphs = useMemo(() => {
    if (word.length === 0) return [];
    const textWidth = font.getTextWidth(word);
    const metrics = font.getMetrics();
    const labelOffsetX = targetDiameter * 0.5 - textWidth * 0.5;
    const labelOffsetY =
      targetDiameter * 0.5 - (metrics.ascent + metrics.descent) * 0.5;
    const ids = font.getGlyphIDs(word);
    const widths = font.getGlyphWidths(ids);
    let x = labelOffsetX;
    return ids.map((id, i) => {
      const pos = vec(x, labelOffsetY);
      x += widths[i] ?? 0;
      return { id, pos };
    });
  }, [font, word, targetDiameter]);

  const labelTransform = useDerivedValue(() => {
    const { centerX, centerY, diameter } = anim.value;
    return [
      { translateX: centerX },
      { translateY: centerY },
      { rotate: labelRotationRad },
      { translateX: -diameter * 0.5 },
      { translateY: -diameter * 0.5 },
    ];
  });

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
        <Group transform={labelTransform} opacity={labelOpacity}>
          <Group
            style="stroke"
            strokeWidth={LABEL_STROKE_WIDTH}
            strokeJoin="round"
            strokeCap="round"
            color={LABEL_STROKE_COLOR}>
            <Glyphs font={font} glyphs={staticGlyphs} />
          </Group>
          <Glyphs font={font} glyphs={staticGlyphs} color={LABEL_FILL_COLOR} />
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
