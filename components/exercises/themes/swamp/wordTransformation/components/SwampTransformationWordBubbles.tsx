import React, { useLayoutEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Canvas, matchFont } from '@shopify/react-native-skia';
import { useSwampThemeAssetsContext } from '../../core/providers/SwampThemeAssetsProvider';
import { useExerciseClockQuantized } from '../../../../core';
import { useExerciseLayout } from '../../../../core';
import {
  computeLetterLayout,
  previewCenterForLetter,
  type InsertPreviewLayout,
} from '../../../../core/layout/exerciseLayout';
import { SwampLetterBubble, type SwampLetterBubbleStatus } from './SwampLetterBubble';
import type { LetterOrbModel } from '../../../../wordTransformation/domain';
import { BUBBLE_IDLE_CLOCK_FPS } from '../../roamer/bubbles/bubbleAnimPresets';

function statusFor(letter: LetterOrbModel): SwampLetterBubbleStatus {
  if (letter.popped) {
    return 'popped';
  }
  if (letter.wrong) {
    return 'wrong';
  }
  return 'idle';
}

export type SwampTransformationWordBubblesProps = {
  letters: LetterOrbModel[];
  interactive?: boolean;
  insertPreview?: InsertPreviewLayout;
  onLetterPress: (position: number) => void;
  playPop?: () => void;
  playInflate?: () => void;
  zoneRect?: import('../../../../core/layout/computeExerciseLayout').ZoneRect;
};

export function SwampTransformationWordBubbles({
  letters,
  interactive = true,
  insertPreview,
  onLetterPress,
  playPop,
  playInflate,
  zoneRect: zoneRectProp,
}: SwampTransformationWordBubblesProps) {
  const { roamerRect } = useExerciseLayout();
  const zoneRect = zoneRectProp ?? roamerRect;
  const { images } = useSwampThemeAssetsContext();
  const bubbleImages = useMemo(() => Object.values(images.bubbles), [images.bubbles]);
  const clock = useExerciseClockQuantized(BUBBLE_IDLE_CLOCK_FPS);

  const layout = useMemo(
    () => computeLetterLayout(zoneRect, letters.length),
    [zoneRect, letters.length],
  );

  const previewLayout = useMemo(
    () =>
      insertPreview == null
        ? null
        : computeLetterLayout(zoneRect, insertPreview.targetLetterCount),
    [insertPreview, zoneRect],
  );

  const activeLayout = previewLayout ?? layout;

  const [persist, setPersist] = useState(false);

  useLayoutEffect(() => {
    if (letters.length === 0) {
      setPersist(true);
      const raf = requestAnimationFrame(() => {
        setPersist(false);
      });
      return () => cancelAnimationFrame(raf);
    } else {
      setPersist(false);
    }
  }, [letters.length]);

  const fontFamily = Platform.select({ ios: 'Helvetica', default: 'sans-serif' });
  const font = useMemo(
    () =>
      matchFont({
        fontFamily,
        fontSize: Math.max(16, activeLayout.diameter * 0.5),
        fontWeight: '700',
      }),
    [activeLayout.diameter, fontFamily],
  );

  if (letters.length === 0 && !persist) {
    return null;
  }

  return (
    <>
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        {letters.map(letter => {
          const centerX =
            insertPreview != null && previewLayout != null
              ? previewCenterForLetter(letter.position, insertPreview, previewLayout)
              : (layout.centers[letter.position] ?? 0);

          return (
            <SwampLetterBubble
              key={letter.key}
              char={letter.char}
              centerX={centerX}
              centerY={activeLayout.rowY}
              diameter={activeLayout.diameter}
              initialCenterX={letter.skipEnter ? centerX : undefined}
              initialCenterY={letter.skipEnter ? activeLayout.rowY : undefined}
              initialDiameter={letter.skipEnter ? activeLayout.diameter : undefined}
              skipEnter={letter.skipEnter}
              moveDurationMs={letter.skipEnter ? 0 : undefined}
              status={statusFor(letter)}
              popDelayMs={letter.popDelayMs}
              enterDelayMs={letter.enterDelayMs}
              onPopSound={letter.popDelayMs != null ? playPop : undefined}
              onEnterSound={letter.enterDelayMs != null ? playInflate : undefined}
              image={bubbleImages[letter.position % bubbleImages.length]!}
              font={font}
              clock={clock}
            />
          );
        })}
      </Canvas>
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        {letters.map(letter => {
          if (letter.popped) {
            return null;
          }
          const cx =
            insertPreview != null && previewLayout != null
              ? previewCenterForLetter(letter.position, insertPreview, previewLayout)
              : (layout.centers[letter.position] ?? 0);
          return (
            <Pressable
              key={letter.key}
              disabled={!interactive}
              onPress={() => onLetterPress(letter.position)}
              style={[
                styles.hit,
                {
                  left: cx - activeLayout.diameter * 0.5,
                  top: activeLayout.rowY - activeLayout.diameter * 0.5,
                  width: activeLayout.diameter,
                  height: activeLayout.diameter,
                },
              ]}
            />
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  hit: {
    position: 'absolute',
    borderRadius: 999,
  },
});
