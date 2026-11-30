import React, { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { spanishPresentTable2Plural } from '../../../../data/tableData';
import { SwampThemeSceneryLayer } from './scenery/SwampThemeScenery';
import {
  ExerciseClockProvider,
  ExerciseRuntimeProvider,
  TABLE_EXERCISE_STORE_CONFIG,
  useExerciseClock,
  useExerciseStore,
} from '../../core';
import { ExerciseShell } from '../../shared';
import { ExerciseCornerControls } from '../../ui';
import { SwampLilyWordSpriteTableLayer } from './carrier/SwampLilyWordSpriteTableLayer';
import { useDropParticles } from './scenery/useDropParticles';

const WORD_SPRITE_LAYER_Z = 5;
const ALGAE_LAYER_REMOUNT_DELAY_MS = 0;

function SwampThemeExerciseContent() {
  const table = spanishPresentTable2Plural;
  const tutorialStep = useExerciseStore(state => state.tutorialStep);
  const tutorialActive = tutorialStep !== 'idle';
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
        <SwampThemeExerciseScene
          table={table}
          tutorialActive={tutorialActive}
          algaeLayerGeneration={algaeLayerGeneration}
        />
      </ExerciseClockProvider>
    </ExerciseRuntimeProvider>
  );
}

function SwampThemeExerciseScene({
  table,
  tutorialActive,
  algaeLayerGeneration,
}: {
  table: typeof spanishPresentTable2Plural;
  tutorialActive: boolean;
  algaeLayerGeneration: number;
}) {
  const { width, height } = useWindowDimensions();
  const clock = useExerciseClock();
  const dropParticles = useDropParticles({
    screenBounds: { width, height },
    clock,
  });

  return (
    <View style={styles.container}>
      <SwampThemeSceneryLayer
        algaeLayerGeneration={algaeLayerGeneration}
        particles={dropParticles}
        goldfishCount={table.body.flat().length}
      />
      <View style={styles.wordSpriteLayer} pointerEvents="box-none">
        <SwampLilyWordSpriteTableLayer
          table={table}
          interactive={!tutorialActive}
          dropParticles={dropParticles}
        />
      </View>
      <ExerciseCornerControls />
    </View>
  );
}

export function SwampThemeTableExercise() {
  return (
    <ExerciseShell storeConfig={TABLE_EXERCISE_STORE_CONFIG}>
      <SwampThemeExerciseContent />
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
});
