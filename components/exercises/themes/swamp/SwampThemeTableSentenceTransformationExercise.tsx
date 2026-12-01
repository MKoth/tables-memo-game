import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { getTableBodyWords, spanishPresentTable2Plural } from '../../../../data/tableData';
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
import { useSentenceTransformationGame } from '../../sentenceTransformation/hooks/useSentenceTransformationGame';
import {
  blankSlotCenter,
  computeLetterLayout,
  TRANSFORMATION_VARIANT_ROW_Y_RATIO,
  TRANSFORMATION_WORD_ROW_Y_RATIO,
} from '../../core/layout/exerciseLayout';
import { useSwampSentenceTransformationScene } from './exercises/sentenceTransformation/scene/useSwampSentenceTransformationScene';
import {
  SwampLilyWordSpriteSentenceRowLayer,
  type SwampSentenceRowTapController,
} from './exercises/sentenceTransformation/components/SwampLilyWordSpriteSentenceRowLayer';
import { SwampTransformationRoundResolutionBubble } from './exercises/sentenceTransformation/components/SwampTransformationRoundResolutionBubble';
import { SwampTransformationActorsCanvas } from './wordTransformation/components/SwampTransformationActorsCanvas';
import { computeMergeOrbDiameter } from './exercises/sentenceTransformation/components/computeSwampMergeDiameter';

const ROW_ZONE_FRACTION = 0.5;
const ROW_SIZE_SCALE = 1.5;
const ROW_LINE_HEIGHT_RATIO = 0.75;

const SCENERY_Z = 1;
const SENTENCE_ROW_LAYER_Z = 5;
const ORB_LAYER_Z = 15;
const RESOLUTION_LAYER_Z = 16;

const ALGAE_LAYER_REMOUNT_DELAY_MS = 0;

function computeSwampMergeDiameter(
  wordLength: number,
  zoneWidth: number,
  zoneHeight: number,
): number {
  return computeMergeOrbDiameter(wordLength, zoneWidth, zoneHeight);
}

function SwampSentenceTransformationContent() {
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
  const isLandscape = orientation === 'landscapeLeft' || orientation === 'landscapeRight';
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
        ? { x: screenWidth * ROW_ZONE_FRACTION, y: 0, w: screenWidth * (1 - ROW_ZONE_FRACTION), h: screenHeight }
        : { x: 0, y: 0, w: screenWidth, h: screenHeight * ROW_ZONE_FRACTION },
    [screenWidth, screenHeight, isLandscape],
  );
  const orbRect = useMemo<ZoneRect>(
    () =>
      isLandscape
        ? { x: 0, y: 0, w: screenWidth * ROW_ZONE_FRACTION, h: screenHeight }
        : { x: 0, y: screenHeight * ROW_ZONE_FRACTION, w: screenWidth, h: screenHeight * (1 - ROW_ZONE_FRACTION) },
    [screenWidth, screenHeight, isLandscape],
  );

  const rowSizeScale = isLandscape ? 1.2 : ROW_SIZE_SCALE;
  const rowLineHeightRatio = isLandscape ? 0.6 : ROW_LINE_HEIGHT_RATIO;

  const roamerControllerRef = useRef<GoldfishRoamerController | null>(null);

  const game = useSentenceTransformationGame({
    table,
    orientation,
    screenWidth,
    screenHeight,
    roamerRect: orbRect,
    spriteRect: rowRect,
    rowSizeScale,
    rowLineHeightRatio,
  });

  const sceneStateSv = useSwampSentenceTransformationScene(game, orbRect);
  const rowTapControllerRef = useRef<SwampSentenceRowTapController | null>(null);

  const handleNeutralTap = useCallback((x: number, y: number) => {
    rowTapControllerRef.current?.handleTap(x, y);
  }, []);

  const handleTokenTap = useCallback(() => {}, []);

  const mergeGeometry = useMemo(() => {
    if (game.mergeWord == null || game.mergeWord.length === 0) {
      return null;
    }
    const layout = computeLetterLayout(orbRect, game.mergeWord.length);
    const first = layout.centers[0] ?? orbRect.x + orbRect.w * 0.5;
    const last = layout.centers[layout.centers.length - 1] ?? first;
    const blank = blankSlotCenter(
      game.displaySlots,
      rowRect,
      orbRect,
      game.mergeWord,
      game.roundPos,
      rowSizeScale,
      rowLineHeightRatio,
    );
    return {
      centerX: (first + last) * 0.5,
      centerY: layout.rowY,
      diameter:
        blank?.footprintDiameter ??
        computeSwampMergeDiameter(game.mergeWord.length, orbRect.w, orbRect.h),
    };
  }, [game.mergeWord, game.displaySlots, game.roundPos, orbRect, rowRect, rowSizeScale, rowLineHeightRatio]);

  const instructionCenterY =
    orbRect.y +
    orbRect.h *
      ((TRANSFORMATION_WORD_ROW_Y_RATIO + TRANSFORMATION_VARIANT_ROW_Y_RATIO) * 0.5);

  const fullScreenRect = useMemo<ZoneRect>(
    () => ({ x: 0, y: 0, w: screenWidth, h: screenHeight }),
    [screenWidth, screenHeight],
  );

  return (
    <View style={styles.container}>
      <View style={[styles.fullLayer, { zIndex: SCENERY_Z }]} pointerEvents="none">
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
      <View style={[styles.fullLayer, { zIndex: SENTENCE_ROW_LAYER_Z }]} pointerEvents="box-none">
        <SwampLilyWordSpriteSentenceRowLayer
          displaySlots={game.displaySlots}
          conjugatedForm={game.conjugatedForm}
          roundPos={game.roundPos}
          roundPhase={game.roundPhase}
          motionPaths={game.motionPaths}
          blankSlotIndex={game.blankSlotIndex}
          blankExiting={game.blankExiting}
          poppingSlotIndex={game.poppingSlotIndex}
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
      <View style={[styles.fullLayer, { zIndex: ORB_LAYER_Z }]} pointerEvents="box-none">
        <SwampTransformationActorsCanvas
          sceneStateSv={sceneStateSv}
          variantPickerItems={game.variantPickerItems}
          onLetterPress={game.handleLetterPress}
          onVariantSelect={game.handleVariantPress}
          onNeutralTap={handleNeutralTap}
        />
      </View>
      <View style={[styles.fullLayer, { zIndex: RESOLUTION_LAYER_Z }]} pointerEvents="box-none">
        <SwampTransformationRoundResolutionBubble
          orb={game.resolutionOrb}
          roundPhase={game.roundPhase}
          translation={game.bubbleTranslation}
          onMaterializeComplete={game.handleMaterializeComplete}
          onResolveComplete={game.handleResolveComplete}
          onPopComplete={game.handlePopComplete}
          mergeWord={game.mergeWord}
          mergeCenterX={mergeGeometry?.centerX}
          mergeCenterY={mergeGeometry?.centerY}
          mergeDiameter={mergeGeometry?.diameter}
          onMergeComplete={game.handleMergeComplete}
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

function SwampSentenceTransformationWithProviders() {
  return (
    <ExerciseRuntimeProvider>
      <ExerciseClockProvider>
        <SwampSentenceTransformationContent />
      </ExerciseClockProvider>
    </ExerciseRuntimeProvider>
  );
}

export function SwampThemeTableSentenceTransformationExercise() {
  return (
    <ExerciseShell storeConfig={WORD_TRANSFORMATION_STORE_CONFIG}>
      <SwampSentenceTransformationWithProviders />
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
