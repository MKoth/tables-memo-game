import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { spanishPresentTable2Plural } from '../../../../data/tableData';
import { SwampThemeScenery } from './scenery';
import {
  ExerciseClockProvider,
  ExerciseRuntimeProvider,
  TABLE_EXERCISE_STORE_CONFIG,
  useExerciseStore,
} from '../../core';
import { ExerciseShell } from '../../shared';
import { ExerciseCornerControls } from '../../ui';
import { SwampLilyWordSpriteTableLayer } from './carrier/SwampLilyWordSpriteTableLayer';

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
        <View style={styles.container}>
          <SwampThemeScenery algaeLayerGeneration={algaeLayerGeneration} />
          <View style={styles.wordSpriteLayer} pointerEvents="box-none">
            <SwampLilyWordSpriteTableLayer
              table={table}
              interactive={!tutorialActive}
            />
          </View>
          <ExerciseCornerControls />
        </View>
      </ExerciseClockProvider>
    </ExerciseRuntimeProvider>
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
