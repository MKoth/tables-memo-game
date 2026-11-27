import { computeLilyOscillation } from '../lilyOscillation';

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
