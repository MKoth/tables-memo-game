import { BubblePhase } from '../roamer/bubbles/bubbleAnimTypes';
import {
  BUBBLE_BURST_DURATION_MS,
  BUBBLE_IDLE_CLOCK_FPS,
} from '../roamer/bubbles/bubbleAnimPresets';
import {
  WORD_LETTER_ENTER_DURATION_MS,
} from '../../../wordTransformation/insertAnimationTiming';
import type { WordTransformationSceneState } from '../../../wordTransformation/scene/sceneStateTypes';
import type { InsertAnimationState } from '../../../wordTransformation/domain';
import {
  SWAMP_BUBBLE_MAX_LETTERS,
  SWAMP_BUBBLE_MAX_PICKER_ITEMS,
  createEmptySwampBubbleRuntime,
  type SwampBubbleActorRuntime,
  type SwampBubbleActorSoundEvent,
} from './swampBubbleActorTypes';
import { clamp01, easeInOutCubic, lerp } from './workletMath';

export const SWAMP_BUBBLE_MOVE_DURATION_MS = 320;

export function resolveSwampBubbleTargetGeometry(
  runtime: SwampBubbleActorRuntime,
  clockMs: number,
): { x: number; y: number; diameter: number } {
  'worklet';
  const move = runtime.move;
  if (move == null || move.durationMs <= 0) {
    return {
      x: runtime.targetCenterX,
      y: runtime.targetCenterY,
      diameter: runtime.targetDiameter,
    };
  }
  const t = easeInOutCubic(clamp01((clockMs - move.startMs) / move.durationMs));
  return {
    x: lerp(move.fromX, runtime.targetCenterX, t),
    y: lerp(move.fromY, runtime.targetCenterY, t),
    diameter: lerp(move.fromDiameter, runtime.targetDiameter, t),
  };
}

function wrongStartMsFor(
  prev: SwampBubbleActorRuntime | undefined,
  wrong: boolean,
  clockMs: number,
): number {
  'worklet';
  const wasWrong = prev != null && prev.wrongStartMs >= 0;
  if (wrong === wasWrong) {
    return prev?.wrongStartMs ?? -1;
  }
  return wrong ? clockMs : -1;
}

function seedFreshBubble(
  id: string,
  kind: SwampBubbleActorRuntime['kind'],
  char: string,
  skipEnter: boolean,
  enterDelayMs: number | null,
  popped: boolean,
  targetX: number,
  targetY: number,
  targetDiameter: number,
  visible: boolean,
  clockMs: number,
  soundEvents: SwampBubbleActorSoundEvent[],
): SwampBubbleActorRuntime {
  'worklet';
  const enters = !skipEnter;
  const phase = popped ? BubblePhase.Burst : enters ? BubblePhase.Enter : BubblePhase.Idle;
  if (enters && enterDelayMs != null) {
    soundEvents.push({ kind: 'inflate', dueClockMs: clockMs + enterDelayMs });
  }
  return {
    id,
    kind,
    char,
    phase,
    visible,
    targetCenterX: targetX,
    targetCenterY: targetY,
    targetDiameter,
    move: null,
    enterStartMs: clockMs,
    enterDelayMs: enterDelayMs ?? null,
    burstStartMs: clockMs,
    popDelayMs: null,
    wrongStartMs: -1,
    popped,
    skipEnter,
  };
}

function reconcileLetterSlot(
  prev: SwampBubbleActorRuntime | undefined,
  position: number,
  letter: WordTransformationSceneState['letters'][number] | null,
  scene: WordTransformationSceneState,
  clockMs: number,
  soundEvents: SwampBubbleActorSoundEvent[],
): SwampBubbleActorRuntime {
  'worklet';
  const id = `letter:${position}`;
  if (letter == null) {
    return prev == null ? createEmptySwampBubbleRuntime(id) : { ...prev, phase: BubblePhase.None };
  }
  const targetX = letter.centerX;
  const targetY = letter.centerY;
  const targetDiameter = letter.diameter;
  const visible = scene.wordOrbsVisible && letter.hidden !== true;
  const wrongStartMs = wrongStartMsFor(prev, letter.wrong, clockMs);

  if (prev == null) {
    const runtime = seedFreshBubble(
      id,
      'letter',
      letter.char,
      letter.skipEnter === true,
      letter.enterDelayMs ?? null,
      letter.popped,
      targetX,
      targetY,
      targetDiameter,
      visible,
      clockMs,
      soundEvents,
    );
    runtime.wrongStartMs = wrongStartMs;
    if (letter.popped && letter.popDelayMs != null) {
      runtime.popDelayMs = letter.popDelayMs;
      soundEvents.push({ kind: 'pop', dueClockMs: clockMs + letter.popDelayMs });
    }
    return runtime;
  }

  if (letter.popped && !prev.popped) {
    const runtime: SwampBubbleActorRuntime = {
      ...prev,
      char: letter.char,
      popped: true,
      phase: BubblePhase.Burst,
      burstStartMs: clockMs,
      popDelayMs: letter.popDelayMs ?? null,
      targetCenterX: targetX,
      targetCenterY: targetY,
      targetDiameter,
      visible,
      wrongStartMs,
      skipEnter: letter.skipEnter === true,
    };
    if (letter.popDelayMs != null) {
      soundEvents.push({ kind: 'pop', dueClockMs: clockMs + letter.popDelayMs });
    }
    return runtime;
  }

  if (!letter.popped && prev.popped) {
    return seedFreshBubble(
      id,
      'letter',
      letter.char,
      letter.skipEnter === true,
      letter.enterDelayMs ?? null,
      false,
      targetX,
      targetY,
      targetDiameter,
      visible,
      clockMs,
      soundEvents,
    );
  }

  const cascadeTrigger =
    letter.enterDelayMs != null &&
    (letter.enterDelayMs !== prev.enterDelayMs ||
      letter.char !== prev.char ||
      (letter.skipEnter === true) !== prev.skipEnter);
  if (cascadeTrigger || (letter.char !== prev.char && letter.enterDelayMs == null)) {
    const seeded = seedFreshBubble(
      id,
      'letter',
      letter.char,
      letter.skipEnter === true,
      letter.enterDelayMs ?? null,
      false,
      targetX,
      targetY,
      targetDiameter,
      visible,
      clockMs,
      soundEvents,
    );
    seeded.wrongStartMs = wrongStartMs;
    return seeded;
  }

  const moved =
    prev.targetCenterX !== targetX ||
    prev.targetCenterY !== targetY ||
    prev.targetDiameter !== targetDiameter;
  const resolved = resolveSwampBubbleTargetGeometry(prev, clockMs);
  return {
    ...prev,
    char: letter.char,
    popped: letter.popped,
    visible,
    wrongStartMs,
    targetCenterX: targetX,
    targetCenterY: targetY,
    targetDiameter,
    skipEnter: letter.skipEnter === true,
    move: moved
      ? {
          fromX: resolved.x,
          fromY: resolved.y,
          fromDiameter: resolved.diameter,
          startMs: clockMs,
          durationMs: letter.skipEnter === true ? 0 : SWAMP_BUBBLE_MOVE_DURATION_MS,
        }
      : prev.move,
  };
}

function reconcilePickerSlot(
  prev: SwampBubbleActorRuntime | undefined,
  index: number,
  item: WordTransformationSceneState['variantPicker']['items'][number] | null,
  scene: WordTransformationSceneState,
  clockMs: number,
  soundEvents: SwampBubbleActorSoundEvent[],
): SwampBubbleActorRuntime {
  'worklet';
  const slot = SWAMP_BUBBLE_MAX_LETTERS + index;
  const id = `picker:${index}`;
  if (item == null) {
    return prev == null ? createEmptySwampBubbleRuntime(id) : { ...prev, phase: BubblePhase.None };
  }
  const targetX = item.centerX;
  const targetY = item.centerY;
  const targetDiameter = item.diameter;
  const visible = scene.variantPicker.visible && !item.hidden;
  const wrongStartMs = wrongStartMsFor(prev, item.wrong, clockMs);

  if (prev == null) {
    const runtime = seedFreshBubble(
      id,
      'picker',
      item.label,
      false,
      null,
      item.popped,
      targetX,
      targetY,
      targetDiameter,
      visible,
      clockMs,
      soundEvents,
    );
    runtime.wrongStartMs = wrongStartMs;
    if (item.popped && item.popDelayMs != null) {
      runtime.popDelayMs = item.popDelayMs;
      soundEvents.push({ kind: 'pop', dueClockMs: clockMs + item.popDelayMs });
    }
    return runtime;
  }

  if (item.popped && !prev.popped) {
    const runtime: SwampBubbleActorRuntime = {
      ...prev,
      char: item.label,
      popped: true,
      phase: BubblePhase.Burst,
      burstStartMs: clockMs,
      popDelayMs: item.popDelayMs ?? null,
      targetCenterX: targetX,
      targetCenterY: targetY,
      targetDiameter,
      visible,
      wrongStartMs,
    };
    if (item.popDelayMs != null) {
      soundEvents.push({ kind: 'pop', dueClockMs: clockMs + item.popDelayMs });
    }
    return runtime;
  }

  if (!item.popped && prev.popped) {
    return seedFreshBubble(
      id,
      'picker',
      item.label,
      false,
      null,
      false,
      targetX,
      targetY,
      targetDiameter,
      visible,
      clockMs,
      soundEvents,
    );
  }

  const moved =
    prev.targetCenterX !== targetX ||
    prev.targetCenterY !== targetY ||
    prev.targetDiameter !== targetDiameter;
  const resolved = resolveSwampBubbleTargetGeometry(prev, clockMs);
  return {
    ...prev,
    char: item.label,
    popped: item.popped,
    visible,
    wrongStartMs,
    targetCenterX: targetX,
    targetCenterY: targetY,
    targetDiameter,
    move: moved
      ? {
          fromX: resolved.x,
          fromY: resolved.y,
          fromDiameter: resolved.diameter,
          startMs: clockMs,
          durationMs: SWAMP_BUBBLE_MOVE_DURATION_MS,
        }
      : prev.move,
  };
}

function reconcileFlightSlot(
  prev: SwampBubbleActorRuntime | undefined,
  flight: InsertAnimationState | null,
  clockMs: number,
): SwampBubbleActorRuntime {
  'worklet';
  const id = 'flight';
  const slot = SWAMP_BUBBLE_MAX_LETTERS + SWAMP_BUBBLE_MAX_PICKER_ITEMS;
  if (flight == null) {
    return prev == null || prev.phase === BubblePhase.None
      ? (prev ?? createEmptySwampBubbleRuntime(id))
      : { ...prev, phase: BubblePhase.None };
  }
  const targetX = flight.toCenterX;
  const targetY = flight.toCenterY;
  const targetDiameter = flight.toDiameter;

  if (prev == null || prev.phase === BubblePhase.None || prev.char !== flight.char) {
    const flying = flight.phase === 'fly';
    return {
      id,
      kind: 'flight',
      char: flight.char,
      phase: BubblePhase.Idle,
      visible: true,
      targetCenterX: flying ? targetX : flight.fromCenterX,
      targetCenterY: flying ? targetY : flight.fromCenterY,
      targetDiameter: flying ? targetDiameter : flight.fromDiameter,
      move: flying
        ? {
            fromX: flight.fromCenterX,
            fromY: flight.fromCenterY,
            fromDiameter: flight.fromDiameter,
            startMs: clockMs,
            durationMs: flight.flyDurationMs,
          }
        : null,
      enterStartMs: clockMs,
      enterDelayMs: null,
      burstStartMs: clockMs,
      popDelayMs: null,
      wrongStartMs: -1,
      popped: false,
      skipEnter: true,
    };
  }

  if (flight.phase === 'dismiss') {
    return {
      ...prev,
      targetCenterX: targetX,
      targetCenterY: targetY,
      targetDiameter,
      move: null,
    };
  }

  const resolved = resolveSwampBubbleTargetGeometry(prev, clockMs);
  return {
    ...prev,
    targetCenterX: targetX,
    targetCenterY: targetY,
    targetDiameter,
    move: {
      fromX: resolved.x,
      fromY: resolved.y,
      fromDiameter: resolved.diameter,
      startMs: clockMs,
      durationMs: flight.flyDurationMs,
    },
  };
}

export type ReconcileSwampBubbleSceneResult = {
  runtimes: SwampBubbleActorRuntime[];
  soundEvents: SwampBubbleActorSoundEvent[];
};

export function reconcileSwampBubbleScene(
  prevRuntimes: readonly SwampBubbleActorRuntime[],
  scene: WordTransformationSceneState,
  clockMs: number,
): ReconcileSwampBubbleSceneResult {
  'worklet';
  const runtimes: SwampBubbleActorRuntime[] = [];
  const soundEvents: SwampBubbleActorSoundEvent[] = [];

  const prevById = new Map<string, SwampBubbleActorRuntime>();
  for (let i = 0; i < prevRuntimes.length; i++) {
    const runtime = prevRuntimes[i];
    if (runtime != null && runtime.phase !== BubblePhase.None) {
      prevById.set(runtime.id, runtime);
    }
  }

  for (let p = 0; p < SWAMP_BUBBLE_MAX_LETTERS; p++) {
    runtimes.push(
      reconcileLetterSlot(
        prevById.get(`letter:${p}`),
        p,
        p < scene.letters.length ? (scene.letters[p] ?? null) : null,
        scene,
        clockMs,
        soundEvents,
      ),
    );
  }
  for (let i = 0; i < SWAMP_BUBBLE_MAX_PICKER_ITEMS; i++) {
    runtimes.push(
      reconcilePickerSlot(
        prevById.get(`picker:${i}`),
        i,
        i < scene.variantPicker.items.length ? (scene.variantPicker.items[i] ?? null) : null,
        scene,
        clockMs,
        soundEvents,
      ),
    );
  }
  runtimes.push(reconcileFlightSlot(prevById.get('flight'), scene.insertAnimation, clockMs));

  return { runtimes, soundEvents };
}

export { BUBBLE_IDLE_CLOCK_FPS, BUBBLE_BURST_DURATION_MS, WORD_LETTER_ENTER_DURATION_MS };
