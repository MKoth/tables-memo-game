import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Canvas, matchFont } from '@shopify/react-native-skia';
import {
  useExerciseClockQuantized,
  useExerciseLayout,
} from '../../../../../core';
import type { ZoneRect } from '../../../../../core/layout/computeExerciseLayout';
import {
  computeLetterLayout,
  TRANSFORMATION_VARIANT_ROW_Y_RATIO,
} from '../../../../../core/layout/exerciseLayout';
import type { MotionPath } from '../../../../../sentenceTransformation/domain/motionPathPlanner';
import type { OptionWordSpriteState } from '../../../../../variantSelection/hooks/useVariantSelectionGame';
import {
  ROUND_RESOLVE_FLY_DURATION_MS,
  ROUND_ROW_ENTER_DURATION_MS,
  ROUND_ROW_EXIT_DURATION_MS,
  ROUND_TRANSLATION_DISPLAY_MS,
} from '../../../../../variantSelection/domain/roundResolutionTiming';
import { BUBBLE_IDLE_CLOCK_FPS } from '../../../roamer/bubbles/bubbleAnimPresets';
import { useSwampThemeAssetsContext } from '../../../core/providers/SwampThemeAssetsProvider';
import { SwampLetterBubble } from '../../../wordTransformation/components/SwampLetterBubble';

const WRONG_FEEDBACK_MS = 1000;

export type SwampVariantOptionBubbleLayerProps = {
  options: OptionWordSpriteState[];
  optionMotionPaths: MotionPath[];
  roundPhase: string;
  roundPos: number;
  correctOptionIndex: number;
  onOptionTap: (option: OptionWordSpriteState) => void;
  roamerRect?: ZoneRect;
  resolveTargetX?: number;
  resolveTargetY?: number;
  resolveExitX?: number;
  resolveExitY?: number;
  onResolveComplete?: () => void;
  onExitComplete?: () => void;
  translation?: string;
};

export function SwampVariantOptionBubbleLayer({
  options,
  optionMotionPaths,
  roundPhase,
  roundPos,
  correctOptionIndex,
  onOptionTap,
  roamerRect: roamerRectProp,
  resolveTargetX,
  resolveTargetY,
  resolveExitX,
  resolveExitY,
  onResolveComplete,
  onExitComplete,
  translation,
}: SwampVariantOptionBubbleLayerProps) {
  const { images } = useSwampThemeAssetsContext();
  const { roamerRect: layoutRoamerRect } = useExerciseLayout();
  const roamerRect = roamerRectProp ?? layoutRoamerRect;
  const clock = useExerciseClockQuantized(BUBBLE_IDLE_CLOCK_FPS);
  const bubbleImages = useMemo(
    () => Object.values(images.bubbles),
    [images.bubbles],
  );

  const optionLayout = useMemo(
    () =>
      computeLetterLayout(
        roamerRect,
        options.length,
        TRANSFORMATION_VARIANT_ROW_Y_RATIO,
      ),
    [options.length, roamerRect],
  );

  const fontFamily = Platform.select({
    ios: 'Helvetica',
    default: 'sans-serif',
  });
  const maxLabelLength = useMemo(
    () => options.reduce((max, option) => Math.max(max, option.form.length), 1),
    [options],
  );
  const font = useMemo(
    () =>
      matchFont({
        fontFamily,
        fontSize: Math.max(
          14,
          (optionLayout.diameter * 0.5) / Math.max(1, maxLabelLength * 0.52),
        ),
        fontWeight: '700',
      }),
    [fontFamily, maxLabelLength, optionLayout.diameter],
  );

  const [wrongIndex, setWrongIndex] = useState<number | null>(null);
  const [showTranslation, setShowTranslation] = useState(false);
  const wrongTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const translationTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  useEffect(() => {
    setWrongIndex(null);
    setShowTranslation(false);
  }, [roundPos]);

  useEffect(
    () => () => {
      if (wrongTimeoutRef.current != null) {
        clearTimeout(wrongTimeoutRef.current);
      }
      if (translationTimeoutRef.current != null) {
        clearTimeout(translationTimeoutRef.current);
      }
    },
    [],
  );

  const optionsRef = useRef(options);
  optionsRef.current = options;
  const onOptionTapRef = useRef(onOptionTap);
  onOptionTapRef.current = onOptionTap;

  const fireOptionTap = useCallback((optionIndex: number) => {
    const option = optionsRef.current.find(
      candidate => candidate.index === optionIndex,
    );
    if (option == null) {
      return;
    }
    if (!option.isCorrect) {
      setWrongIndex(optionIndex);
      if (wrongTimeoutRef.current != null) {
        clearTimeout(wrongTimeoutRef.current);
      }
      wrongTimeoutRef.current = setTimeout(() => {
        setWrongIndex(current => (current === optionIndex ? null : current));
        wrongTimeoutRef.current = null;
      }, WRONG_FEEDBACK_MS);
    }
    onOptionTapRef.current(option);
  }, []);

  const handleResolvedTap = useCallback(() => {
    if (translation == null || translation.length === 0) {
      return;
    }
    setShowTranslation(true);
    if (translationTimeoutRef.current != null) {
      clearTimeout(translationTimeoutRef.current);
    }
    translationTimeoutRef.current = setTimeout(() => {
      setShowTranslation(false);
      translationTimeoutRef.current = null;
    }, ROUND_TRANSLATION_DISPLAY_MS);
  }, [translation]);

  const hasAnswer = correctOptionIndex >= 0;
  const interactive = roundPhase === 'transform' && !hasAnswer;

  const poses = useMemo(
    () =>
      options.map((option, i) => {
        const slotX =
          optionMotionPaths[i]?.slotCenterX ?? optionLayout.centers[i] ?? 0;
        const slotY = optionMotionPaths[i]?.slotCenterY ?? optionLayout.rowY;
        const spawnX = optionMotionPaths[i]?.spawnX ?? slotX;
        const spawnY = optionMotionPaths[i]?.spawnY ?? slotY;
        if (!hasAnswer) {
          return {
            index: option.index,
            centerX: slotX,
            centerY: slotY,
            spawnX,
            spawnY,
            moveDurationMs: ROUND_ROW_ENTER_DURATION_MS,
          };
        }
        if (option.index === correctOptionIndex) {
          if (roundPhase === 'exit' || roundPhase === 'advance') {
            return {
              index: option.index,
              centerX: resolveExitX ?? spawnX,
              centerY: resolveExitY ?? spawnY,
              spawnX,
              spawnY,
              moveDurationMs: ROUND_ROW_EXIT_DURATION_MS,
            };
          }
          return {
            index: option.index,
            centerX: resolveTargetX ?? slotX,
            centerY: resolveTargetY ?? slotY,
            spawnX,
            spawnY,
            moveDurationMs: ROUND_RESOLVE_FLY_DURATION_MS,
          };
        }
        return {
          index: option.index,
          centerX: spawnX,
          centerY: spawnY,
          spawnX,
          spawnY,
          moveDurationMs: ROUND_ROW_EXIT_DURATION_MS,
        };
      }),
    [
      correctOptionIndex,
      hasAnswer,
      optionLayout.centers,
      optionLayout.rowY,
      optionMotionPaths,
      options,
      resolveExitX,
      resolveExitY,
      resolveTargetX,
      resolveTargetY,
      roundPhase,
    ],
  );

  const gestureSize = optionLayout.diameter * 1.4;

  if (options.length === 0) {
    return null;
  }

  return (
    <>
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        {options.map((option, i) => {
          const pose = poses[i]!;
          const label =
            showTranslation &&
            option.index === correctOptionIndex &&
            translation != null
              ? translation
              : option.form;
          return (
            <SwampLetterBubble
              key={`${roundPos}-${option.index}`}
              char={label}
              centerX={pose.centerX}
              centerY={pose.centerY}
              diameter={optionLayout.diameter}
              initialCenterX={pose.spawnX}
              initialCenterY={pose.spawnY}
              initialDiameter={optionLayout.diameter}
              moveDurationMs={pose.moveDurationMs}
              status={wrongIndex === option.index ? 'wrong' : 'idle'}
              image={bubbleImages[i % bubbleImages.length]!}
              font={font}
              clock={clock}
              onMoveComplete={
                option.index === correctOptionIndex && roundPhase === 'resolve'
                  ? onResolveComplete
                  : option.index === correctOptionIndex && roundPhase === 'exit'
                  ? onExitComplete
                  : undefined
              }
            />
          );
        })}
      </Canvas>
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        {interactive &&
          options.map((option, i) => {
            const slotX =
              optionMotionPaths[i]?.slotCenterX ?? optionLayout.centers[i] ?? 0;
            const slotY =
              optionMotionPaths[i]?.slotCenterY ?? optionLayout.rowY;
            return (
              <Pressable
                key={`hit-${roundPos}-${option.index}`}
                onPress={() => fireOptionTap(option.index)}
                accessibilityRole="button"
                accessibilityLabel={`Select ${option.form}`}
                style={[
                  styles.hit,
                  {
                    left: slotX - gestureSize * 0.5,
                    top: slotY - gestureSize * 0.5,
                    width: gestureSize,
                    height: gestureSize,
                  },
                ]}
              />
            );
          })}
        {roundPhase === 'hold' && hasAnswer && translation != null && (
          <Pressable
            onPress={handleResolvedTap}
            accessibilityRole="button"
            accessibilityLabel="Show translation"
            style={[
              styles.hit,
              {
                left: (resolveTargetX ?? 0) - gestureSize * 0.5,
                top: (resolveTargetY ?? 0) - gestureSize * 0.5,
                width: gestureSize,
                height: gestureSize,
              },
            ]}
          />
        )}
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
