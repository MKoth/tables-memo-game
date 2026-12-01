import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { animalsWordList } from '../../../../data/wordsData';
import { SwampThemeSceneryLayer } from './scenery/SwampThemeScenery';
import {
  ExerciseClockProvider,
  ExerciseRuntimeProvider,
  WORD_LEARNING_STORE_CONFIG,
  useExerciseClock,
  useExerciseLayout,
  type ZoneRect,
} from '../../core';
import { useDropParticles } from './scenery/useDropParticles';
import type { GoldfishRoamerController } from './roamer/GoldfishRoamerLayer';
import { ExerciseShell } from '../../shared';
import { ExerciseCornerControls } from '../../ui';
import { useTranslationChoiceGame } from '../../wordLearning/translationChoice/hooks/useTranslationChoiceGame';
import { SwampTransformationWordBubbles } from './wordTransformation/components/SwampTransformationWordBubbles';
import { SwampTranslationChoiceOptionLayer } from './exercises/wordLearning/translationChoice/components/SwampTranslationChoiceOptionLayer';

const WORD_ZONE_FRACTION = 0.5;

const SCENERY_Z = 1;
const ENGLISH_WORD_LAYER_Z = 5;
const SPANISH_WORD_LAYER_Z = 6;
const OPTION_LAYER_Z = 10;

const ALGAE_LAYER_REMOUNT_DELAY_MS = 0;

function SwampTranslationChoiceContent() {
  const wordList = animalsWordList;
  const words = useMemo(() => {
    const all = wordList.words.map(entry => entry.english);
    const count = 5 + Math.floor(Math.random() * 3);
    const shuffled = [...all];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
    }
    return shuffled.slice(0, Math.min(count, shuffled.length));
  }, [wordList]);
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

  const wordRect = useMemo<ZoneRect>(
    () =>
      isLandscape
        ? {
            x: screenWidth * WORD_ZONE_FRACTION,
            y: 0,
            w: screenWidth * (1 - WORD_ZONE_FRACTION),
            h: screenHeight,
          }
        : { x: 0, y: 0, w: screenWidth, h: screenHeight * WORD_ZONE_FRACTION },
    [screenWidth, screenHeight, isLandscape],
  );
  const orbRect = useMemo<ZoneRect>(
    () =>
      isLandscape
        ? { x: 0, y: 0, w: screenWidth * WORD_ZONE_FRACTION, h: screenHeight }
        : {
            x: 0,
            y: screenHeight * WORD_ZONE_FRACTION,
            w: screenWidth,
            h: screenHeight * (1 - WORD_ZONE_FRACTION),
          },
    [screenWidth, screenHeight, isLandscape],
  );

  const roamerControllerRef = useRef<GoldfishRoamerController | null>(null);

  const game = useTranslationChoiceGame({
    wordList,
    orientation,
    screenWidth,
    screenHeight,
    roamerRect: orbRect,
    spriteRect: wordRect,
  });

  const handleLetterPress = useCallback(() => {}, []);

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
      <View
        style={[styles.fullLayer, { zIndex: ENGLISH_WORD_LAYER_Z }]}
        pointerEvents="box-none"
      >
        <SwampTransformationWordBubbles
          letters={game.englishLetters}
          interactive={false}
          onLetterPress={handleLetterPress}
          zoneRect={wordRect}
        />
      </View>
      <View
        style={[styles.fullLayer, { zIndex: SPANISH_WORD_LAYER_Z }]}
        pointerEvents="box-none"
      >
        <SwampTransformationWordBubbles
          letters={game.spanishLetters}
          interactive={false}
          onLetterPress={handleLetterPress}
          zoneRect={wordRect}
        />
      </View>
      <View
        style={[styles.fullLayer, { zIndex: OPTION_LAYER_Z }]}
        pointerEvents="box-none"
      >
        <SwampTranslationChoiceOptionLayer
          options={game.options}
          optionMotionPaths={game.optionMotionPaths}
          roundPhase={game.roundPhase}
          roundPos={game.roundPos}
          correctOptionIndex={game.correctOptionIndex}
          onOptionTap={game.handleOptionTap}
          roamerRect={orbRect}
          dropParticles={dropParticles}
        />
      </View>
      <ExerciseCornerControls helpVisible={false} />
    </View>
  );
}

function SwampTranslationChoiceWithProviders() {
  return (
    <ExerciseRuntimeProvider>
      <ExerciseClockProvider>
        <SwampTranslationChoiceContent />
      </ExerciseClockProvider>
    </ExerciseRuntimeProvider>
  );
}

export function SwampThemeTableTranslationChoiceExercise() {
  return (
    <ExerciseShell storeConfig={WORD_LEARNING_STORE_CONFIG}>
      <SwampTranslationChoiceWithProviders />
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
