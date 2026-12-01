import {
  computeLilyOscillation,
  computeLilyTapWobble,
} from '../lilyOscillation';

describe('computeLilyOscillation', () => {
  it('sways when the wavefront passes near the lily', () => {
    const result = computeLilyOscillation(
      50,
      0,
      [0, 0],
      [53],
      [12],
      1,
      0.025,
      false,
      0.5,
    );

    expect(result.directionX).toBe(1);
    expect(result.directionY).toBe(0);
    expect(result.offsetX).toBeGreaterThan(0);
    expect(result.offsetY).toBe(0);
  });

  it('ignores lilies the wavefront has not reached', () => {
    const nearby = computeLilyOscillation(
      40,
      0,
      [0, 0],
      [43],
      [12],
      1,
      0.025,
      false,
      0.5,
    );
    const unreached = computeLilyOscillation(
      160,
      0,
      [0, 0],
      [43],
      [12],
      1,
      0.025,
      false,
      0.5,
    );

    expect(Math.abs(nearby.offsetX)).toBeGreaterThan(0);
    expect(unreached.offsetX).toBe(0);
    expect(unreached.offsetY).toBe(0);
  });

  it('stops swaying after the wavefront has passed', () => {
    const passed = computeLilyOscillation(
      40,
      0,
      [0, 0],
      [70],
      [12],
      1,
      0.025,
      false,
      0.6,
    );

    expect(passed.offsetX).toBe(0);
    expect(passed.offsetY).toBe(0);
  });

  it('stops after the wave duration and while interaction motion is active', () => {
    const expired = computeLilyOscillation(
      100,
      0,
      [0, 0],
      [120],
      [12],
      1,
      0.025,
      false,
      2,
    );
    const interrupted = computeLilyOscillation(
      100,
      0,
      [0, 0],
      [12],
      [12],
      1,
      0.025,
      true,
      1,
    );

    expect(expired.offsetX).toBe(0);
    expect(expired.offsetY).toBe(0);
    expect(interrupted.offsetX).toBe(0);
    expect(interrupted.offsetY).toBe(0);
  });
});

describe('computeLilyTapWobble', () => {
  const DURATION = 800;

  it('jiggles while the click flash is active', () => {
    const wobble = computeLilyTapWobble(1100, 1000 + DURATION, DURATION);

    expect(Math.abs(wobble.offsetX) + Math.abs(wobble.offsetY)).toBeGreaterThan(
      0,
    );
  });

  it('rests before the flash starts and after it ends', () => {
    const before = computeLilyTapWobble(900, 1000 + DURATION, DURATION);
    const after = computeLilyTapWobble(
      1000 + DURATION,
      1000 + DURATION,
      DURATION,
    );
    const never = computeLilyTapWobble(1500, 0, DURATION);

    expect(before).toEqual({ offsetX: 0, offsetY: 0 });
    expect(after).toEqual({ offsetX: 0, offsetY: 0 });
    expect(never).toEqual({ offsetX: 0, offsetY: 0 });
  });

  it('decays toward the end of the flash', () => {
    const early = computeLilyTapWobble(1000 + 100, 1000 + DURATION, DURATION);
    const late = computeLilyTapWobble(
      1000 + DURATION - 1,
      1000 + DURATION,
      DURATION,
    );

    expect(Math.abs(late.offsetX) + Math.abs(late.offsetY)).toBeLessThanOrEqual(
      Math.abs(early.offsetX) + Math.abs(early.offsetY) + 1e-9,
    );
  });
});
