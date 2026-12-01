import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';
import { allWordLists } from '../../../../data/wordsData';
import { SwampThemeSceneryLayer } from './scenery/SwampThemeScenery';
import {
  ExerciseClockProvider,
  ExerciseRuntimeProvider,
  WORD_LEARNING_STORE_CONFIG,
  useExerciseClock,
  useExerciseLayout,
  useExerciseRuntime,
  type ZoneRect,
} from '../../core';
import { useDropParticles } from './scenery/useDropParticles';
import type { GoldfishRoamerController } from './roamer/GoldfishRoamerLayer';
import { BUBBLE_DIAMETER_RATIO } from './roamer/RoamerSwimZone/types';
import { ExerciseShell } from '../../shared';
import { CaptureOverlay, ExerciseCornerControls } from '../../ui';
import { sampleMatchSession } from '../../wordLearning/translationMatch/domain/sampleMatchSession';
import {
  createMatchSessionController,
  type MatchSessionController,
} from '../../wordLearning/translationMatch/domain/matchSessionController';
import { planFlowerGardenMatchRoseLayout } from '../flower-garden/exercises/wordLearning/translationMatch/components/planFlowerGardenMatchRoseLayout';
import { TINT_FLASH_MS } from '../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/config/flowerTableLayerConfig';
import {
  SwampMatchLilyLayer,
  type SwampMatchLilyTapOutcome,
} from './exercises/wordLearning/translationMatch/components/SwampMatchLilyLayer';

const MATCH_LILY_Z = 4;
const LILY_SIZE_SCALE = 1.2;
const LILY_MAX_BELL_SIZE = 110;

const SCENERY_Z = 1;

const ALGAE_LAYER_REMOUNT_DELAY_MS = 0;

function closestOffscreenTarget(
  x: number,
  y: number,
  width: number,
  height: number,
): { tx: number; ty: number } {
  const margin = 200;
  const distLeft = x;
  const distRight = width - x;
  const distTop = y;
  const distBottom = height - y;
  const min = Math.min(distLeft, distRight, distTop, distBottom);
  if (min === distLeft) {
    return { tx: -margin, ty: y };
  }
  if (min === distRight) {
    return { tx: width + margin, ty: y };
  }
  if (min === distTop) {
    return { tx: x, ty: -margin };
  }
  return { tx: x, ty: height + margin };
}

function useMatchSessionController(): MatchSessionController {
  const ctrlRef = useRef<MatchSessionController | null>(null);

  if (ctrlRef.current == null) {
    ctrlRef.current = createMatchSessionController({ pairCount: 8 });
  }

  useEffect(() => {
    const ctrl = ctrlRef.current;
    return () => {
      ctrl?.dispose();
    };
  }, []);

  return ctrlRef.current;
}

function SwampTranslationMatchContent({
  sessionController,
  exitTargetsSv,
}: {
  sessionController: MatchSessionController;
  exitTargetsSv: SharedValue<Record<number, { tx: number; ty: number }>>;
}) {
  const { width, height } = useWindowDimensions();
  const clock = useExerciseClock();
  const { screenWidth, screenHeight } = useExerciseLayout();
  const { captureBridge } = useExerciseRuntime();
  const capturedWord = captureBridge?.capturedWord ?? null;
  const [capturedEnglish, setCapturedEnglish] = useState<string | null>(null);
  const [matchedIndices, setMatchedIndices] = useState<number[]>([]);

  const entries = useMemo(() => sampleMatchSession(allWordLists), []);
  const englishWords = useMemo(() => entries.map(e => e.english), [entries]);
  const spanishWords = useMemo(() => entries.map(e => e.spanish), [entries]);

  const roamerControllerRef = useRef<GoldfishRoamerController | null>(null);
  const exitTimersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(
    new Map(),
  );

  useEffect(
    () => () => {
      exitTimersRef.current.forEach(timer => clearTimeout(timer));
      exitTimersRef.current.clear();
    },
    [],
  );

  useEffect(() => {
    if (capturedWord != null) {
      const fishIndex =
        roamerControllerRef.current?.getFishIndexForWord(capturedWord) ?? -1;
      sessionController.captureRoamer(fishIndex, capturedWord);
      setCapturedEnglish(capturedWord);
    } else {
      sessionController.release();
      setCapturedEnglish(null);
    }
  }, [capturedWord, sessionController]);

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

  const rosePlan = useMemo(
    () =>
      planFlowerGardenMatchRoseLayout({
        count: spanishWords.length,
        screenWidth: width,
        screenHeight: height,
        orbCenterX: width * 0.5,
        orbCenterY: height * 0.5,
        orbRadius: Math.min(width, height) * BUBBLE_DIAMETER_RATIO * 0.5,
      }),
    [spanishWords.length, width, height],
  );

  const bellSizes = useMemo(
    () =>
      rosePlan.bellSizes.map(size =>
        Math.min(LILY_MAX_BELL_SIZE, size * LILY_SIZE_SCALE),
      ),
    [rosePlan.bellSizes],
  );

  const handleLilyTap = useCallback(
    (hitIdx: number, outcome: SwampMatchLilyTapOutcome) => {
      if (outcome === 'neutral') {
        return;
      }
      if (outcome === 'wrong') {
        sessionController.wrongMatch();
        return;
      }
      sessionController.correctMatch(hitIdx);
      sessionController.resolveComplete();
      const snapshot = sessionController.getSnapshot();
      setMatchedIndices(snapshot.matchedIndices);
      setCapturedEnglish(null);

      const center = rosePlan.roseCenters[hitIdx];
      roamerControllerRef.current?.dispatchEscapeTo(
        center?.x ?? width * 0.5,
        center?.y ?? height * 0.5,
        hitIdx,
      );

      const timer = setTimeout(() => {
        const target = closestOffscreenTarget(
          center?.x ?? width * 0.5,
          center?.y ?? height * 0.5,
          width,
          height,
        );
        const current = { ...exitTargetsSv.value };
        current[hitIdx] = target;
        exitTargetsSv.value = current;
        exitTimersRef.current.delete(hitIdx);
      }, TINT_FLASH_MS);
      exitTimersRef.current.set(hitIdx, timer);
    },
    [sessionController, rosePlan.roseCenters, exitTargetsSv, width, height],
  );

  const fullScreenRect = useMemo<ZoneRect>(
    () => ({ x: 0, y: 0, w: screenWidth, h: screenHeight }),
    [screenWidth, screenHeight],
  );

  return (
    <View style={styles.container}>
      <View
        style={[styles.fullLayer, { zIndex: SCENERY_Z }]}
        pointerEvents="box-none"
      >
        <SwampThemeSceneryLayer
          algaeLayerGeneration={algaeLayerGeneration}
          particles={dropParticles}
          goldfishWords={englishWords}
          goldfishInteractive={capturedEnglish == null}
          goldfishControllerRef={roamerControllerRef}
          goldfishSwimRect={fullScreenRect}
          evenDistribution
        />
      </View>
      <CaptureOverlay />
      <SwampMatchLilyLayer
        words={spanishWords}
        englishWords={englishWords}
        roseCenters={rosePlan.roseCenters}
        bellSizes={bellSizes}
        capturedEnglish={capturedEnglish}
        matchedIndices={matchedIndices}
        exitTargetsSv={exitTargetsSv}
        onLilyTap={handleLilyTap}
        dropParticles={dropParticles}
        zIndex={MATCH_LILY_Z}
      />
      <ExerciseCornerControls helpVisible={false} />
    </View>
  );
}

function SwampTranslationMatchWithProviders() {
  const sessionController = useMatchSessionController();
  const exitTargetsSv = useSharedValue<
    Record<number, { tx: number; ty: number }>
  >({});

  return (
    <ExerciseRuntimeProvider>
      <ExerciseClockProvider>
        <SwampTranslationMatchContent
          sessionController={sessionController}
          exitTargetsSv={exitTargetsSv}
        />
      </ExerciseClockProvider>
    </ExerciseRuntimeProvider>
  );
}

export function SwampThemeTableTranslationMatchExercise() {
  return (
    <ExerciseShell storeConfig={WORD_LEARNING_STORE_CONFIG}>
      <SwampTranslationMatchWithProviders />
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
