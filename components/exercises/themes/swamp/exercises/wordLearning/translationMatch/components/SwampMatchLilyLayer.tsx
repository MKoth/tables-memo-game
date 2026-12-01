import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Canvas, matchFont, type SkFont } from '@shopify/react-native-skia';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import {
  Easing,
  useAnimatedReaction,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { runOnUI, scheduleOnRN } from 'react-native-worklets';
import { useSwampThemeAssetsContext } from '../../../../core/providers/SwampThemeAssetsProvider';
import {
  useExerciseClockQuantized,
  useExerciseLayout,
} from '../../../../../../core';
import { computeWordSpriteFontScale } from '../../../../../../core/layout/computeWordSpriteFontScale';
import { CellLily } from '../../../../carrier/CellLily';
import { FlowerRoseLabel } from '../../../../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/components/FlowerRoseLabel';
import type { FlowerCellConfig } from '../../../../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/types';
import {
  ROSE_LABEL_FONT_SIZE,
  TAP_MAX_DISTANCE_PX,
  WORD_SPRITE_CLOCK_FPS,
} from '../../../../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/config/flowerTableLayerConfig';
import type { RoseTintRgb } from '../../../../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/presets/roseTintPresets';
import { rollRoseLabelColors } from '../../../../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/presets/roseLabelPalette';
import { WORD_SPRITE_TINT_PRESET_INDEX } from '../../../../../undersea/carrier/WordSpriteTableLayer/presets/wordSpriteTintPresets';
import { triggerWordSpriteTintFlash } from '../../../../../undersea/carrier/WordSpriteTableLayer/worklets/wordSpriteTableWorklets';
import { planSentenceRowStems } from '../../../../../flower-garden/exercises/sentenceTransformation/stems/planSentenceRowStems';
import type { SwampDropParticles } from '../../../../scenery/useDropParticles';

const ROSE_EXIT_DURATION_MS = 800;

export type SwampMatchLilyTapOutcome = 'correct' | 'wrong' | 'neutral';

export type SwampMatchLilyLayerProps = {
  words: string[];
  englishWords: string[];
  roseCenters: { x: number; y: number }[];
  bellSizes: number[];
  capturedEnglish: string | null;
  matchedIndices: number[];
  exitTargetsSv: SharedValue<Record<number, { tx: number; ty: number }>>;
  onLilyTap: (index: number, outcome: SwampMatchLilyTapOutcome) => void;
  dropParticles: SwampDropParticles;
  zIndex?: number;
};

function toFlowerCellConfig(
  word: string,
  index: number,
  bellSize: number,
): FlowerCellConfig {
  return {
    key: `match-lily-${index}`,
    index,
    gridCol: 0,
    gridRow: 0,
    isHeader: false,
    label: word,
    translation: '',
    bellSize,
  };
}

type SlotLilyProps = {
  config: FlowerCellConfig;
  tint: RoseTintRgb;
  font?: SkFont;
  layoutX: SharedValue<number[]>;
  layoutY: SharedValue<number[]>;
  layoutScale: SharedValue<number[]>;
  retainedLabelRotation?: SharedValue<number>;
  tintFlashPreset: SharedValue<number[]>;
  tintFlashUntil: SharedValue<number[]>;
  clock: SharedValue<number>;
  labelFillColor?: string;
  labelStrokeColor?: string;
  interactionActive: SharedValue<number>;
  openness: SharedValue<number[]>;
  spin: SharedValue<number[]>;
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
      layoutScaleMin={layoutScale}
      layoutScaleMax={layoutScale}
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
      layoutScaleMin={layoutScale}
      layoutScaleMax={layoutScale}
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

type SingleLilyGestureProps = {
  centerX: number;
  centerY: number;
  size: number;
  onTap: () => void;
};

function SingleLilyGesture({
  centerX,
  centerY,
  size,
  onTap,
}: SingleLilyGestureProps) {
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

export function SwampMatchLilyLayer({
  words,
  englishWords,
  roseCenters,
  bellSizes,
  capturedEnglish,
  matchedIndices,
  exitTargetsSv,
  onLilyTap,
  dropParticles,
  zIndex = 4,
}: SwampMatchLilyLayerProps) {
  const { images } = useSwampThemeAssetsContext();
  const { screenWidth, screenHeight } = useExerciseLayout();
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

  const count = words.length;

  const layoutX = useSharedValue<number[]>(roseCenters.map(r => r.x));
  const layoutY = useSharedValue<number[]>(roseCenters.map(r => r.y));
  const layoutScale = useSharedValue<number[]>(words.map(() => 1));
  const openness = useSharedValue<number[]>(words.map(() => 1));
  const spin = useSharedValue<number[]>(words.map(() => 0));
  const tintFlashPreset = useSharedValue<number[]>([]);
  const tintFlashUntil = useSharedValue<number[]>([]);
  const retainedLabelRotation = useSharedValue(0);
  const interactionActive = useSharedValue(0);

  useEffect(() => {
    layoutX.value = roseCenters.map(r => r.x);
    layoutY.value = roseCenters.map(r => r.y);
    layoutScale.value = words.map(() => 1);
    openness.value = words.map(() => 1);
  }, [words, roseCenters, layoutX, layoutY, layoutScale, openness]);

  useEffect(() => {
    tintFlashPreset.value = words.map(() => -1);
    tintFlashUntil.value = words.map(() => 0);
  }, [words, tintFlashPreset, tintFlashUntil]);

  const exitStartsX = useSharedValue<number[]>([]);
  const exitStartsY = useSharedValue<number[]>([]);
  const exitEndsX = useSharedValue<number[]>([]);
  const exitEndsY = useSharedValue<number[]>([]);
  const exitProgress = useSharedValue(0);

  useAnimatedReaction(
    () => exitTargetsSv.value,
    (targets, prevTargets) => {
      if (targets == null || prevTargets === targets) {
        return;
      }
      const xs = layoutX.value;
      const ys = layoutY.value;
      const startXs = [...exitStartsX.value];
      const startYs = [...exitStartsY.value];
      const endXs = [...exitEndsX.value];
      const endYs = [...exitEndsY.value];
      let changed = false;
      for (let i = 0; i < xs.length; i++) {
        const target = targets[i];
        if (target == null) {
          continue;
        }
        startXs[i] = xs[i] ?? 0;
        startYs[i] = ys[i] ?? 0;
        endXs[i] = target.tx;
        endYs[i] = target.ty;
        changed = true;
      }
      if (!changed) {
        return;
      }
      exitStartsX.value = startXs;
      exitStartsY.value = startYs;
      exitEndsX.value = endXs;
      exitEndsY.value = endYs;
      if (exitProgress.value >= 1) {
        exitProgress.value = 0;
      }
      exitProgress.value = withTiming(
        1,
        {
          duration: ROSE_EXIT_DURATION_MS,
          easing: Easing.in(Easing.cubic),
        },
        finished => {
          'worklet';
          if (finished) {
            exitStartsX.value = [];
            exitStartsY.value = [];
            exitEndsX.value = [];
            exitEndsY.value = [];
            exitProgress.value = 0;
          }
        },
      );
    },
    [exitTargetsSv],
  );

  useAnimatedReaction(
    () => exitProgress.value,
    progress => {
      if (progress <= 0) {
        return;
      }
      const startXs = exitStartsX.value;
      const startYs = exitStartsY.value;
      const endXs = exitEndsX.value;
      const endYs = exitEndsY.value;
      if (startXs.length === 0 || endXs.length === 0) {
        return;
      }
      const xs = [...layoutX.value];
      const ys = [...layoutY.value];
      for (let i = 0; i < xs.length; i++) {
        const sx = startXs[i];
        const sy = startYs[i];
        const ex = endXs[i];
        const ey = endYs[i];
        if (sx == null || sy == null || ex == null || ey == null) {
          continue;
        }
        xs[i] = sx + (ex - sx) * progress;
        ys[i] = sy + (ey - sy) * progress;
      }
      layoutX.value = xs;
      layoutY.value = ys;
    },
    [exitProgress],
  );

  const stemPlans = useMemo(
    () =>
      planSentenceRowStems({
        roundPos: 0,
        screenWidth,
        screenHeight,
        slotCenters: roseCenters,
      }),
    [screenWidth, screenHeight, roseCenters],
  );

  const cellConfigs = useMemo(
    () =>
      words.map((word, index) =>
        toFlowerCellConfig(word, index, bellSizes[index] ?? 60),
      ),
    [words, bellSizes],
  );

  const lilyTints = useMemo(
    () => stemPlans.map(bush => bush.tint),
    [stemPlans],
  );

  const labelColors = useMemo(
    () => lilyTints.map(tint => rollRoseLabelColors(tint)),
    [lilyTints],
  );

  const bodyFont = useMemo(() => {
    const maxBellSize = Math.max(...bellSizes, 60);
    const fontFamily = Platform.select({
      ios: 'Helvetica',
      default: 'sans-serif',
    });
    return matchFont({
      fontFamily,
      fontSize: ROSE_LABEL_FONT_SIZE * computeWordSpriteFontScale(maxBellSize),
      fontWeight: '500',
    });
  }, [bellSizes]);

  const onLilyTapRef = useRef(onLilyTap);
  onLilyTapRef.current = onLilyTap;
  const wordsRef = useRef(words);
  wordsRef.current = words;
  const englishWordsRef = useRef(englishWords);
  englishWordsRef.current = englishWords;
  const capturedEnglishRef = useRef(capturedEnglish);
  capturedEnglishRef.current = capturedEnglish;
  const matchedIndicesRef = useRef(matchedIndices);
  matchedIndicesRef.current = matchedIndices;

  const fireLilyTap = useCallback(
    (index: number) => {
      if (matchedIndicesRef.current.includes(index)) {
        return;
      }
      const captured = capturedEnglishRef.current;
      const matchingEnglish = englishWordsRef.current[index] ?? '';
      const outcome: SwampMatchLilyTapOutcome =
        captured == null
          ? 'neutral'
          : captured === matchingEnglish
          ? 'correct'
          : 'wrong';
      const preset =
        outcome === 'correct'
          ? WORD_SPRITE_TINT_PRESET_INDEX.success
          : outcome === 'wrong'
          ? WORD_SPRITE_TINT_PRESET_INDEX.error
          : WORD_SPRITE_TINT_PRESET_INDEX.primary;
      runOnUI(() => {
        'worklet';
        triggerWordSpriteTintFlash(
          index,
          preset,
          tintFlashPreset,
          tintFlashUntil,
          clock,
        );
      })();
      onLilyTapRef.current(index, outcome);
    },
    [tintFlashPreset, tintFlashUntil, clock],
  );

  if (screenWidth === 0 || screenHeight === 0 || count === 0) {
    return null;
  }

  return (
    <View style={[styles.container, { zIndex }]} pointerEvents="box-none">
      <Canvas style={styles.canvas} pointerEvents="none">
        {cellConfigs.map((config, index) => (
          <SlotLilyLeaf
            key={`${config.key}-leaf`}
            config={config}
            tint={lilyTints[index] ?? [1, 0.28, 0.2]}
            layoutX={layoutX}
            layoutY={layoutY}
            layoutScale={layoutScale}
            tintFlashPreset={tintFlashPreset}
            tintFlashUntil={tintFlashUntil}
            clock={clock}
            interactionActive={interactionActive}
            openness={openness}
            spin={spin}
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
            tint={lilyTints[index] ?? [1, 0.28, 0.2]}
            layoutX={layoutX}
            layoutY={layoutY}
            layoutScale={layoutScale}
            tintFlashPreset={tintFlashPreset}
            tintFlashUntil={tintFlashUntil}
            clock={clock}
            interactionActive={interactionActive}
            openness={openness}
            spin={spin}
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
              layoutX={layoutX}
              layoutY={layoutY}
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
      {roseCenters.map((center, index) => {
        if (matchedIndices.includes(index)) {
          return null;
        }
        const size = (bellSizes[index] ?? 60) * 1.3;
        return (
          <SingleLilyGesture
            key={`gesture-${index}`}
            centerX={center.x}
            centerY={center.y}
            size={size}
            onTap={() => fireLilyTap(index)}
          />
        );
      })}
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
    overflow: 'visible',
  },
  canvas: {
    position: 'absolute',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
  },
});
