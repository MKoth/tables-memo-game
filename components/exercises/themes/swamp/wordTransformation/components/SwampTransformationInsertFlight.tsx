import React, { useMemo } from 'react';
import { Platform, StyleSheet } from 'react-native';
import { Canvas, matchFont } from '@shopify/react-native-skia';
import { useExerciseClockQuantized } from '../../../../core';
import { SwampLetterBubble } from './SwampLetterBubble';
import { useSwampThemeAssetsContext } from '../../core/providers/SwampThemeAssetsProvider';
import type { InsertAnimationState } from '../../../../wordTransformation/domain';
import { BUBBLE_IDLE_CLOCK_FPS } from '../../roamer/bubbles/bubbleAnimPresets';

export type SwampTransformationInsertFlightProps = {
  flight: InsertAnimationState | null;
};

export function SwampTransformationInsertFlight({ flight }: SwampTransformationInsertFlightProps) {
  const { images } = useSwampThemeAssetsContext();
  const bubbleImages = useMemo(() => Object.values(images.bubbles), [images.bubbles]);
  const clock = useExerciseClockQuantized(BUBBLE_IDLE_CLOCK_FPS);

  const fontFamily = Platform.select({ ios: 'Helvetica', default: 'sans-serif' });
  const font = useMemo(() => {
    if (flight == null) {
      return matchFont({ fontFamily, fontSize: 16, fontWeight: '700' });
    }
    const singleLetter = flight.char.length === 1;
    const fontSize = singleLetter
      ? Math.max(16, flight.toDiameter * 0.5)
      : Math.max(
          14,
          (flight.toDiameter * 0.5) / Math.max(1, flight.char.length * 0.52),
        );
    return matchFont({
      fontFamily,
      fontSize,
      fontWeight: '700',
    });
  }, [flight, fontFamily]);

  const landed = flight?.phase === 'dismiss';

  return (
    <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
      {flight != null && (
        <SwampLetterBubble
          key={flight.selectedChoiceId ?? flight.char}
          char={flight.char}
          centerX={flight.toCenterX}
          centerY={flight.toCenterY}
          diameter={flight.toDiameter}
          initialCenterX={landed ? flight.toCenterX : flight.fromCenterX}
          initialCenterY={landed ? flight.toCenterY : flight.fromCenterY}
          initialDiameter={landed ? flight.toDiameter : flight.fromDiameter}
          skipEnter
          moveDurationMs={landed ? 0 : flight.flyDurationMs}
          status="idle"
          image={bubbleImages[0]!}
          font={font}
          clock={clock}
        />
      )}
    </Canvas>
  );
}
