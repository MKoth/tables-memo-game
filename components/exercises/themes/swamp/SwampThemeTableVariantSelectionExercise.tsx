import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import {
  getTableBodyWords,
  spanishPresentTable2Plural,
} from '../../../../data/tableData';
import { SwampThemeSceneryLayer } from './scenery/SwampThemeScenery';
import {
  ExerciseClockProvider,
  ExerciseRuntimeProvider,
  WORD_TRANSFORMATION_STORE_CONFIG,
  useExerciseClock,
  useExerciseLayout,
  type ZoneRect,
} from '../../core';
import { useDropParticles } from './scenery/useDropParticles';
import type { GoldfishRoamerController } from './roamer/GoldfishRoamerLayer';
import { ExerciseShell } from '../../shared';
import { ExerciseCornerControls, TransformationInstructionBar } from '../../ui';
import { useVariantSelectionGame } from '../../variantSelection/hooks/useVariantSelectionGame';
import { ROUND_RESOLVE_FLY_DURATION_MS } from '../../variantSelection/domain/roundResolutionTiming';
import {
  TRANSFORMATION_VARIANT_ROW_Y_RATIO,
  TRANSFORMATION_WORD_ROW_Y_RATIO,
} from '../../core/layout/exerciseLayout';
import { TAP_MAX_DISTANCE_PX } from '../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/config/flowerTableLayerConfig';
import {
  SwampLilyWordSpriteSentenceRowLayer,
  type SwampSentenceRowTapController,
} from './exercises/sentenceTransformation/components/SwampLilyWordSpriteSentenceRowLayer';
import { SwampVariantOptionBubbleLayer } from './exercises/variantSelection/components/SwampVariantOptionBubbleLayer';

const ROW_ZONE_FRACTION = 0.5;
const ROW_SIZE_SCALE = 1.5;
const ROW_LINE_HEIGHT_RATIO = 0.75;

const SCENERY_Z = 1;
const ROW_TAP_Z = 4;
const SENTENCE_ROW_LAYER_Z = 5;
const OPTION_LAYER_Z = 10;

const ALGAE_LAYER_REMOUNT_DELAY_MS = 0;

type RowTapSurfaceProps = {
  onTap: (x: number, y: number) => void;
};

function RowTapSurface({ onTap }: RowTapSurfaceProps) {
  const tapGesture = useTapGesture({
    maxDistance: TAP_MAX_DISTANCE_PX,
    onDeactivate: event => {
      'worklet';
      scheduleOnRN(onTap, event.x, event.y);
    },
  });

  return (
    <GestureDetector gesture={tapGesture}>
      <View style={[styles.fullLayer, { zIndex: ROW_TAP_Z }]} />
    </GestureDetector>
  );
}

function SwampVariantSelectionContent() {
  const table = spanishPresentTable2Plural;
  const words = useMemo(() => {
    const all = getTableBodyWords(table);
    const count = 5 + Math.floor(Math.random() * 3);
    const shuffled = [...all];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
    }
    return shuffled.slice(0, Math.min(count, shuffled.length));
  }, [table]);
  const { width, height } = useWindowDimensions();
  const clock = useExerciseClock();
  const { orientation, screenWidth, screenHeight } = useExerciseLayout();
  const isLandscape =
    orientation === 'landscapeLeft' || orientation === 'landscapeRight';
  const dropParticles = useDropParticles({
    screenBounds: { width, height },
    clock,
  });
  const [algaeLayerGeneration, setAlgaeLayerGeneration] = useState(0);

  useEffect(() => {
    const timeout = setTimeout(
      () => setAlgaeLayerGeneration(generation => generation + 1),
      ALGAE_LAYER_REMOUNT_DELAY_MS,
    );

    return () => clearTimeout(timeout);
  }, []);

  const rowRect = useMemo<ZoneRect>(
    () =>
      isLandscape
        ? {
            x: screenWidth * ROW_ZONE_FRACTION,
            y: 0,
            w: screenWidth * (1 - ROW_ZONE_FRACTION),
            h: screenHeight,
          }
        : { x: 0, y: 0, w: screenWidth, h: screenHeight * ROW_ZONE_FRACTION },
    [screenWidth, screenHeight, isLandscape],
  );
  const orbRect = useMemo<ZoneRect>(
    () =>
      isLandscape
        ? { x: 0, y: 0, w: screenWidth * ROW_ZONE_FRACTION, h: screenHeight }
        : {
            x: 0,
            y: screenHeight * ROW_ZONE_FRACTION,
            w: screenWidth,
            h: screenHeight * (1 - ROW_ZONE_FRACTION),
          },
    [screenWidth, screenHeight, isLandscape],
  );

  const rowSizeScale = isLandscape ? 1.2 : ROW_SIZE_SCALE;
  const rowLineHeightRatio = isLandscape ? 0.6 : ROW_LINE_HEIGHT_RATIO;

  const roamerControllerRef = useRef<GoldfishRoamerController | null>(null);

  const game = useVariantSelectionGame({
    table,
    orientation,
    screenWidth,
    screenHeight,
    roamerRect: orbRect,
    spriteRect: rowRect,
    rowSizeScale,
    rowLineHeightRatio,
  });

  const rowTapControllerRef = useRef<SwampSentenceRowTapController | null>(
    null,
  );

  const handleRowTapJs = useCallback((x: number, y: number) => {
    rowTapControllerRef.current?.handleTap(x, y);
  }, []);

  const handleTokenTap = useCallback(() => {}, []);

  const instructionCenterY =
    orbRect.y +
    orbRect.h *
      ((TRANSFORMATION_WORD_ROW_Y_RATIO + TRANSFORMATION_VARIANT_ROW_Y_RATIO) *
        0.5);

  const fullScreenRect = useMemo<ZoneRect>(
    () => ({ x: 0, y: 0, w: screenWidth, h: screenHeight }),
    [screenWidth, screenHeight],
  );

  return (
    <View style={styles.container}>
      <View
        style={[styles.fullLayer, { zIndex: SCENERY_Z }]}
        pointerEvents="none"
      >
        <SwampThemeSceneryLayer
          algaeLayerGeneration={algaeLayerGeneration}
          particles={dropParticles}
          goldfishWords={words}
          goldfishInteractive={false}
          goldfishControllerRef={roamerControllerRef}
          goldfishBubbleCaptureEnabled={false}
          goldfishSwimRect={fullScreenRect}
          evenDistribution
        />
      </View>
      <RowTapSurface onTap={handleRowTapJs} />
      <View
        style={[styles.fullLayer, { zIndex: SENTENCE_ROW_LAYER_Z }]}
        pointerEvents="box-none"
      >
        <SwampLilyWordSpriteSentenceRowLayer
          displaySlots={game.displaySlots}
          conjugatedForm={game.conjugatedForm}
          roundPos={game.roundPos}
          roundPhase={game.roundPhase}
          motionPaths={game.motionPaths}
          blankSlotIndex={game.blankSlotIndex}
          blankExiting={game.blankExiting}
          blankExitDurationMs={ROUND_RESOLVE_FLY_DURATION_MS}
          poppingSlotIndex={null}
          onTokenTap={handleTokenTap}
          onRowEnterComplete={game.handleRowEnterComplete}
          onRowExitComplete={game.handleRowExitComplete}
          controllerRef={rowTapControllerRef}
          spriteRect={rowRect}
          roamerRect={orbRect}
          sizeScale={rowSizeScale}
          lineHeightRatio={rowLineHeightRatio}
          dropParticles={dropParticles}
        />
      </View>
      <View
        style={[styles.fullLayer, { zIndex: OPTION_LAYER_Z }]}
        pointerEvents="box-none"
      >
        <SwampVariantOptionBubbleLayer
          options={game.options}
          optionMotionPaths={game.optionMotionPaths}
          roundPhase={game.roundPhase}
          roundPos={game.roundPos}
          correctOptionIndex={game.correctOptionIndex}
          onOptionTap={game.handleOptionTap}
          roamerRect={orbRect}
          resolveTargetX={game.resolveFlight?.toCenterX}
          resolveTargetY={game.resolveFlight?.toCenterY}
          resolveExitX={game.resolveFlight?.toSpawnX}
          resolveExitY={game.resolveFlight?.toSpawnY}
          onResolveComplete={game.handleResolveComplete}
          onExitComplete={game.handleExitComplete}
          translation={game.translation}
        />
      </View>
      <TransformationInstructionBar
        message={game.instruction}
        centerY={instructionCenterY}
      />
      <ExerciseCornerControls helpVisible={false} />
    </View>
  );
}

function SwampVariantSelectionWithProviders() {
  return (
    <ExerciseRuntimeProvider>
      <ExerciseClockProvider>
        <SwampVariantSelectionContent />
      </ExerciseClockProvider>
    </ExerciseRuntimeProvider>
  );
}

export function SwampThemeTableVariantSelectionExercise() {
  return (
    <ExerciseShell storeConfig={WORD_TRANSFORMATION_STORE_CONFIG}>
      <SwampVariantSelectionWithProviders />
    </ExerciseShell>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  fullLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
});
