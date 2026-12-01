import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SkImage } from '@shopify/react-native-skia';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import type {
  ExerciseOrientation,
  ZoneRect,
} from '../../../../../core/layout/computeExerciseLayout';
import { GoldfishBubbleOverlay } from '../../capture/GoldfishBubbleOverlay';
import { RoamerCapturedFishCanvas } from '../../capture/RoamerCapturedFishCanvas';
import {
  BubblePhase,
  BurstIntent,
  useBubbleAnimation,
  type BurstIntentValue,
} from '../../bubbles/useBubbleAnimation';
import {
  useRoamerFishSimulation,
  type RoamerCaptureSharedState,
} from '../../simulation/useRoamerFishSimulation';
import { BUBBLE_DIAMETER_RATIO, type BubbleSelection } from '../types';
import {
  BUBBLE_BURST_DURATION_MS,
  BUBBLE_SWAP_DELAY_MS,
  BUBBLE_SWAP_FADE_MS,
} from '../../bubbles/bubbleAnimPresets';
import { useRoamerCaptureSharedState } from './useRoamerCaptureSharedState';
import { useRoamerEscapeFlow } from './useRoamerEscapeFlow';
import { useRoamerRuntimeBridge } from './useRoamerRuntimeBridge';
import type { RoamerImageKey } from '../../config/roamerFishSettings';
import { ROAMER_FISH_STATE_SWIMMING } from '../../config/roamerSimConfig';
import { swimDurationForSpeed } from '../../simulation/fishSimCommon';
import { releaseCapturedFishWorklet } from '../../capture/releaseFishToPool';

type UseRoamerCaptureFlowParams = {
  words: string[];
  width: number;
  height: number;
  roamerRect: ZoneRect;
  orientation: ExerciseOrientation;
  layoutKey: string;
  images: Record<RoamerImageKey, SkImage>;
  masks: Record<RoamerImageKey, SkImage>;
  bubbleImage: SkImage;
  /** When false, fish swim directly to wordSprite without bubble inflate/pop. */
  bubbleCaptureEnabled?: boolean;
  /** Override bubble travel target (defaults to roamer zone center). */
  bubbleTarget?: {
    centerX: number;
    centerY: number;
    diameter?: number;
  };
};

function randomBubbleRotations() {
  return {
    back: (Math.random() - 0.5) * (Math.PI / 9),
    front: (Math.random() - 0.5) * (Math.PI / 9),
  };
}

export function useRoamerCaptureFlow({
  words,
  width,
  height,
  roamerRect,
  orientation,
  layoutKey,
  images,
  masks,
  bubbleImage,
  bubbleCaptureEnabled = true,
  bubbleTarget,
}: UseRoamerCaptureFlowParams) {
  const [selection, setSelection] = useState<BubbleSelection | null>(null);
  const selectionRef = useRef<BubbleSelection | null>(null);
  selectionRef.current = selection;
  const pendingDirectCaptureRef = useRef<{
    word: string;
    fishIndex: number;
  } | null>(null);
  const [bubbleRotations, setBubbleRotations] = useState(randomBubbleRotations);
  const [escapeOverlayActive, setEscapeOverlayActive] = useState(false);
  const [poolHiddenFishIndex, setPoolHiddenFishIndex] = useState<number | null>(null);
  const transitionRafRef = useRef<number | null>(null);

  const shared = useRoamerCaptureSharedState(width);
  const {
    capturedFishIndexSv,
    sourceHiddenFishIndexSv,
    captureOriginXSv,
    captureOriginYSv,
    escapeActiveSv,
    escapeStageSv,
    escapeTargetXSv,
    escapeTargetYSv,
    offScreenTargetXSv,
    offScreenTargetYSv,
    escapeExitEdgeSv,
    escapeCompleteTriggeredSv,
    escapeOverlayDismissTriggeredSv,
    releaseRequestSv,
    releaseContextSv,
    eliminatedFishSv,
    eliminatedFishIndices,
    fishCountRef,
    onEscapeOverlayDismissRef,
    onEscapeCompleteRef,
  } = shared;

  const defaultTargetDiameter = Math.min(roamerRect.w, roamerRect.h) * BUBBLE_DIAMETER_RATIO;
  const defaultTargetCenterX = roamerRect.x + roamerRect.w * 0.5;
  const defaultTargetCenterY = roamerRect.y + roamerRect.h * 0.5;
  const targetDiameter = bubbleTarget?.diameter ?? defaultTargetDiameter;
  const targetCenterX = bubbleTarget?.centerX ?? defaultTargetCenterX;
  const targetCenterY = bubbleTarget?.centerY ?? defaultTargetCenterY;

  const bubbleConfig = useMemo(
    () => ({
      originX: selection?.originX ?? 0,
      originY: selection?.originY ?? 0,
      targetCenterX,
      targetCenterY,
      targetDiameter,
    }),
    [selection?.originX, selection?.originY, targetCenterX, targetCenterY, targetDiameter],
  );

  const cancelTransitionRaf = useCallback(() => {
    if (transitionRafRef.current != null) {
      cancelAnimationFrame(transitionRafRef.current);
      transitionRafRef.current = null;
    }
  }, []);

  const swapProgressSv = useSharedValue(0);
  const releaseProgressSv = useSharedValue(0);
  const swapTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelSwapTimeout = useCallback(() => {
    if (swapTimeoutRef.current != null) {
      clearTimeout(swapTimeoutRef.current);
      swapTimeoutRef.current = null;
    }
  }, []);

  useEffect(
    () => () => {
      cancelTransitionRaf();
      cancelSwapTimeout();
    },
    [cancelTransitionRaf, cancelSwapTimeout],
  );

  useEffect(() => {
    if (
      poolHiddenFishIndex != null &&
      eliminatedFishIndices.includes(poolHiddenFishIndex)
    ) {
      setPoolHiddenFishIndex(null);
    }
  }, [eliminatedFishIndices, poolHiddenFishIndex]);

  const handleBurstEnd = useCallback(
    (intent: number) => {
      if (intent === BurstIntent.Escape) {
        return;
      }

      // TEMP-DIAG
      console.log(`[ROAMER-DIAG] t=${Date.now()%100000} burst end intent=${intent} -> dismiss selection`);
      cancelTransitionRaf();
      cancelSwapTimeout();
      transitionRafRef.current = requestAnimationFrame(() => {
        transitionRafRef.current = null;
        setSelection(null);
      });
    },
    [cancelTransitionRaf, cancelSwapTimeout],
  );

  const requestReleaseWorklet = useCallback(() => {
    'worklet';
    const ctx = releaseContextSv.value;
    if (ctx == null) {
      // TEMP-DIAG
      console.log('[ROAMER-DIAG] release requested but no context');
      releaseRequestSv.value = 1;
      return;
    }

    const fishIndex = ctx.captureState.capturedFishIndex.value;
    // TEMP-DIAG
    console.log(`[ROAMER-DIAG] t=${Date.now()%100000} release worklet idx=${fishIndex}`);
    const entry = fishIndex >= 0 ? ctx.runtimeEntries[fishIndex] : null;
    if (entry != null) {
      releaseCapturedFishWorklet(
        fishIndex,
        entry.runtime,
        ctx.sharedPositions,
        ctx.captureState,
      );
    }
  }, [releaseContextSv, releaseRequestSv]);

  const { anim, phase, enterProgress, startBurst: startBurstRaw, startCapture } = useBubbleAnimation(
    bubbleConfig,
    handleBurstEnd,
    bubbleCaptureEnabled && selection != null,
    requestReleaseWorklet,
    false,
  );

  const startBurst = useCallback(
    (intent: BurstIntentValue = BurstIntent.Release) => {
      // Any pop (tap release or match escape) cross-fades the overlay clone
      // back into the pool layer, which renders below algae and lilies.
      if (phase.value === BubblePhase.Idle) {
        releaseProgressSv.value = withTiming(1, {
          duration: BUBBLE_BURST_DURATION_MS,
        });
      }
      startBurstRaw(intent);
    },
    [releaseProgressSv, phase, startBurstRaw],
  );

  const captureState = useMemo<RoamerCaptureSharedState>(
    () => ({
      capturedFishIndex: capturedFishIndexSv,
      captureOriginX: captureOriginXSv,
      captureOriginY: captureOriginYSv,
      bubbleAnim: anim,
      bubblePhase: phase,
      enterProgress,
      escapeActive: escapeActiveSv,
      escapeStage: escapeStageSv,
      escapeTargetX: escapeTargetXSv,
      escapeTargetY: escapeTargetYSv,
      offScreenTargetX: offScreenTargetXSv,
      offScreenTargetY: offScreenTargetYSv,
      escapeExitEdge: escapeExitEdgeSv,
      escapeCompleteTriggered: escapeCompleteTriggeredSv,
      escapeOverlayDismissTriggered: escapeOverlayDismissTriggeredSv,
    }),
    [
      anim,
      phase,
      enterProgress,
      capturedFishIndexSv,
      captureOriginXSv,
      captureOriginYSv,
      escapeActiveSv,
      escapeStageSv,
      escapeTargetXSv,
      escapeTargetYSv,
      offScreenTargetXSv,
      offScreenTargetYSv,
      escapeExitEdgeSv,
      escapeCompleteTriggeredSv,
      escapeOverlayDismissTriggeredSv,
    ],
  );

  const sim = useRoamerFishSimulation({
    width,
    height,
    roamerRect,
    layoutKey,
    words,
    captureState,
    releaseRequestSv,
    eliminatedFishSv,
    onEscapeOverlayDismiss: () => onEscapeOverlayDismissRef.current(),
    onEscapeComplete: () => onEscapeCompleteRef.current(),
  });
  fishCountRef.current = sim.runtimeEntries.length;

  useRoamerEscapeFlow({
    ...shared,
    width,
    height,
    roamerRect,
    orientation,
    layoutKey,
    targetCenterX,
    targetCenterY,
    phase,
    bubbleCaptureEnabled,
    selection,
    setSelection,
    setEscapeOverlayActive,
    setPoolHiddenFishIndex,
    cancelTransitionRaf,
    sim,
  });

  releaseContextSv.value = {
    runtimeEntries: sim.runtimeEntries,
    sharedPositions: sim.sharedPositions,
    captureState,
  };

  const handleMatchSuccess = useCallback(
    (targetX: number, targetY: number, _hitIdx: number) => {
      escapeTargetXSv.value = targetX;
      escapeTargetYSv.value = targetY;
      escapeStageSv.value = 0;
      escapeCompleteTriggeredSv.value = false;
      escapeOverlayDismissTriggeredSv.value = false;
      escapeActiveSv.value = true;
      setEscapeOverlayActive(true);
      startBurst(BurstIntent.Escape);
    },
    [
      escapeActiveSv,
      escapeCompleteTriggeredSv,
      escapeOverlayDismissTriggeredSv,
      escapeStageSv,
      escapeTargetXSv,
      escapeTargetYSv,
      startBurst,
    ],
  );

  const handleCaptureSwap = useCallback(
    (fishIndex: number) => {
      if (selectionRef.current?.fishIndex !== fishIndex) {
        return;
      }
      // TEMP-DIAG
      console.log(
        `[ROAMER-DIAG] t=${Date.now()%100000} capture swap idx=${fishIndex} -> poolHidden=${fishIndex}`,
      );
      swapProgressSv.value = withTiming(1, { duration: BUBBLE_SWAP_FADE_MS });
      setPoolHiddenFishIndex(fishIndex);
    },
    [swapProgressSv],
  );

  const handleFishSelect = useCallback(
    (word: string, fishIndex: number, originX: number, originY: number) => {
      if (!bubbleCaptureEnabled) {
        return;
      }

      cancelTransitionRaf();
      // TEMP-DIAG
      console.log(
        `[ROAMER-DIAG] t=${Date.now()%100000} handleFishSelect word=${word} idx=${fishIndex} tapOrigin=(${originX.toFixed(1)},${originY.toFixed(1)})`,
      );
      sourceHiddenFishIndexSv.value = fishIndex;
      const entry = sim.runtimeEntries[fishIndex];
      const captureOriginX = entry?.runtime.x.value ?? originX;
      const captureOriginY = entry?.runtime.y.value ?? originY;
      if (entry != null) {
        entry.runtime.state.value = ROAMER_FISH_STATE_SWIMMING;
        entry.runtime.wasNearEdge.value = false;
        entry.runtime.stateTimer.value = swimDurationForSpeed(
          entry.runtime.targetBaseSpeed.value,
          entry.runtime.config.phase,
        );
      }
      sim.armCapture(fishIndex, captureOriginX, captureOriginY);
      startCapture(captureOriginX, captureOriginY);
      // TEMP-DIAG
      console.log(
        `[ROAMER-DIAG] t=${Date.now()%100000} capture armed idx=${fishIndex} livePos=(${captureOriginX.toFixed(1)},${captureOriginY.toFixed(1)})`,
      );
      setPoolHiddenFishIndex(null);
      swapProgressSv.value = 0;
      releaseProgressSv.value = 0;
      cancelSwapTimeout();
      swapTimeoutRef.current = setTimeout(() => {
        swapTimeoutRef.current = null;
        handleCaptureSwap(fishIndex);
      }, BUBBLE_SWAP_DELAY_MS);
      setEscapeOverlayActive(false);
      escapeActiveSv.value = false;
      escapeStageSv.value = 0;
      escapeCompleteTriggeredSv.value = false;
      escapeOverlayDismissTriggeredSv.value = false;
      setSelection({ word, fishIndex, originX: captureOriginX, originY: captureOriginY });
      setBubbleRotations(randomBubbleRotations());
    },
    [
      bubbleCaptureEnabled,
      cancelTransitionRaf,
      cancelSwapTimeout,
      escapeActiveSv,
      escapeCompleteTriggeredSv,
      escapeOverlayDismissTriggeredSv,
      escapeStageSv,
      handleCaptureSwap,
      releaseProgressSv,
      sim,
      startCapture,
      sourceHiddenFishIndexSv,
      swapProgressSv,
    ],
  );

  const capturedEntry =
    selection != null ? sim.runtimeEntries[selection.fishIndex] : null;

  const capturedFish = capturedEntry == null || selection == null ? null : (
    <RoamerCapturedFishCanvas
      entry={capturedEntry}
      swapProgress={swapProgressSv}
      releaseProgress={releaseProgressSv}
      image={images[capturedEntry.spawn.imageKey]!}
      maskImage={masks[capturedEntry.spawn.imageKey]!}
      overlayMaskImage={masks[capturedEntry.spawn.overlayMaskKey]!}
      renderProps={sim.renderProps}
    />
  );

  const handleCaptureOverlayDismissed = useCallback(() => {
    // TEMP-DIAG
    console.log(`[ROAMER-DIAG] t=${Date.now()%100000} overlay dismissed -> poolHidden=null sourceHidden=-1`);
    cancelSwapTimeout();
    setPoolHiddenFishIndex(null);
    sourceHiddenFishIndexSv.value = -1;
  }, [cancelSwapTimeout, setPoolHiddenFishIndex, sourceHiddenFishIndexSv]);

  const bubbleOverlay = (
    <GoldfishBubbleOverlay
      anim={anim}
      phase={phase}
      escapeActive={escapeActiveSv}
      startBurst={startBurst}
      bubbleImage={bubbleImage}
      capturedFish={capturedFish}
      interactive={bubbleCaptureEnabled && selection != null && !escapeOverlayActive}
      rotations={bubbleRotations}
      captureActive={selection != null}
      captureKey={selection?.fishIndex ?? -1}
      word={selection?.word ?? ''}
      targetDiameter={targetDiameter}
      onCaptureDismissed={handleCaptureOverlayDismissed}
    />
  );

  useRoamerRuntimeBridge({
    selection,
    phase,
    escapeOverlayActive,
    handleMatchSuccess,
    bubbleOverlay,
    sim,
    eliminatedRoamerSv: eliminatedFishSv,
  });

  const getFishIndexForWord = useCallback(
    (word: string) => sim.runtimeEntries.findIndex(entry => entry.spawn.word === word),
    [sim.runtimeEntries],
  );

  const armCaptureByWord = useCallback(
    (word: string) => {
      const fishIndex = getFishIndexForWord(word);
      if (fishIndex < 0) {
        return false;
      }

      if (!bubbleCaptureEnabled) {
        pendingDirectCaptureRef.current = { word, fishIndex };
        return true;
      }

      const positions = sim.sharedPositions.value;
      const originX = positions[fishIndex * 2] ?? 0;
      const originY = positions[fishIndex * 2 + 1] ?? 0;

      handleFishSelect(word, fishIndex, originX, originY);
      return true;
    },
    [bubbleCaptureEnabled, getFishIndexForWord, handleFishSelect, sim.sharedPositions],
  );

  const dispatchEscapeTo = useCallback(
    (targetX: number, targetY: number, hitIdx = -1) => {
      if (!bubbleCaptureEnabled) {
        const pending = pendingDirectCaptureRef.current;
        if (pending == null) {
          return;
        }

        const { fishIndex } = pending;
        const positions = sim.sharedPositions.value;
        const originX = positions[fishIndex * 2] ?? 0;
        const originY = positions[fishIndex * 2 + 1] ?? 0;

        cancelTransitionRaf();
        sim.armCapture(fishIndex, originX, originY);
        pendingDirectCaptureRef.current = null;

        escapeTargetXSv.value = targetX;
        escapeTargetYSv.value = targetY;
        escapeStageSv.value = 0;
        escapeCompleteTriggeredSv.value = false;
        escapeOverlayDismissTriggeredSv.value = false;
        escapeActiveSv.value = true;
        return;
      }

      handleMatchSuccess(targetX, targetY, hitIdx);
    },
    [
      bubbleCaptureEnabled,
      cancelTransitionRaf,
      escapeActiveSv,
      escapeCompleteTriggeredSv,
      escapeOverlayDismissTriggeredSv,
      escapeStageSv,
      escapeTargetXSv,
      escapeTargetYSv,
      handleMatchSuccess,
      sim,
    ],
  );

  return {
    sim,
    selection,
    poolHiddenFishIndex,
    escapeActiveSv,
    capturedFishIndexSv,
    sourceHiddenFishIndexSv,
    eliminatedFishIndices,
    eliminatedFishSv,
    swapProgressSv,
    releaseProgressSv,
    handleFishSelect,
    handleMatchSuccess,
    capturedFish,
    getFishIndexForWord,
    armCaptureByWord,
    dispatchEscapeTo,
  };
}
