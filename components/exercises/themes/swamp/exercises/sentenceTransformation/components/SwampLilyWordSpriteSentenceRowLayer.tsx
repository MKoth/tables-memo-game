import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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
import { useSwampThemeAssetsContext } from '../../../core/providers/SwampThemeAssetsProvider';
import { useExerciseClockQuantized, useExerciseLayout } from '../../../../../core';
import { CellLily } from '../../../carrier/CellLily';
import { FlowerRoseLabel } from '../../../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/components/FlowerRoseLabel';
import type { FlowerCellConfig } from '../../../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/types';
import {
  ROSE_LABEL_FONT_SIZE,
  TINT_FLASH_MS,
  WORD_SPRITE_CLOCK_FPS,
} from '../../../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/config/flowerTableLayerConfig';
import {
  FLOWER_PERSISTENT_HIGHLIGHT_TINTS,
  ROSE_TINT_PRESETS,
  type RoseTintRgb,
} from '../../../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/presets/roseTintPresets';
import { rollRoseLabelColors } from '../../../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/presets/roseLabelPalette';
import {
  ROUND_ROW_ENTER_DURATION_MS,
  ROUND_ROW_EXIT_DURATION_MS,
  ROUND_SOLVED_POP_DURATION_MS,
  type SentenceRoundPhase,
} from '../../../../../sentenceTransformation/domain';
import type { SentencePromptDisplaySlot } from '../../../../../sentenceTransformation/domain/types';
import type { MotionPath } from '../../../../../sentenceTransformation/domain/motionPathPlanner';
import type { ZoneRect } from '../../../../../core/layout/computeExerciseLayout';
import {
  computeSentenceRowLayout,
  type SentenceSlotConfig,
} from '../../../../../core/layout/exerciseLayout';
import { WORD_SPRITE_TINT_PRESET_INDEX } from '../../../../undersea/carrier/WordSpriteTableLayer/presets/wordSpriteTintPresets';
import { triggerWordSpriteTintFlash } from '../../../../undersea/carrier/WordSpriteTableLayer/worklets/wordSpriteTableWorklets';
import { findSentenceSlotAtTap } from '../../../../undersea/exercises/sentenceTransformation/components/WordSpriteSentenceRowLayer/sentenceRowWorklets';
import { planSentenceRowStems } from '../../../../flower-garden/exercises/sentenceTransformation/stems/planSentenceRowStems';
import type { SwampDropParticles } from '../../../scenery/useDropParticles';
import { TAP_MAX_DISTANCE_PX } from '../../../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/config/flowerTableLayerConfig';

const ROW_OPEN_DURATION_MS = 1500;
const ROW_CLOSE_DURATION_MS = 500;
const CLOSED_LILY_SCALE = 0.5;

export type SwampSentenceRowTapController = {
  handleTap: (x: number, y: number) => void;
};

export type SwampLilyWordSpriteSentenceRowLayerProps = {
  displaySlots: SentencePromptDisplaySlot[];
  conjugatedForm: string;
  roundPos: number;
  roundPhase: SentenceRoundPhase;
  motionPaths: MotionPath[];
  blankSlotIndex: number;
  blankExiting: boolean;
  blankExitDurationMs?: number;
  poppingSlotIndex: number | null;
  onTokenTap?: () => void;
  onRowEnterComplete?: () => void;
  onPopComplete?: () => void;
  onRowExitComplete?: () => void;
  controllerRef?: React.RefObject<SwampSentenceRowTapController | null>;
  spriteRect?: ZoneRect;
  roamerRect?: ZoneRect;
  sizeScale?: number;
  lineHeightRatio?: number;
  dropParticles: SwampDropParticles;
};

function toFlowerCellConfig(slot: SentenceSlotConfig): FlowerCellConfig {
  return {
    key: slot.key,
    index: slot.index,
    gridCol: 0,
    gridRow: 0,
    isHeader: false,
    label: slot.label,
    translation: slot.translation,
    bellSize: slot.bodySize,
  };
}

type SlotLilyProps = {
  config: FlowerCellConfig;
  tint: RoseTintRgb;
  highlightTint: RoseTintRgb | null;
  font: SkFont;
  layoutX: SharedValue<number[]>;
  layoutY: SharedValue<number[]>;
  layoutScale: SharedValue<number[]>;
  layoutScaleMin: SharedValue<number[]>;
  layoutScaleMax: SharedValue<number[]>;
  retainedLabelRotation: SharedValue<number>;
  tintFlashPreset: SharedValue<number[]>;
  tintFlashUntil: SharedValue<number[]>;
  clock: SharedValue<number>;
  labelFillColor: string;
  labelStrokeColor: string;
  highlightFillColor?: string;
  highlightStrokeColor?: string;
  displayLabel?: string;
  openness?: SharedValue<number[]>;
  spin?: SharedValue<number[]>;
  dropParticles: SwampDropParticles;
  interactionActive: SharedValue<number>;
  lilyImages: import('../../../core/assets/swampThemeAssets').SwampThemeImages['lilies'];
  dropImages: import('../../../core/assets/swampThemeAssets').SwampThemeImages['drops'];
  roseBudImage: import('@shopify/react-native-skia').SkImage;
  roseCenterImage: import('@shopify/react-native-skia').SkImage;
  ringImages: import('@shopify/react-native-skia').SkImage[];
};

function SlotLilyLeaf({
  config,
  tint,
  highlightTint,
  layoutX,
  layoutY,
  layoutScale,
  layoutScaleMin,
  layoutScaleMax,
  tintFlashPreset,
  tintFlashUntil,
  clock,
  openness,
  spin,
  dropParticles,
  interactionActive,
  lilyImages,
  dropImages,
  roseBudImage,
  roseCenterImage,
  ringImages,
}: Omit<SlotLilyProps, 'font' | 'retainedLabelRotation' | 'labelFillColor' | 'labelStrokeColor' | 'highlightFillColor' | 'highlightStrokeColor' | 'displayLabel'>) {
  return (
    <CellLily
      config={config}
      tint={tint}
      highlightTint={highlightTint}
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
  highlightTint,
  layoutX,
  layoutY,
  layoutScale,
  layoutScaleMin,
  layoutScaleMax,
  tintFlashPreset,
  tintFlashUntil,
  clock,
  openness,
  spin,
  dropParticles,
  interactionActive,
  lilyImages,
  dropImages,
  roseBudImage,
  roseCenterImage,
  ringImages,
}: Omit<SlotLilyProps, 'font' | 'retainedLabelRotation' | 'labelFillColor' | 'labelStrokeColor' | 'highlightFillColor' | 'highlightStrokeColor' | 'displayLabel'>) {
  return (
    <CellLily
      config={config}
      tint={tint}
      highlightTint={highlightTint}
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

export function SwampLilyWordSpriteSentenceRowLayer({
  displaySlots,
  conjugatedForm,
  roundPos,
  roundPhase,
  motionPaths,
  blankSlotIndex,
  blankExiting,
  blankExitDurationMs = ROUND_ROW_EXIT_DURATION_MS,
  poppingSlotIndex,
  onTokenTap,
  onRowEnterComplete,
  onPopComplete,
  onRowExitComplete,
  controllerRef,
  spriteRect: spriteRectProp,
  roamerRect: roamerRectProp,
  sizeScale = 1,
  lineHeightRatio = 1,
  dropParticles,
}: SwampLilyWordSpriteSentenceRowLayerProps) {
  const { images } = useSwampThemeAssetsContext();
  const {
    spriteRect: layoutSpriteRect,
    roamerRect: layoutRoamerRect,
    screenWidth,
    screenHeight,
  } = useExerciseLayout();
  const spriteRect = spriteRectProp ?? layoutSpriteRect;
  const roamerRect = roamerRectProp ?? layoutRoamerRect;
  const clock = useExerciseClockQuantized(WORD_SPRITE_CLOCK_FPS);

  const ringImages = useMemo(
    () => [images.lilies.ring1, images.lilies.ring2, images.lilies.ring3, images.lilies.ring3],
    [images.lilies],
  );

  const layout = useMemo(
    () =>
      computeSentenceRowLayout({
        slots: displaySlots,
        spriteRect,
        roamerRect,
        conjugatedForm,
        roundPos,
        sizeScale,
        lineHeightRatio,
      }),
    [displaySlots, spriteRect, roamerRect, conjugatedForm, roundPos, sizeScale, lineHeightRatio],
  );

  const fontFamily = Platform.select({ ios: 'Helvetica', default: 'sans-serif' });
  const bodyFont = useMemo(
    () =>
      matchFont({
        fontFamily,
        fontSize: ROSE_LABEL_FONT_SIZE * layout.fontScale,
        fontWeight: '500',
      }),
    [fontFamily, layout.fontScale],
  );

  const stemPlans = useMemo(
    () =>
      planSentenceRowStems({
        roundPos,
        screenWidth,
        screenHeight,
        slotCenters: layout.xs.map((x, index) => ({ x, y: layout.ys[index] ?? 0 })),
      }),
    [roundPos, screenWidth, screenHeight, layout.xs, layout.ys],
  );

  const layoutX = useSharedValue<number[]>(layout.xs);
  const renderLayoutX = useSharedValue<number[]>(layout.xs);
  const renderLayoutY = useSharedValue<number[]>(layout.ys);
  const layoutY = useSharedValue<number[]>(layout.ys);
  const baseLayoutScale = useSharedValue<number[]>(layout.scales);
  const layoutScale = useSharedValue<number[]>(layout.scales);
  const slotAnimScale = useSharedValue<number[]>(layout.scales);
  const bellSizesSv = useSharedValue(layout.configs.map(config => config.bodySize));
  const tintFlashPreset = useSharedValue<number[]>([]);
  const tintFlashUntil = useSharedValue<number[]>([]);
  const retainedLabelRotation = useSharedValue(0);
  const opennessSv = useSharedValue<number[]>([]);
  const spinSv = useSharedValue<number[]>([]);
  const interactionActive = useSharedValue(0);

  const spawnXs = useSharedValue<number[]>([]);
  const spawnYs = useSharedValue<number[]>([]);
  const centerXs = useSharedValue<number[]>([]);
  const centerYs = useSharedValue<number[]>([]);
  const swimProgress = useSharedValue(1);
  const openProgress = useSharedValue(1);
  const blankExitProgress = useSharedValue(0);
  const blankSlotIndexSv = useSharedValue(-1);
  const lastSwimRoundRef = useRef(-1);
  const [translatedSlotIndex, setTranslatedSlotIndex] = useState<number | null>(null);
  const translatedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onRowEnterCompleteRef = React.useRef(onRowEnterComplete);
  onRowEnterCompleteRef.current = onRowEnterComplete;
  const onPopCompleteRef = React.useRef(onPopComplete);
  onPopCompleteRef.current = onPopComplete;
  const onRowExitCompleteRef = React.useRef(onRowExitComplete);
  onRowExitCompleteRef.current = onRowExitComplete;

  const fireRowEnterComplete = useCallback(() => {
    onRowEnterCompleteRef.current?.();
  }, []);
  const firePopComplete = useCallback(() => {
    onPopCompleteRef.current?.();
  }, []);
  const fireRowExitComplete = useCallback(() => {
    onRowExitCompleteRef.current?.();
  }, []);

  useEffect(() => {
    bellSizesSv.value = layout.configs.map(config => config.bodySize);
    tintFlashPreset.value = layout.configs.map(() => -1);
    tintFlashUntil.value = layout.configs.map(() => 0);
    blankSlotIndexSv.value = blankSlotIndex;
  }, [layout, bellSizesSv, tintFlashPreset, tintFlashUntil, blankSlotIndex, blankSlotIndexSv]);

  useEffect(() => {
    const count = motionPaths.length;
    if (count === 0) {
      spawnXs.value = [];
      spawnYs.value = [];
      centerXs.value = [];
      centerYs.value = [];
      layoutX.value = [];
      layoutY.value = [];
      baseLayoutScale.value = [];
      slotAnimScale.value = [];
      spinSv.value = [];
      opennessSv.value = [];
      return;
    }
    spawnXs.value = motionPaths.map(p => p.spawnX);
    spawnYs.value = motionPaths.map(p => p.spawnY);
    centerXs.value = motionPaths.map(p => p.slotCenterX);
    centerYs.value = motionPaths.map(p => p.slotCenterY);
    layoutX.value = layout.xs;
    layoutY.value = layout.ys;
    baseLayoutScale.value = layout.scales;
    slotAnimScale.value = layout.scales.map(() => 1);

    if (roundPhase === 'enter' && lastSwimRoundRef.current !== roundPos) {
      lastSwimRoundRef.current = roundPos;
      blankExitProgress.value = 0;
      openProgress.value = 0;
      swimProgress.value = 0;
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
            scheduleOnRN(fireRowEnterComplete);
          }
        },
      );
    }
  }, [
    motionPaths,
    roundPhase,
    roundPos,
    layout,
    layoutX,
    layoutY,
    spawnXs,
    spawnYs,
    centerXs,
    centerYs,
    baseLayoutScale,
    slotAnimScale,
    spinSv,
    opennessSv,
    swimProgress,
    openProgress,
    blankExitProgress,
    fireRowEnterComplete,
  ]);

  useAnimatedReaction(
    () => ({
      xs: layoutX.value,
      ys: layoutY.value,
      progress: swimProgress.value,
      open: openProgress.value,
      blankExitProg: blankExitProgress.value,
      blankIdx: blankSlotIndexSv.value,
      sX: spawnXs.value,
      sY: spawnYs.value,
      cX: centerXs.value,
      cY: centerYs.value,
      anim: slotAnimScale.value,
      base: baseLayoutScale.value,
    }),
    ({ xs, ys, progress, open, blankExitProg, blankIdx, sX, sY, cX, cY, anim, base }) => {
      const hasPaths = sX.length > 0 && sX.length === xs.length;
      const blankExitingNow = blankIdx >= 0 && blankExitProg > 0;
      renderLayoutX.value = xs.map((x, i) => {
        if (blankExitingNow && i === blankIdx) {
          const fromX = cX[i] ?? x;
          const toX = sX[i] ?? x;
          return fromX + (toX - fromX) * blankExitProg;
        }
        if (!hasPaths) return x;
        const fromX = sX[i] ?? x;
        const toX = cX[i] ?? x;
        return fromX + (toX - fromX) * progress;
      });
      renderLayoutY.value = ys.map((y, i) => {
        if (blankExitingNow && i === blankIdx) {
          const fromY = cY[i] ?? y;
          const toY = sY[i] ?? y;
          return fromY + (toY - fromY) * blankExitProg;
        }
        if (!hasPaths) return y;
        const fromY = sY[i] ?? y;
        const toY = cY[i] ?? y;
        return fromY + (toY - fromY) * progress;
      });
      const opennessValues = xs.map((_x, i) => {
        let openness = open;
        if (blankExitingNow && i === blankIdx) {
          openness *= 1 - blankExitProg;
        }
        return openness;
      });
      opennessSv.value = opennessValues;
      const spinValues = xs.map((_x, i) => {
        const dir = i % 2 === 0 ? 1 : -1;
        const wobble = 0.75 + (((i * 37) % 100) / 100) * 0.5;
        const fullSpin = dir * wobble * Math.PI * 2;
        if (blankExitingNow && i === blankIdx) {
          return blankExitProg * fullSpin;
        }
        return (1 - progress) * fullSpin;
      });
      spinSv.value = spinValues;
      layoutScale.value = base.map((scale, index) => {
        const openness = opennessValues[index] ?? 1;
        return scale * (anim[index] ?? 1) * (CLOSED_LILY_SCALE + (1 - CLOSED_LILY_SCALE) * openness);
      });
    },
  );

  useEffect(() => {
    if (roundPhase === 'exit') {
      openProgress.value = withTiming(0, {
        duration: ROW_CLOSE_DURATION_MS,
        easing: Easing.in(Easing.cubic),
      });
      swimProgress.value = withTiming(
        0,
        {
          duration: ROUND_ROW_EXIT_DURATION_MS,
          easing: Easing.in(Easing.cubic),
        },
        swimFinished => {
          'worklet';
          if (swimFinished) {
            scheduleOnRN(fireRowExitComplete);
          }
        },
      );
    }
  }, [
    blankSlotIndex,
    fireRowExitComplete,
    openProgress,
    roundPhase,
    swimProgress,
  ]);

  useEffect(() => {
    if (!blankExiting || blankSlotIndex < 0) {
      return;
    }
    blankExitProgress.value = withTiming(1, {
      duration: blankExitDurationMs,
      easing: Easing.in(Easing.cubic),
    });
  }, [
    blankExiting,
    blankSlotIndex,
    blankExitProgress,
    blankExitDurationMs,
  ]);

  useEffect(() => {
    if (poppingSlotIndex == null || poppingSlotIndex < 0) {
      return;
    }
    slotAnimScale.value = withTiming(
      slotAnimScale.value.map((scale, index) =>
        index === poppingSlotIndex ? 0 : scale,
      ),
      {
        duration: ROUND_SOLVED_POP_DURATION_MS,
        easing: Easing.out(Easing.cubic),
      },
      finished => {
        'worklet';
        if (finished) {
          scheduleOnRN(firePopComplete);
        }
      },
    );
  }, [firePopComplete, poppingSlotIndex, slotAnimScale]);

  useEffect(() => {
    if (roundPhase === 'enter' || roundPhase === 'transform') {
      slotAnimScale.value = layout.scales.map(() => 1);
    }
  }, [displaySlots, layout.scales, roundPhase, slotAnimScale]);

  const cellConfigs = useMemo(
    () => layout.configs.map(toFlowerCellConfig),
    [layout.configs],
  );

  const lilyTints = useMemo(
    () => stemPlans.map(bush => bush.tint),
    [stemPlans],
  );

  const labelColors = useMemo(
    () => lilyTints.map(tint => rollRoseLabelColors(tint)),
    [lilyTints],
  );

  const highlightFor = useCallback(
    (index: number): RoseTintRgb | null => {
      if (blankExiting && index === blankSlotIndex) {
        return null;
      }
      return layout.configs[index]?.kind === 'blank'
        ? FLOWER_PERSISTENT_HIGHLIGHT_TINTS.target
        : null;
    },
    [blankExiting, blankSlotIndex, layout.configs],
  );

  const slotKindsRef = React.useRef(layout.configs.map(config => config.kind));
  slotKindsRef.current = layout.configs.map(config => config.kind);
  const onTokenTapRef = React.useRef(onTokenTap);
  onTokenTapRef.current = onTokenTap;

  const handleTokenTapJs = useCallback((slotIndex: number) => {
    if (slotKindsRef.current[slotIndex] === 'token') {
      onTokenTapRef.current?.();
      setTranslatedSlotIndex(slotIndex);
      if (translatedTimeoutRef.current != null) {
        clearTimeout(translatedTimeoutRef.current);
      }
      translatedTimeoutRef.current = setTimeout(() => {
        setTranslatedSlotIndex(null);
        translatedTimeoutRef.current = null;
      }, TINT_FLASH_MS);
    }
  }, []);

  const handleRowTap = useCallback(
    (x: number, y: number) => {
      const hitIndex = findSentenceSlotAtTap(
        x,
        y,
        renderLayoutX.value,
        renderLayoutY.value,
        bellSizesSv.value,
      );
      if (hitIndex < 0) {
        return;
      }
      runOnUI(triggerWordSpriteTintFlash)(
        hitIndex,
        WORD_SPRITE_TINT_PRESET_INDEX.primary,
        tintFlashPreset,
        tintFlashUntil,
        clock,
      );
      handleTokenTapJs(hitIndex);
    },
    [bellSizesSv, clock, handleTokenTapJs, renderLayoutX, renderLayoutY, tintFlashPreset, tintFlashUntil],
  );

  const tapGesture = useTapGesture({
    maxDistance: TAP_MAX_DISTANCE_PX,
    onDeactivate: e => {
      'worklet';
      const hitIndex = findSentenceSlotAtTap(
        e.x + spriteRect.x,
        e.y + spriteRect.y,
        renderLayoutX.value,
        renderLayoutY.value,
        bellSizesSv.value,
      );
      if (hitIndex < 0) {
        return;
      }
      triggerWordSpriteTintFlash(
        hitIndex,
        WORD_SPRITE_TINT_PRESET_INDEX.primary,
        tintFlashPreset,
        tintFlashUntil,
        clock,
      );
      scheduleOnRN(handleTokenTapJs, hitIndex);
    },
  });

  const tapController = useMemo<SwampSentenceRowTapController>(
    () => ({ handleTap: handleRowTap }),
    [handleRowTap],
  );

  useLayoutEffect(() => {
    if (controllerRef != null) {
      controllerRef.current = tapController;
    }
  }, [controllerRef, tapController]);

  if (displaySlots.length === 0) {
    return null;
  }

  return (
    <>
      <Canvas style={styles.canvas} pointerEvents="none">
        {cellConfigs.map((config, index) => {
          return (
            <SlotLilyLeaf
              key={`${config.key}-leaf`}
              config={config}
              tint={lilyTints[index] ?? ROSE_TINT_PRESETS.scarlet}
              highlightTint={highlightFor(config.index)}
              layoutX={renderLayoutX}
              layoutY={renderLayoutY}
              layoutScale={layoutScale}
              layoutScaleMin={layoutScale}
              layoutScaleMax={layoutScale}
              tintFlashPreset={tintFlashPreset}
              tintFlashUntil={tintFlashUntil}
              clock={clock}
              openness={opennessSv}
              spin={spinSv}
              dropParticles={dropParticles}
              interactionActive={interactionActive}
              lilyImages={images.lilies}
              dropImages={images.drops}
              roseBudImage={images.lilies.center}
              roseCenterImage={images.lilies.center}
              ringImages={ringImages}
            />
          );
        })}
        {cellConfigs.map((config, index) => {
          return (
            <SlotLilyFlower
              key={`${config.key}-flower`}
              config={config}
              tint={lilyTints[index] ?? ROSE_TINT_PRESETS.scarlet}
              highlightTint={highlightFor(config.index)}
              layoutX={renderLayoutX}
              layoutY={renderLayoutY}
              layoutScale={layoutScale}
              layoutScaleMin={layoutScale}
              layoutScaleMax={layoutScale}
              tintFlashPreset={tintFlashPreset}
              tintFlashUntil={tintFlashUntil}
              clock={clock}
              openness={opennessSv}
              spin={spinSv}
              dropParticles={dropParticles}
              interactionActive={interactionActive}
              lilyImages={images.lilies}
              dropImages={images.drops}
              roseBudImage={images.lilies.center}
              roseCenterImage={images.lilies.center}
              ringImages={ringImages}
            />
          );
        })}
        {cellConfigs.map((config, index) => {
          const highlightTint = highlightFor(config.index);
          const highlightColors =
            highlightTint != null ? rollRoseLabelColors(highlightTint) : null;
          const colors = labelColors[index]!;
          return (
            <FlowerRoseLabel
              key={`${config.key}-label`}
              config={config}
              displayLabel={
                translatedSlotIndex === config.index && config.translation
                  ? config.translation
                  : undefined
              }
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
              highlightFillColor={highlightColors?.fillColor}
              highlightStrokeColor={highlightColors?.strokeColor}
            />
          );
        })}
      </Canvas>
      <GestureDetector gesture={tapGesture}>
        <View
          style={[
            styles.gestureCapture,
            {
              left: spriteRect.x,
              top: spriteRect.y,
              width: spriteRect.w,
              height: spriteRect.h,
            },
          ]}
        />
      </GestureDetector>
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
  gestureCapture: {
    position: 'absolute',
  },
});
