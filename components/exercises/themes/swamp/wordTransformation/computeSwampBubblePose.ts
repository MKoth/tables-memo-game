import { BubblePhase, type BubbleAnimState } from '../roamer/bubbles/bubbleAnimTypes';
import {
  BUBBLE_IDLE_WOBBLE,
  WORD_TRANSFORMATION_BUBBLE_OPACITY,
} from '../roamer/bubbles/bubbleAnimPresets';
import { WORD_LETTER_ENTER_DURATION_MS } from '../../../wordTransformation/insertAnimationTiming';
import { BUBBLE_BURST_DURATION_MS } from '../roamer/bubbles/bubbleAnimPresets';
import type { SwampBubbleActorRuntime } from './swampBubbleActorTypes';
import { resolveSwampBubbleTargetGeometry } from './reconcileSwampBubbleScene';
import { clamp01, easeInOutCubic, easeOutBack, easeOutCubic, lerp } from './workletMath';

const WRONG_FEEDBACK_MS = 1000;
const WRONG_RAMP_MS = 180;
const WRONG_SHAKE_HZ = 11;
const WRONG_TINT_STRENGTH = 0.82;
const WRONG_TINT = { r: 1, g: 0.35, b: 0.35 };

const MOVE_WOBBLE_AMP = BUBBLE_IDLE_WOBBLE.wobbleAmp * 3.7;
const MOVE_WOBBLE_SPEED = BUBBLE_IDLE_WOBBLE.wobbleSpeed * 7.6;

function wrongProgressAt(elapsedMs: number): number {
  'worklet';
  const holdMs = Math.max(0, WRONG_FEEDBACK_MS - WRONG_RAMP_MS * 2);
  if (elapsedMs < WRONG_RAMP_MS) {
    return easeOutCubic(clamp01(elapsedMs / WRONG_RAMP_MS));
  }
  if (elapsedMs < WRONG_RAMP_MS + holdMs) {
    return 1;
  }
  return 1 - easeInOutCubic(clamp01((elapsedMs - WRONG_RAMP_MS - holdMs) / WRONG_RAMP_MS));
}

export function computeSwampBubblePose(
  runtime: SwampBubbleActorRuntime,
  clockMs: number,
): BubbleAnimState {
  'worklet';
  const target = resolveSwampBubbleTargetGeometry(runtime, clockMs);
  const phase = runtime.phase;

  if (phase === BubblePhase.None) {
    return {
      x: target.x,
      y: target.y,
      diameter: 0,
      centerX: target.x,
      centerY: target.y,
      wobbleAmp: 0,
      wobbleSpeed: 0,
      wobbleLobes: 1,
      opacity: 0,
      labelOpacity: 0,
      captureVisualT: 1,
      tintR: 1,
      tintG: 1,
      tintB: 1,
      tintStrength: 0,
    };
  }

  if (!runtime.visible) {
    return {
      x: target.x,
      y: target.y,
      diameter: 0,
      centerX: target.x,
      centerY: target.y,
      wobbleAmp: 0,
      wobbleSpeed: 0,
      wobbleLobes: 1,
      opacity: 0,
      labelOpacity: 0,
      captureVisualT: 1,
      tintR: 1,
      tintG: 1,
      tintB: 1,
      tintStrength: 0,
    };
  }

  const dia = target.diameter;
  let enter = 1;
  let pop = 0;

  if (phase === BubblePhase.Enter) {
    const elapsed = clockMs - runtime.enterStartMs - (runtime.enterDelayMs ?? 0);
    if (elapsed < 0) {
      enter = 0;
    } else if (elapsed >= WORD_LETTER_ENTER_DURATION_MS) {
      enter = 1;
    } else {
      enter = easeOutBack(clamp01(elapsed / WORD_LETTER_ENTER_DURATION_MS));
    }
  } else if (phase === BubblePhase.Burst) {
    const elapsed = clockMs - runtime.burstStartMs - (runtime.popDelayMs ?? 0);
    if (elapsed < 0) {
      pop = 0;
    } else {
      pop = easeOutCubic(clamp01(elapsed / BUBBLE_BURST_DURATION_MS));
    }
  }

  const growT = Math.min(1, pop / 0.5);
  const enterScale = 0.35 + 0.65 * Math.max(0, enter);
  const d = pop > 0 ? dia * (1 + 0.28 * growT) : dia * enterScale;
  const fade = pop < 0.55 ? 0 : Math.min(1, (pop - 0.55) / 0.45);
  const opacity =
    pop > 0
      ? WORD_TRANSFORMATION_BUBBLE_OPACITY * (1 - fade)
      : WORD_TRANSFORMATION_BUBBLE_OPACITY * Math.max(0, Math.min(1, enter));

  const wrong = runtime.wrongStartMs >= 0 ? wrongProgressAt(clockMs - runtime.wrongStartMs) : 0;

  const shakeAmp = wrong * Math.max(2, d * 0.05);
  const shakeT = (clockMs - Math.max(0, runtime.wrongStartMs)) / 1000;
  const shakeX = shakeAmp * Math.sin(shakeT * WRONG_SHAKE_HZ * Math.PI * 2);
  const shakeY = shakeAmp * Math.cos(shakeT * WRONG_SHAKE_HZ * Math.PI * 2 * 1.17);
  const cx = target.x + shakeX;
  const cy = target.y + shakeY;

  const moving = runtime.move != null && clockMs - runtime.move.startMs < runtime.move.durationMs;
  const moveAmp = moving ? MOVE_WOBBLE_AMP : BUBBLE_IDLE_WOBBLE.wobbleAmp;
  const moveSpeed = moving ? MOVE_WOBBLE_SPEED : BUBBLE_IDLE_WOBBLE.wobbleSpeed;
  const wrongAmp = BUBBLE_IDLE_WOBBLE.wobbleAmp * 1.8;
  const wrongSpeed = BUBBLE_IDLE_WOBBLE.wobbleSpeed * 5.8;

  return {
    x: cx - d * 0.5,
    y: cy - d * 0.5,
    diameter: Math.max(0, d),
    centerX: cx,
    centerY: cy,
    wobbleAmp: lerp(moveAmp, wrongAmp, wrong),
    wobbleSpeed: lerp(moveSpeed, wrongSpeed, wrong),
    wobbleLobes: lerp(BUBBLE_IDLE_WOBBLE.wobbleLobes, 1, wrong),
    opacity,
    labelOpacity: pop > 0 ? 1 - Math.min(1, pop / 0.5) : Math.max(0, Math.min(1, enter)),
    captureVisualT: 1,
    tintR: lerp(1, WRONG_TINT.r, wrong),
    tintG: lerp(1, WRONG_TINT.g, wrong),
    tintB: lerp(1, WRONG_TINT.b, wrong),
    tintStrength: lerp(0, WRONG_TINT_STRENGTH, wrong),
  };
}

export function computeSwampBubblePoses(
  runtimes: readonly SwampBubbleActorRuntime[],
  clockMs: number,
): BubbleAnimState[] {
  'worklet';
  const poses = new Array<BubbleAnimState>(runtimes.length);
  for (let i = 0; i < runtimes.length; i++) {
    poses[i] = computeSwampBubblePose(runtimes[i]!, clockMs);
  }
  return poses;
}
