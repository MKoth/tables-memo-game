import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { Canvas, matchFont } from '@shopify/react-native-skia';
import { animalsWordList } from '../../../../data/wordsData';
import { SwampThemeSceneryLayer } from './scenery/SwampThemeScenery';
import {
  ExerciseClockProvider,
  ExerciseRuntimeProvider,
  WORD_LEARNING_STORE_CONFIG,
  useExerciseClock,
  useExerciseClockQuantized,
  useExerciseLayout,
  type ZoneRect,
} from '../../core';
import { useSwampThemeAssetsContext } from './core/providers/SwampThemeAssetsProvider';
import { useDropParticles } from './scenery/useDropParticles';
import type { GoldfishRoamerController } from './roamer/GoldfishRoamerLayer';
import { ExerciseShell } from '../../shared';
import { ExerciseCornerControls } from '../../ui';
import { useTranslationSpellingGame } from '../../wordLearning/translationSpelling/hooks/useTranslationSpellingGame';
import {
  computeLetterLayout,
  computePoolLetterLayout,
  TRANSFORMATION_WORD_ROW_Y_RATIO,
} from '../../core/layout/exerciseLayout';
import { BUBBLE_IDLE_CLOCK_FPS } from './roamer/bubbles/bubbleAnimPresets';
import { SwampLetterBubble } from './wordTransformation/components/SwampLetterBubble';

const WORD_ZONE_FRACTION = 0.5;
const SPANISH_ROW_Y_RATIO = 0.6;

const SCENERY_Z = 1;
const ENGLISH_WORD_LAYER_Z = 5;
const SPANISH_WORD_LAYER_Z = 6;
const POOL_LAYER_Z = 10;
const FLIGHT_LAYER_Z = 11;

const ALGAE_LAYER_REMOUNT_DELAY_MS = 0;

function SwampTranslationSpellingContent() {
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
  const bubbleClock = useExerciseClockQuantized(BUBBLE_IDLE_CLOCK_FPS);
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

  const game = useTranslationSpellingGame({
    wordList,
    orientation,
    roamerRect: orbRect,
    spriteRect: wordRect,
  });

  const { images } = useSwampThemeAssetsContext();
  const bubbleImages = useMemo(
    () => Object.values(images.bubbles),
    [images.bubbles],
  );

  const englishLayout = useMemo(() => {
    const count = game.englishLetters.length;
    if (count === 0) {
      return { diameter: 0, rowY: 0, centers: [] as number[] };
    }
    return computeLetterLayout(
      wordRect,
      count,
      TRANSFORMATION_WORD_ROW_Y_RATIO,
      {
        gapRatio: 0.12,
        minDiameter: 26,
      },
    );
  }, [wordRect, game.englishLetters.length]);

  const spanishLayout = useMemo(() => {
    const count = game.spanishLetters.length;
    if (count === 0) {
      return { diameter: 0, rowY: 0, centers: [] as number[] };
    }
    return computeLetterLayout(wordRect, count, SPANISH_ROW_Y_RATIO, {
      gapRatio: 0.12,
      minDiameter: 26,
    });
  }, [wordRect, game.spanishLetters.length]);

  const poolLayout = useMemo(() => {
    const count = game.poolLetters.length;
    if (count === 0) {
      return {
        diameter: 0,
        positions: [] as Array<{ centerX: number; centerY: number }>,
      };
    }
    return computePoolLetterLayout(orbRect, count);
  }, [orbRect, game.poolLetters.length]);

  const fontFamily = Platform.select({
    ios: 'Helvetica',
    default: 'sans-serif',
  });
  const wordFont = useMemo(
    () =>
      matchFont({
        fontFamily,
        fontSize: Math.max(16, englishLayout.diameter * 0.5),
        fontWeight: '700',
      }),
    [englishLayout.diameter, fontFamily],
  );
  const poolFont = useMemo(
    () =>
      matchFont({
        fontFamily,
        fontSize: Math.max(16, poolLayout.diameter * 0.5),
        fontWeight: '700',
      }),
    [poolLayout.diameter, fontFamily],
  );

  const flightImageIndex = useMemo(
    () =>
      game.activeFlight == null
        ? 0
        : Math.max(
            0,
            game.poolLetters.findIndex(
              letter => letter.id === game.activeFlight?.id,
            ),
          ),
    [game.activeFlight, game.poolLetters],
  );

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
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
          {game.englishLetters.map(letter => {
            const centerX = englishLayout.centers[letter.position] ?? 0;
            return (
              <SwampLetterBubble
                key={letter.key}
                char={letter.char}
                centerX={centerX}
                centerY={englishLayout.rowY}
                diameter={englishLayout.diameter}
                initialCenterX={letter.skipEnter ? centerX : undefined}
                initialCenterY={
                  letter.skipEnter ? englishLayout.rowY : undefined
                }
                initialDiameter={
                  letter.skipEnter ? englishLayout.diameter : undefined
                }
                skipEnter={letter.skipEnter}
                status={letter.popped ? 'popped' : 'idle'}
                popDelayMs={letter.popDelayMs}
                enterDelayMs={letter.enterDelayMs}
                image={bubbleImages[letter.position % bubbleImages.length]!}
                font={wordFont}
                clock={bubbleClock}
              />
            );
          })}
        </Canvas>
      </View>
      <View
        style={[styles.fullLayer, { zIndex: SPANISH_WORD_LAYER_Z }]}
        pointerEvents="box-none"
      >
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
          {game.spanishLetters
            .filter(letter => !letter.skipEnter)
            .map(letter => {
              const centerX = spanishLayout.centers[letter.position] ?? 0;
              return (
                <SwampLetterBubble
                  key={letter.key}
                  char={letter.char}
                  centerX={centerX}
                  centerY={spanishLayout.rowY}
                  diameter={spanishLayout.diameter}
                  initialCenterX={letter.skipEnter ? centerX : undefined}
                  initialCenterY={
                    letter.skipEnter ? spanishLayout.rowY : undefined
                  }
                  initialDiameter={
                    letter.skipEnter ? spanishLayout.diameter : undefined
                  }
                  skipEnter={letter.skipEnter}
                  status={letter.popped ? 'popped' : 'idle'}
                  popDelayMs={letter.popDelayMs}
                  enterDelayMs={letter.enterDelayMs}
                  image={bubbleImages[letter.position % bubbleImages.length]!}
                  font={wordFont}
                  clock={bubbleClock}
                />
              );
            })}
        </Canvas>
      </View>
      <View
        style={[styles.fullLayer, { zIndex: POOL_LAYER_Z }]}
        pointerEvents="box-none"
      >
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
          {game.poolLetters.map((letter, index) => {
            if (letter.used || letter.popped) {
              return null;
            }
            const pos = poolLayout.positions[index];
            if (pos == null) {
              return null;
            }
            return (
              <SwampLetterBubble
                key={letter.id}
                char={letter.char}
                centerX={pos.centerX}
                centerY={pos.centerY}
                diameter={poolLayout.diameter}
                status={
                  letter.wrong ? 'wrong' : letter.popping ? 'popped' : 'idle'
                }
                popDelayMs={letter.popping ? letter.popDelayMs : undefined}
                enterDelayMs={letter.enterDelayMs}
                image={bubbleImages[index % bubbleImages.length]!}
                font={poolFont}
                clock={bubbleClock}
              />
            );
          })}
        </Canvas>
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {game.poolLetters.map((letter, index) => {
            if (letter.used || letter.popped || letter.popping) {
              return null;
            }
            const pos = poolLayout.positions[index];
            if (pos == null) {
              return null;
            }
            return (
              <Pressable
                key={letter.id}
                onPress={() => game.handleLetterTap(letter.id)}
                accessibilityRole="button"
                accessibilityLabel={`Pick ${letter.char}`}
                style={[
                  styles.hit,
                  {
                    left: pos.centerX - poolLayout.diameter * 0.5,
                    top: pos.centerY - poolLayout.diameter * 0.5,
                    width: poolLayout.diameter,
                    height: poolLayout.diameter,
                  },
                ]}
              />
            );
          })}
        </View>
      </View>
      {game.activeFlight != null && (
        <View
          style={[styles.fullLayer, { zIndex: FLIGHT_LAYER_Z }]}
          pointerEvents="none"
        >
          <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
            <SwampLetterBubble
              key={game.activeFlight.id}
              char={game.activeFlight.char}
              centerX={game.activeFlight.toCenterX}
              centerY={game.activeFlight.toCenterY}
              diameter={game.activeFlight.toDiameter}
              initialCenterX={game.activeFlight.fromCenterX}
              initialCenterY={game.activeFlight.fromCenterY}
              initialDiameter={game.activeFlight.fromDiameter}
              skipEnter
              moveDurationMs={game.activeFlight.flyDurationMs}
              status="idle"
              image={bubbleImages[flightImageIndex % bubbleImages.length]!}
              font={poolFont}
              clock={bubbleClock}
            />
          </Canvas>
        </View>
      )}
      <ExerciseCornerControls helpVisible={false} />
    </View>
  );
}

function SwampTranslationSpellingWithProviders() {
  return (
    <ExerciseRuntimeProvider>
      <ExerciseClockProvider>
        <SwampTranslationSpellingContent />
      </ExerciseClockProvider>
    </ExerciseRuntimeProvider>
  );
}

export function SwampThemeTableTranslationSpellingExercise() {
  return (
    <ExerciseShell storeConfig={WORD_LEARNING_STORE_CONFIG}>
      <SwampTranslationSpellingWithProviders />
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
  hit: {
    position: 'absolute',
    borderRadius: 999,
  },
});
