import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { getTableBodyWords, spanishPresentTable2Plural } from '../../../../data/tableData';
import { SwampThemeSceneryLayer } from './scenery/SwampThemeScenery';
import {
  ExerciseClockProvider,
  ExerciseRuntimeProvider,
  WORD_TRANSFORMATION_STORE_CONFIG,
  useExerciseClock,
  useExerciseLayout,
  useExerciseRuntime,
} from '../../core';
import { ExerciseShell } from '../../shared';
import { CaptureOverlay, ExerciseCornerControls, TransformationInstructionBar } from '../../ui';
import { SwampLilyWordSpriteTableLayer } from './carrier/SwampLilyWordSpriteTableLayer';
import { useDropParticles } from './scenery/useDropParticles';
import type { GoldfishRoamerController } from './roamer/GoldfishRoamerLayer';
import { useSwampRoamerEscapeCoordinator } from './roamer/escape/useSwampRoamerEscapeCoordinator';
import { SwampTransformationActorsCanvas } from './wordTransformation/components/SwampTransformationActorsCanvas';
import { useWordTransformationGame } from '../../wordTransformation/hooks/useWordTransformationGame';
import type { WordTransformationSceneState } from '../../wordTransformation/scene/sceneStateTypes';
import {
  TRANSFORMATION_VARIANT_ROW_Y_RATIO,
  TRANSFORMATION_WORD_ROW_Y_RATIO,
} from '../../core/layout/exerciseLayout';

const WORD_SPRITE_LAYER_Z = 5;
const BUBBLE_LAYER_Z = 15;
const ALGAE_LAYER_REMOUNT_DELAY_MS = 0;

function SwampWordTransformationContent() {
  const table = spanishPresentTable2Plural;
  const words = useMemo(() => getTableBodyWords(table), [table]);
  const [algaeLayerGeneration, setAlgaeLayerGeneration] = useState(0);

  useEffect(() => {
    const timeout = setTimeout(
      () => setAlgaeLayerGeneration(generation => generation + 1),
      ALGAE_LAYER_REMOUNT_DELAY_MS,
    );

    return () => clearTimeout(timeout);
  }, []);

  return (
    <ExerciseRuntimeProvider>
      <ExerciseClockProvider>
        <SwampWordTransformationScene
          table={table}
          words={words}
          algaeLayerGeneration={algaeLayerGeneration}
        />
      </ExerciseClockProvider>
    </ExerciseRuntimeProvider>
  );
}

function SwampWordTransformationScene({
  table,
  words,
  algaeLayerGeneration,
}: {
  table: typeof spanishPresentTable2Plural;
  words: string[];
  algaeLayerGeneration: number;
}) {
  const { width, height } = useWindowDimensions();
  const clock = useExerciseClock();
  const { wordSpriteBridge } = useExerciseRuntime();
  const { spriteRect, roamerRect } = useExerciseLayout();
  const dropParticles = useDropParticles({
    screenBounds: { width, height },
    clock,
  });

  const roamerControllerRef = useRef<GoldfishRoamerController | null>(null);
  const handleSequenceSolved = useSwampRoamerEscapeCoordinator({
    roamerControllerRef,
    spriteBridge: wordSpriteBridge,
    spriteRect,
  });

  const sceneStateSv = useSharedValue<WordTransformationSceneState>({
    wordOrbsVisible: true,
    lettersInteractive: true,
    letters: [],
    insertAnimation: null,
    variantPicker: {
      visible: false,
      interactive: false,
      items: [],
    },
  });

  const game = useWordTransformationGame({
    table,
    roamerRect,
    onSequenceSolved: handleSequenceSolved,
    sceneStateSv,
  });

  const instructionCenterY =
    roamerRect.y +
    roamerRect.h *
      ((TRANSFORMATION_WORD_ROW_Y_RATIO + TRANSFORMATION_VARIANT_ROW_Y_RATIO) * 0.5);

  return (
    <View style={styles.container}>
      <SwampThemeSceneryLayer
        algaeLayerGeneration={algaeLayerGeneration}
        particles={dropParticles}
        goldfishWords={words}
        goldfishInteractive={false}
        goldfishControllerRef={roamerControllerRef}
        goldfishBubbleCaptureEnabled={false}
      />
      <CaptureOverlay />
      <View style={styles.wordSpriteLayer} pointerEvents="box-none">
        <SwampLilyWordSpriteTableLayer
          table={table}
          interactive
          highlightedCellIndex={game.highlightedCellIndex}
          extraRevealedBodyIndices={game.revealedCellIndices}
          dropParticles={dropParticles}
        />
      </View>
      <View style={styles.bubbleLayer} pointerEvents="box-none">
        <SwampTransformationActorsCanvas
          sceneStateSv={sceneStateSv}
          variantPickerItems={game.variantPickerItems}
          onLetterPress={game.handleLetterPress}
          onVariantSelect={game.handleVariantPress}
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

export function SwampThemeTableWordTransformationExercise() {
  return (
    <ExerciseShell storeConfig={WORD_TRANSFORMATION_STORE_CONFIG}>
      <SwampWordTransformationContent />
    </ExerciseShell>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  wordSpriteLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    zIndex: WORD_SPRITE_LAYER_Z,
  },
  bubbleLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    zIndex: BUBBLE_LAYER_Z,
  },
});
