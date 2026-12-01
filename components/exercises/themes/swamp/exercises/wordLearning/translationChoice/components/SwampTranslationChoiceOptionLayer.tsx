import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Canvas, matchFont, type SkFont } from '@shopify/react-native-skia';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import {
  Easing,
  runOnUI,
  useAnimatedReaction,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSwampThemeAssetsContext } from '../../../../core/providers/SwampThemeAssetsProvider';
import {
  useExerciseClockQuantized,
  useExerciseLayout,
} from '../../../../../../core';
import type { ZoneRect } from '../../../../../../core/layout/computeExerciseLayout';
import type { MotionPath } from '../../../../../../sentenceTransformation/domain/motionPathPlanner';
import {
  ROUND_ROW_ENTER_DURATION_MS,
  ROUND_ROW_EXIT_DURATION_MS,
} from '../../../../../../sentenceTransformation/domain';
import type { OptionWordSpriteState } from '../../../../../../wordLearning/translationChoice/hooks/useTranslationChoiceGame';
import { CellLily } from '../../../../carrier/CellLily';
import { FlowerRoseLabel } from '../../../../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/components/FlowerRoseLabel';
import type { FlowerCellConfig } from '../../../../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/types';
import {
  ROSE_LABEL_FONT_SIZE,
  TAP_MAX_DISTANCE_PX,
  WORD_SPRITE_CLOCK_FPS,
} from '../../../../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/config/flowerTableLayerConfig';
import {
  ROSE_TINT_PRESETS,
  type RoseTintRgb,
} from '../../../../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/presets/roseTintPresets';
import { rollRoseLabelColors } from '../../../../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/presets/roseLabelPalette';
import { WORD_SPRITE_TINT_PRESET_INDEX } from '../../../../../undersea/carrier/WordSpriteTableLayer/presets/wordSpriteTintPresets';
import { triggerWordSpriteTintFlash } from '../../../../../undersea/carrier/WordSpriteTableLayer/worklets/wordSpriteTableWorklets';
import { planSentenceRowStems } from '../../../../../flower-garden/exercises/sentenceTransformation/stems/planSentenceRowStems';
import type { SwampDropParticles } from '../../../../scenery/useDropParticles';

const ROW_OPEN_DURATION_MS = 1500;
const ROW_CLOSE_DURATION_MS = 500;
const CLOSED_LILY_SCALE = 0.5;
const WORD_ROW_Y_RATIO = 0.5;
const OPTION_GAP_RATIO = 0.35;
const OPTION_WIDTH_FRACTION = 0.96;
const OPTION_HEIGHT_FRACTION = 0.32;
const OPTION_MAX_DIAMETER = 150;

export type SwampTranslationChoiceOptionLayerProps = {
  options: OptionWordSpriteState[];
  optionMotionPaths: MotionPath[];
  roundPhase: string;
  roundPos: number;
  correctOptionIndex: number;
  onOptionTap: (option: OptionWordSpriteState) => void;
  roamerRect?: ZoneRect;
  dropParticles: SwampDropParticles;
};

function toFlowerCellConfig(
  option: OptionWordSpriteState,
  bellSize: number,
): FlowerCellConfig {
  return {
    key: `option-${option.index}`,
    index: option.index,
    gridCol: 0,
    gridRow: 0,
    isHeader: false,
    label: option.form,
    translation: '',
    bellSize,
  };
}

function computeWordSpriteFontScale(bellSize: number): number {
  return Math.max(0.6, bellSize / 60);
}

type SlotLilyProps = {
  config: FlowerCellConfig;
  tint: RoseTintRgb;
  font?: SkFont;
  layoutX: SharedValue<number[]>;
  layoutY: SharedValue<number[]>;
  layoutScale: SharedValue<number[]>;
  layoutScaleMin: SharedValue<number[]>;
  layoutScaleMax: SharedValue<number[]>;
  retainedLabelRotation?: SharedValue<number>;
  tintFlashPreset: SharedValue<number[]>;
  tintFlashUntil: SharedValue<number[]>;
  clock: SharedValue<number>;
  interactionActive: SharedValue<number>;
  labelFillColor?: string;
  labelStrokeColor?: string;
  openness?: SharedValue<number[]>;
  spin?: SharedValue<number[]>;
  dropParticles: SwampDropParticles;
  lilyImages: import('../../../../core/assets/swampThemeAssets').SwampThemeImages['lilies'];
  dropImages: import('../../../../core/assets/swampThemeAssets').SwampThemeImages['drops'];
  roseBudImage: import('@shopify/react-native-skia').SkImage;
  roseCenterImage: import('@shopify/react-native-skia').SkImage;
  ringImages: import('@shopify/react-native-skia').SkImage[];
};

function SlotLilyLeaf({
  config,
  tint,
  layoutX,
  layoutY,
  layoutScale,
  layoutScaleMin,
  layoutScaleMax,
  tintFlashPreset,
  tintFlashUntil,
  clock,
  interactionActive,
  openness,
  spin,
  dropParticles,
  lilyImages,
  dropImages,
  roseBudImage,
  roseCenterImage,
  ringImages,
}: SlotLilyProps) {
  return (
    <CellLily
      config={config}
      tint={tint}
      highlightTint={null}
      layoutX={layoutX}
      layoutY={layoutY}
      layoutScale={layoutScale}
      layoutScaleMin={layoutScaleMin}
      layoutScaleMax={layoutScaleMax}
      clock={clock}
      tintFlashPreset={tintFlashPreset}
      tintFlashUntil={tintFlashUntil}
      interactionActive={interactionActive}
      roseBudImage={roseBudImage}
      roseCenterImage={roseCenterImage}
      ringImages={ringImages}
      lilyImages={lilyImages}
      dropImages={dropImages}
      dropParticles={dropParticles}
      layer="leaf"
      openness={openness}
      spin={spin}
    />
  );
}

function SlotLilyFlower({
  config,
  tint,
  layoutX,
  layoutY,
  layoutScale,
  layoutScaleMin,
  layoutScaleMax,
  tintFlashPreset,
  tintFlashUntil,
  clock,
  interactionActive,
  openness,
  spin,
  dropParticles,
  lilyImages,
  dropImages,
  roseBudImage,
  roseCenterImage,
  ringImages,
}: SlotLilyProps) {
  return (
    <CellLily
      config={config}
      tint={tint}
      highlightTint={null}
      layoutX={layoutX}
      layoutY={layoutY}
      layoutScale={layoutScale}
      layoutScaleMin={layoutScaleMin}
      layoutScaleMax={layoutScaleMax}
      clock={clock}
      tintFlashPreset={tintFlashPreset}
      tintFlashUntil={tintFlashUntil}
      interactionActive={interactionActive}
      roseBudImage={roseBudImage}
      roseCenterImage={roseCenterImage}
      ringImages={ringImages}
      lilyImages={lilyImages}
      dropImages={dropImages}
      dropParticles={dropParticles}
      layer="flower"
      openness={openness}
      spin={spin}
    />
  );
}

type SingleOptionGestureProps = {
  centerX: number;
  centerY: number;
  size: number;
  onTap: () => void;
};

function SingleOptionGesture({
  centerX,
  centerY,
  size,
  onTap,
}: SingleOptionGestureProps) {
  const tapGesture = useTapGesture({
    maxDistance: TAP_MAX_DISTANCE_PX,
    onDeactivate: () => {
      'worklet';
      scheduleOnRN(onTap);
    },
  });

  return (
    <GestureDetector gesture={tapGesture}>
      <View
        style={{
          position: 'absolute',
          left: centerX - size * 0.5,
          top: centerY - size * 0.5,
          width: size,
          height: size,
        }}
      />
    </GestureDetector>
  );
}

export function SwampTranslationChoiceOptionLayer({
  options,
  optionMotionPaths,
  roundPhase,
  roundPos,
  correctOptionIndex,
  onOptionTap,
  roamerRect: roamerRectProp,
  dropParticles,
}: SwampTranslationChoiceOptionLayerProps) {
  const { images } = useSwampThemeAssetsContext();
  const {
    roamerRect: layoutRoamerRect,
    screenWidth,
    screenHeight,
  } = useExerciseLayout();
  const roamerRect = roamerRectProp ?? layoutRoamerRect;
  const clock = useExerciseClockQuantized(WORD_SPRITE_CLOCK_FPS);

  const ringImages = useMemo(
    () => [
      images.lilies.ring1,
      images.lilies.ring2,
      images.lilies.ring3,
      images.lilies.ring3,
    ],
    [images.lilies],
  );

  const optionLayout = useMemo(() => {
    const count = options.length;
    if (count === 0) {
      return { diameter: 50, rowY: 0, centers: [] as number[] };
    }
    const rowY = roamerRect.y + roamerRect.h * WORD_ROW_Y_RATIO;
    const widthLimited =
      (roamerRect.w * OPTION_WIDTH_FRACTION) /
      (count + (count - 1) * OPTION_GAP_RATIO);
    const heightLimited = roamerRect.h * OPTION_HEIGHT_FRACTION;
    const diameter = Math.min(OPTION_MAX_DIAMETER, widthLimited, heightLimited);
    const gap = diameter * OPTION_GAP_RATIO;
    const total = count * diameter + (count - 1) * gap;
    const startX = roamerRect.x + roamerRect.w * 0.5 - total * 0.5;
    const centers = Array.from(
      { length: count },
      (_, i) => startX + i * (diameter + gap) + diameter * 0.5,
    );
    return { diameter, rowY, centers };
  }, [options.length, roamerRect]);

  const gestureCenters = useMemo(
    () => optionLayout.centers.map(x => ({ x, y: optionLayout.rowY })),
    [optionLayout.centers, optionLayout.rowY],
  );

  const stemPlans = useMemo(
    () =>
      planSentenceRowStems({
        roundPos,
        screenWidth,
        screenHeight,
        slotCenters: optionLayout.centers.map(x => ({
          x,
          y: optionLayout.rowY,
        })),
      }),
    [
      roundPos,
      screenWidth,
      screenHeight,
      optionLayout.centers,
      optionLayout.rowY,
    ],
  );

  const fontFamily = Platform.select({
    ios: 'Helvetica',
    default: 'sans-serif',
  });
  const bodyFont = useMemo(
    () =>
      matchFont({
        fontFamily,
        fontSize:
          ROSE_LABEL_FONT_SIZE *
          computeWordSpriteFontScale(optionLayout.diameter),
        fontWeight: '500',
      }),
    [fontFamily, optionLayout.diameter],
  );

  const layoutX = useSharedValue<number[]>(optionLayout.centers);
  const renderLayoutX = useSharedValue<number[]>(optionLayout.centers);
  const renderLayoutY = useSharedValue<number[]>([]);
  const layoutY = useSharedValue<number[]>([]);
  const layoutScale = useSharedValue<number[]>(options.map(() => 1));
  const baseLayoutScale = useSharedValue<number[]>(options.map(() => 1));
  const slotAnimScale = useSharedValue<number[]>(options.map(() => 1));
  const opennessSv = useSharedValue<number[]>(options.map(() => 0));
  const spinSv = useSharedValue<number[]>(options.map(() => 0));
  const tintFlashPreset = useSharedValue<number[]>([]);
  const tintFlashUntil = useSharedValue<number[]>([]);
  const retainedLabelRotation = useSharedValue(0);
  const interactionActive = useSharedValue(0);

  const spawnXs = useSharedValue<number[]>([]);
  const spawnYs = useSharedValue<number[]>([]);
  const centerXs = useSharedValue<number[]>([]);
  const centerYs = useSharedValue<number[]>([]);
  const swimProgress = useSharedValue(1);
  const openProgress = useSharedValue(0);
  const lastSwimRoundRef = useRef(-1);

  const onOptionTapRef = useRef(onOptionTap);
  onOptionTapRef.current = onOptionTap;
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    tintFlashPreset.value = options.map(() => -1);
    tintFlashUntil.value = options.map(() => 0);
  }, [options, tintFlashPreset, tintFlashUntil]);

  const fireOptionTap = useCallback(
    (optionIndex: number) => {
      const option = optionsRef.current.find(o => o.index === optionIndex);
      if (option == null) {
        return;
      }
      const preset = option.isCorrect
        ? WORD_SPRITE_TINT_PRESET_INDEX.success
        : WORD_SPRITE_TINT_PRESET_INDEX.error;
      runOnUI(() => {
        'worklet';
        triggerWordSpriteTintFlash(
          optionIndex,
          preset,
          tintFlashPreset,
          tintFlashUntil,
          clock,
        );
      })();
      onOptionTapRef.current(option);
    },
    [clock, tintFlashPreset, tintFlashUntil],
  );

  useEffect(() => {
    const count = options.length;
    if (count === 0 || optionMotionPaths.length === 0) {
      spawnXs.value = [];
      spawnYs.value = [];
      centerXs.value = [];
      centerYs.value = [];
      layoutX.value = [];
      layoutY.value = [];
      baseLayoutScale.value = [];
      slotAnimScale.value = [];
      return;
    }
    spawnXs.value = optionLayout.centers.map(
      (_, i) => optionMotionPaths[i]?.spawnX ?? optionLayout.centers[i] ?? 0,
    );
    spawnYs.value = optionLayout.centers.map(
      (_, i) => optionMotionPaths[i]?.spawnY ?? optionLayout.rowY,
    );
    centerXs.value = optionLayout.centers;
    centerYs.value = optionLayout.centers.map(() => optionLayout.rowY);
    layoutX.value = optionLayout.centers;
    layoutY.value = optionLayout.centers.map(() => optionLayout.rowY);
    baseLayoutScale.value = options.map(() => 1);
    slotAnimScale.value = options.map(() => 1);

    if (roundPhase === 'enter' && lastSwimRoundRef.current !== roundPos) {
      lastSwimRoundRef.current = roundPos;
      swimProgress.value = 0;
      openProgress.value = 0;
      swimProgress.value = withTiming(
        1,
        {
          duration: ROUND_ROW_ENTER_DURATION_MS,
          easing: Easing.out(Easing.cubic),
        },
        finished => {
          'worklet';
          if (finished) {
            openProgress.value = withTiming(1, {
              duration: ROW_OPEN_DURATION_MS,
              easing: Easing.out(Easing.cubic),
            });
          }
        },
      );
    }
  }, [
    optionMotionPaths,
    roundPhase,
    roundPos,
    optionLayout,
    options,
    spawnXs,
    spawnYs,
    centerXs,
    centerYs,
    baseLayoutScale,
    slotAnimScale,
    layoutX,
    layoutY,
    swimProgress,
    openProgress,
  ]);

  useAnimatedReaction(
    () => ({
      xs: layoutX.value,
      ys: layoutY.value,
      progress: swimProgress.value,
      open: openProgress.value,
      sX: spawnXs.value,
      sY: spawnYs.value,
      cX: centerXs.value,
      cY: centerYs.value,
      anim: slotAnimScale.value,
      base: baseLayoutScale.value,
    }),
    ({ xs, ys, progress, open, sX, sY, cX, cY, anim, base }) => {
      const hasPaths = sX.length > 0 && sX.length === xs.length;
      renderLayoutX.value = xs.map((x, i) => {
        if (!hasPaths) return x;
        const fromX = sX[i] ?? x;
        const toX = cX[i] ?? x;
        return fromX + (toX - fromX) * progress;
      });
      renderLayoutY.value = ys.map((y, i) => {
        if (!hasPaths) return y;
        const fromY = sY[i] ?? y;
        const toY = cY[i] ?? y;
        return fromY + (toY - fromY) * progress;
      });
      const opennessValues = xs.map(() => open);
      opennessSv.value = opennessValues;
      const spinValues = xs.map((_x, i) => {
        const dir = i % 2 === 0 ? 1 : -1;
        const wobble = 0.75 + (((i * 37) % 100) / 100) * 0.5;
        return (1 - progress) * dir * wobble * Math.PI * 2;
      });
      spinSv.value = spinValues;
      layoutScale.value = base.map((scale, index) => {
        const openness = opennessValues[index] ?? 1;
        return (
          scale *
          (anim[index] ?? 1) *
          (CLOSED_LILY_SCALE + (1 - CLOSED_LILY_SCALE) * openness)
        );
      });
    },
  );

  useEffect(() => {
    if (roundPhase !== 'resolve' || options.length === 0) {
      return;
    }
    openProgress.value = withTiming(0, {
      duration: ROW_CLOSE_DURATION_MS,
      easing: Easing.in(Easing.cubic),
    });
    swimProgress.value = withTiming(0, {
      duration: ROUND_ROW_EXIT_DURATION_MS,
      easing: Easing.in(Easing.cubic),
    });
  }, [openProgress, options.length, roundPhase, swimProgress]);

  const cellConfigs = useMemo(
    () =>
      options.map(option => toFlowerCellConfig(option, optionLayout.diameter)),
    [options, optionLayout.diameter],
  );

  const lilyTints = useMemo(
    () => stemPlans.map(bush => bush.tint),
    [stemPlans],
  );

  const labelColors = useMemo(
    () => lilyTints.map(tint => rollRoseLabelColors(tint)),
    [lilyTints],
  );

  const gestureSize = optionLayout.diameter * 1.4;
  const hasAnswer = correctOptionIndex >= 0;

  if (options.length === 0) {
    return null;
  }

  return (
    <>
      <Canvas style={styles.canvas} pointerEvents="none">
        {cellConfigs.map((config, index) => (
          <SlotLilyLeaf
            key={`${config.key}-leaf`}
            config={config}
            tint={lilyTints[index] ?? ROSE_TINT_PRESETS.scarlet}
            layoutX={renderLayoutX}
            layoutY={renderLayoutY}
            layoutScale={layoutScale}
            layoutScaleMin={layoutScale}
            layoutScaleMax={layoutScale}
            tintFlashPreset={tintFlashPreset}
            tintFlashUntil={tintFlashUntil}
            clock={clock}
            interactionActive={interactionActive}
            openness={opennessSv}
            spin={spinSv}
            dropParticles={dropParticles}
            lilyImages={images.lilies}
            dropImages={images.drops}
            roseBudImage={images.lilies.center}
            roseCenterImage={images.lilies.center}
            ringImages={ringImages}
          />
        ))}
        {cellConfigs.map((config, index) => (
          <SlotLilyFlower
            key={`${config.key}-flower`}
            config={config}
            tint={lilyTints[index] ?? ROSE_TINT_PRESETS.scarlet}
            layoutX={renderLayoutX}
            layoutY={renderLayoutY}
            layoutScale={layoutScale}
            layoutScaleMin={layoutScale}
            layoutScaleMax={layoutScale}
            tintFlashPreset={tintFlashPreset}
            tintFlashUntil={tintFlashUntil}
            clock={clock}
            interactionActive={interactionActive}
            openness={opennessSv}
            spin={spinSv}
            dropParticles={dropParticles}
            lilyImages={images.lilies}
            dropImages={images.drops}
            roseBudImage={images.lilies.center}
            roseCenterImage={images.lilies.center}
            ringImages={ringImages}
          />
        ))}
        {cellConfigs.map((config, index) => {
          const colors = labelColors[index]!;
          return (
            <FlowerRoseLabel
              key={`${config.key}-label`}
              config={config}
              font={bodyFont}
              layoutX={renderLayoutX}
              layoutY={renderLayoutY}
              layoutScale={layoutScale}
              retainedLabelRotation={retainedLabelRotation}
              tintFlashPreset={tintFlashPreset}
              tintFlashUntil={tintFlashUntil}
              clock={clock}
              fillColor={colors.fillColor}
              strokeColor={colors.strokeColor}
            />
          );
        })}
      </Canvas>
      {roundPhase !== 'enter' &&
        !hasAnswer &&
        options.map((option, idx) => (
          <SingleOptionGesture
            key={`gesture-${option.index}`}
            centerX={gestureCenters[idx]?.x ?? 0}
            centerY={gestureCenters[idx]?.y ?? 0}
            size={gestureSize}
            onTap={() => fireOptionTap(option.index)}
          />
        ))}
    </>
  );
}

const styles = StyleSheet.create({
  canvas: {
    position: 'absolute',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
  },
});
