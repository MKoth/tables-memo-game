import {
  DROP_WAVE_DURATION_MS,
  DROP_WAVE_SPEED,
  DROP_WAVE_STRENGTH,
  DROP_WAVE_WIDTH,
} from '../config/dropConfig';

export const LILY_SWAY_MAX_OFFSET = 2.5;
export const LILY_SWAY_FREQUENCY = 2.4;
export const LILY_SWAY_DISTANCE_DECAY = 0.4;
export const LILY_SWAY_MAX_DISTANCE = 100;

/** Tap wobble amplitude in px — stronger than drop sway for tactile feedback. */
export const LILY_TAP_WOBBLE_AMPLITUDE = 4;
/** Tap wobble frequency in Hz — slightly snappier than drop sway. */
export const LILY_TAP_WOBBLE_FREQUENCY = 3.2;

export type LilyOscillation = {
  directionX: number;
  directionY: number;
  offsetX: number;
  offsetY: number;
};

export function computeLilyOscillation(
  centerX: number,
  centerY: number,
  waveCenters: readonly number[],
  waveRadii: readonly number[],
  waveStrengths: readonly number[],
  waveCount: number,
  waveDecay: number,
  interactionActive: boolean,
  elapsedSeconds: number,
): LilyOscillation {
  'worklet';
  const resting: LilyOscillation = {
    directionX: 1,
    directionY: 0,
    offsetX: 0,
    offsetY: 0,
  };
  if (interactionActive || waveCount <= 0) {
    return resting;
  }

  const maxDistanceSq = LILY_SWAY_MAX_DISTANCE * LILY_SWAY_MAX_DISTANCE;
  let nearestWaveIndex = -1;
  let nearestWaveDistance = Number.POSITIVE_INFINITY;
  let nearestCenterDistanceSq = 0;
  let nearestDx = 0;
  let nearestDy = 0;
  let nearestWavefrontDelta = 0;

  for (let i = 0; i < waveCount; i++) {
    const impactX = waveCenters[i * 2] ?? 0;
    const impactY = waveCenters[i * 2 + 1] ?? 0;
    const dx = centerX - impactX;
    const dy = centerY - impactY;
    const distanceSq = dx * dx + dy * dy;
    if (distanceSq > maxDistanceSq) {
      continue;
    }

    const distance = Math.sqrt(distanceSq);
    const wavefrontDelta = distance - (waveRadii[i] ?? 0);
    const wavefrontDistance = Math.abs(wavefrontDelta);
    if (
      wavefrontDistance <= DROP_WAVE_WIDTH * 2 &&
      wavefrontDistance < nearestWaveDistance
    ) {
      nearestWaveIndex = i;
      nearestWaveDistance = wavefrontDistance;
      nearestCenterDistanceSq = distanceSq;
      nearestDx = dx;
      nearestDy = dy;
      nearestWavefrontDelta = wavefrontDelta;
    }
  }

  if (nearestWaveIndex < 0) {
    return resting;
  }

  const durationSeconds = DROP_WAVE_DURATION_MS / 1000;
  const ageSeconds = Math.min(
    (waveRadii[nearestWaveIndex] ?? 0) / DROP_WAVE_SPEED,
    elapsedSeconds,
  );
  if (ageSeconds < 0 || ageSeconds >= durationSeconds) {
    return resting;
  }

  const distance = Math.sqrt(nearestCenterDistanceSq);
  const directionX = distance > 1e-4 ? nearestDx / distance : 1;
  const directionY = distance > 1e-4 ? nearestDy / distance : 0;
  const distanceInfluence =
    (1 - distance / LILY_SWAY_MAX_DISTANCE) *
    Math.exp(-distance * waveDecay * LILY_SWAY_DISTANCE_DECAY);
  const progress = ageSeconds / durationSeconds;
  const fade = (1 - progress) * (1 - progress);
  const strength = (waveStrengths[nearestWaveIndex] ?? 0) / DROP_WAVE_STRENGTH;
  const wavefrontInfluence = Math.exp(
    -(
      (nearestWavefrontDelta * nearestWavefrontDelta) /
      (DROP_WAVE_WIDTH * DROP_WAVE_WIDTH)
    ),
  );
  const offset =
    Math.sin(ageSeconds * Math.PI * 2 * LILY_SWAY_FREQUENCY) *
    LILY_SWAY_MAX_OFFSET *
    distanceInfluence *
    wavefrontInfluence *
    fade *
    strength;

  return {
    directionX,
    directionY,
    offsetX: directionX * offset,
    offsetY: directionY * offset,
  };
}

/**
 * Short decaying jiggle driven by the click-flash timer, so a tapped lily
 * vibrates the same way it does when a drop wave passes. Pure function of
 * the flash window — no plumbing needed beyond the already-shared flash
 * trigger timestamps.
 */
export function computeLilyTapWobble(
  clockMs: number,
  flashUntilMs: number,
  flashDurationMs: number,
): { offsetX: number; offsetY: number } {
  'worklet';
  const resting = { offsetX: 0, offsetY: 0 };
  if (flashUntilMs <= 0 || flashDurationMs <= 0 || clockMs >= flashUntilMs) {
    return resting;
  }
  const elapsedMs = clockMs - (flashUntilMs - flashDurationMs);
  if (elapsedMs < 0) {
    return resting;
  }
  const t = Math.min(1, elapsedMs / flashDurationMs);
  const envelope = (1 - t) * (1 - t);
  const phase = (elapsedMs / 1000) * Math.PI * 2 * LILY_TAP_WOBBLE_FREQUENCY;
  return {
    offsetX: Math.sin(phase) * LILY_TAP_WOBBLE_AMPLITUDE * envelope,
    offsetY:
      Math.cos(phase * 0.85) * LILY_TAP_WOBBLE_AMPLITUDE * 0.7 * envelope,
  };
}
