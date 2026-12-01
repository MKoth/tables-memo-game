import type { BubbleAnimState } from '../roamer/bubbles/bubbleAnimTypes';

export const SWAMP_BUBBLE_MAX_LETTERS = 16;
export const SWAMP_BUBBLE_MAX_PICKER_ITEMS = 8;
export const SWAMP_BUBBLE_FLIGHT_SLOT_INDEX =
  SWAMP_BUBBLE_MAX_LETTERS + SWAMP_BUBBLE_MAX_PICKER_ITEMS;
export const SWAMP_BUBBLE_SLOT_COUNT = SWAMP_BUBBLE_FLIGHT_SLOT_INDEX + 1;

export type SwampBubbleActorMove = {
  fromX: number;
  fromY: number;
  fromDiameter: number;
  startMs: number;
  durationMs: number;
};

export type SwampBubbleActorRuntime = {
  id: string;
  kind: 'letter' | 'picker' | 'flight';
  char: string;
  phase: number;
  visible: boolean;
  targetCenterX: number;
  targetCenterY: number;
  targetDiameter: number;
  move: SwampBubbleActorMove | null;
  enterStartMs: number;
  enterDelayMs: number | null;
  burstStartMs: number;
  popDelayMs: number | null;
  wrongStartMs: number;
  popped: boolean;
  skipEnter: boolean;
};

export type SwampBubbleActorSoundEvent = {
  kind: 'pop' | 'inflate';
  dueClockMs: number;
};

export function createEmptySwampBubbleRuntime(id: string): SwampBubbleActorRuntime {
  'worklet';
  return {
    id,
    kind: 'letter',
    char: '',
    phase: -1,
    visible: false,
    targetCenterX: 0,
    targetCenterY: 0,
    targetDiameter: 0,
    move: null,
    enterStartMs: 0,
    enterDelayMs: null,
    burstStartMs: 0,
    popDelayMs: null,
    wrongStartMs: -1,
    popped: false,
    skipEnter: false,
  };
}

export function createEmptySwampBubbleRuntimes(): SwampBubbleActorRuntime[] {
  'worklet';
  const runtimes: SwampBubbleActorRuntime[] = [];
  for (let p = 0; p < SWAMP_BUBBLE_MAX_LETTERS; p++) {
    runtimes.push(createEmptySwampBubbleRuntime(`letter:${p}`));
  }
  for (let i = 0; i < SWAMP_BUBBLE_MAX_PICKER_ITEMS; i++) {
    runtimes.push(createEmptySwampBubbleRuntime(`picker:${i}`));
  }
  runtimes.push(createEmptySwampBubbleRuntime('flight'));
  return runtimes;
}

export type { BubbleAnimState };
