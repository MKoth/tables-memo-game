import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Canvas, matchFont } from '@shopify/react-native-skia';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSwampThemeAssetsContext } from '../../../core/providers/SwampThemeAssetsProvider';
import { useExerciseClock, useExerciseClockQuantized } from '../../../../../core';
import { SwampLetterBubble } from '../../../wordTransformation/components/SwampLetterBubble';
import { BUBBLE_IDLE_CLOCK_FPS } from '../../../roamer/bubbles/bubbleAnimPresets';
import { TAP_MAX_DISTANCE_PX } from '../../../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/config/flowerTableLayerConfig';

import {
  ROUND_MATERIALIZE_DURATION_MS,
  ROUND_MERGE_DURATION_MS,
  type SentenceRoundPhase,
} from '../../../../../sentenceTransformation/domain';

import type { RoundResolutionOrbState } from '../../../../../sentenceTransformation/domain/roundResolutionOrbState';
export type { RoundResolutionOrbState } from '../../../../../sentenceTransformation/domain/roundResolutionOrbState';

export type SwampTransformationRoundResolutionBubbleProps = {
  orb: RoundResolutionOrbState | null;
  roundPhase: SentenceRoundPhase;
  translation?: string;
  onMaterializeComplete?: () => void;
  onResolveComplete?: () => void;
  onPopComplete?: () => void;
  mergeWord?: string | null;
  mergeCenterX?: number;
  mergeCenterY?: number;
  mergeDiameter?: number;
  mergeDurationMs?: number;
  onMergeComplete?: () => void;
};

const TRANSLATION_WOBBLE_MS = 800;

export function SwampTransformationRoundResolutionBubble({
  orb,
  roundPhase,
  translation,
  onMaterializeComplete,
  onResolveComplete,
  onPopComplete,
  mergeWord = null,
  mergeCenterX,
  mergeCenterY,
  mergeDiameter,
  mergeDurationMs = ROUND_MERGE_DURATION_MS,
  onMergeComplete,
}: SwampTransformationRoundResolutionBubbleProps) {
  const { images } = useSwampThemeAssetsContext();
  const clock = useExerciseClockQuantized(BUBBLE_IDLE_CLOCK_FPS);
  const uiClock = useExerciseClock();

  const bubbleImage = useMemo(() => {
    const all = Object.values(images.bubbles);
    return all[0]!;
  }, [images.bubbles]);

  const mergeFont = useMemo(() => {
    const word = mergeWord ?? '';
    const d = mergeDiameter ?? 100;
    const fontSize =
      word.length <= 1
        ? Math.max(16, d * 0.5)
        : Math.max(14, (d * 0.5) / Math.max(1, word.length * 0.52));
    const fontFamily = Platform.select({ ios: 'Helvetica', default: 'sans-serif' });
    return matchFont({ fontFamily, fontSize, fontWeight: '700' });
  }, [mergeWord, mergeDiameter]);

  const orbFont = useMemo(() => {
    const fontFamily = Platform.select({ ios: 'Helvetica', default: 'sans-serif' });
    if (orb == null) {
      return matchFont({ fontFamily, fontSize: 16, fontWeight: '700' });
    }
    const fontSize = Math.max(
      14,
      (orb.toDiameter * 0.5) / Math.max(1, orb.word.length * 0.52),
    );
    return matchFont({ fontFamily, fontSize, fontWeight: '700' });
  }, [orb]);

  const wobbleBoostT = useSharedValue(0);

  const [showTranslation, setShowTranslation] = useState(false);
  const translateTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleBubbleTapJs = useCallback(() => {
    if (!translation) return;
    setShowTranslation(true);
    if (translateTimeoutRef.current != null) {
      clearTimeout(translateTimeoutRef.current);
    }
    translateTimeoutRef.current = setTimeout(() => {
      setShowTranslation(false);
      translateTimeoutRef.current = null;
    }, TRANSLATION_WOBBLE_MS);
  }, [translation]);

  useEffect(() => {
    return () => {
      if (translateTimeoutRef.current != null) {
        clearTimeout(translateTimeoutRef.current);
      }
    };
  }, []);

  const tapGesture = useTapGesture({
    maxDistance: TAP_MAX_DISTANCE_PX,
    onDeactivate: () => {
      'worklet';
      wobbleBoostT.value = 0;
      wobbleBoostT.value = withTiming(
        1,
        { duration: 100, easing: Easing.out(Easing.cubic) },
        () => {
          'worklet';
          wobbleBoostT.value = withTiming(0, {
            duration: TRANSLATION_WOBBLE_MS - 100,
            easing: Easing.in(Easing.cubic),
          });
        },
      );
      scheduleOnRN(handleBubbleTapJs);
    },
  });

  const isMerging = mergeWord != null && mergeWord.length > 0 && roundPhase === 'merge';

  if (isMerging) {
    const word = mergeWord!;
    const cx = mergeCenterX ?? 0;
    const cy = mergeCenterY ?? 0;
    const d = mergeDiameter ?? 100;
    return (
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        <SwampLetterBubble
          key={`merge-${word}`}
          char={word}
          centerX={cx}
          centerY={cy}
          diameter={d}
          initialCenterX={cx}
          initialCenterY={cy}
          initialDiameter={1}
          skipEnter={false}
          moveDurationMs={mergeDurationMs}
          status="idle"
          image={bubbleImage}
          font={mergeFont}
          clock={uiClock}
          letterSpacing={Math.max(1, (d * 0.5) / Math.max(1, word.length) * 0.08)}
          onMoveComplete={onMergeComplete}
        />
      </Canvas>
    );
  }

  if (orb == null) {
    return null;
  }

  const isMaterializing = roundPhase === 'materialize';
  const isResolving = roundPhase === 'resolve';
  const isHolding = roundPhase === 'hold';
  const isPopping = roundPhase === 'pop';

  const visible = isMaterializing || isResolving || isHolding || isPopping;

  if (!visible) {
    return null;
  }

  const orbCenterX = isMaterializing ? orb.fromCenterX : orb.toCenterX;
  const orbCenterY = isMaterializing ? orb.fromCenterY : orb.toCenterY;
  const orbDiameter = isMaterializing ? orb.fromDiameter : orb.toDiameter;
  const moveDuration = isMaterializing
    ? ROUND_MATERIALIZE_DURATION_MS
    : isResolving
      ? orb.flyDurationMs
      : 0;
  const moveComplete = isMaterializing
    ? onMaterializeComplete
    : isResolving
      ? onResolveComplete
      : undefined;

  const orbChar = showTranslation && translation ? translation : orb.word;

  return (
    <>
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        <SwampLetterBubble
          key={orb.word}
          char={orbChar}
          centerX={orbCenterX}
          centerY={orbCenterY}
          diameter={orbDiameter}
          initialCenterX={orb.fromCenterX}
          initialCenterY={orb.fromCenterY}
          initialDiameter={
            isMaterializing ? orb.fromDiameter * 0.85 : orb.fromDiameter
          }
          skipEnter
          labelFixed
          moveDurationMs={moveDuration}
          status={isPopping ? 'popped' : 'idle'}
          image={bubbleImage}
          font={orbFont}
          clock={clock}
          letterSpacing={Math.max(1, orbFont.getTextWidth('M') * 0.08)}
          onMoveComplete={moveComplete}
          onPopComplete={onPopComplete}
          wobbleBoostT={isHolding ? wobbleBoostT : undefined}
        />
      </Canvas>
      {isHolding && translation && (
        <GestureDetector gesture={tapGesture}>
          <View
            style={{
              position: 'absolute',
              left: orb.toCenterX - orb.toDiameter * 0.55,
              top: orb.toCenterY - orb.toDiameter * 0.55,
              width: orb.toDiameter * 1.1,
              height: orb.toDiameter * 1.1,
            }}
          />
        </GestureDetector>
      )}
    </>
  );
}
