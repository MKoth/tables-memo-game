import {
  createSwampRoamerEscapeCoordinator,
  SWAMP_ROAMER_ESCAPE_DELAY_MS,
  resolveSwampWordSpriteEscapeTarget,
  type SwampRoamerEscapeCoordinatorDeps,
} from '../swampRoamerEscapeCoordinator';
import type { WordOperationSequence } from '../../../../../wordTransformation/domain';

const sampleSequence: WordOperationSequence = {
  rowIndex: 1,
  colIndex: 2,
  cellIndex: 5,
  baseWord: 'hablan',
  targetWord: 'habláis',
  operations: [],
};

function makeDeps(overrides: Partial<SwampRoamerEscapeCoordinatorDeps> = {}) {
  const controller = {
    armCaptureByWord: jest.fn(() => true),
    dispatchEscapeTo: jest.fn(),
  };
  const scheduleTimer = jest.fn((_fn: () => void, _delayMs: number) => jest.fn());

  const deps: SwampRoamerEscapeCoordinatorDeps = {
    getController: () => controller,
    getSpriteBridge: () => ({
      layoutX: { value: [10, 20, 30, 40, 50, 60] },
      layoutY: { value: [100, 110, 120, 130, 140, 150] },
    }),
    getSpriteRect: () => ({ x: 0, y: 0, w: 200, h: 400 }),
    scheduleTimer,
    ...overrides,
  };

  return { deps, controller, scheduleTimer };
}

describe('resolveSwampWordSpriteEscapeTarget', () => {
  it('uses sprite bridge layout coordinates when available', () => {
    expect(
      resolveSwampWordSpriteEscapeTarget({
        cellIndex: 2,
        spriteBridge: {
          layoutX: { value: [10, 20, 30] },
          layoutY: { value: [100, 110, 120] },
        },
        spriteRect: { x: 0, y: 0, w: 200, h: 400 },
      }),
    ).toEqual({ targetX: 30, targetY: 120 });
  });

  it('falls back to sprite rect center when bridge is null', () => {
    expect(
      resolveSwampWordSpriteEscapeTarget({
        cellIndex: 0,
        spriteBridge: null,
        spriteRect: { x: 40, y: 80, w: 120, h: 200 },
      }),
    ).toEqual({ targetX: 100, targetY: 180 });
  });
});

describe('createSwampRoamerEscapeCoordinator', () => {
  it('does nothing when the roamer controller is unavailable', () => {
    const { deps, scheduleTimer } = makeDeps({ getController: () => null });

    createSwampRoamerEscapeCoordinator(deps).onSequenceSolved(sampleSequence);

    expect(scheduleTimer).not.toHaveBeenCalled();
  });

  it('does nothing when capture cannot be armed', () => {
    const { deps, controller, scheduleTimer } = makeDeps();
    controller.armCaptureByWord.mockReturnValue(false);

    createSwampRoamerEscapeCoordinator(deps).onSequenceSolved(sampleSequence);

    expect(controller.armCaptureByWord).toHaveBeenCalledWith('habláis');
    expect(scheduleTimer).not.toHaveBeenCalled();
  });

  it('arms capture then schedules escape after the default delay', () => {
    const { deps, controller, scheduleTimer } = makeDeps();
    let scheduledFn: (() => void) | undefined;
    scheduleTimer.mockImplementation((fn: () => void, delayMs: number) => {
      scheduledFn = fn;
      expect(delayMs).toBe(SWAMP_ROAMER_ESCAPE_DELAY_MS);
      return jest.fn();
    });

    createSwampRoamerEscapeCoordinator(deps).onSequenceSolved(sampleSequence);

    expect(controller.armCaptureByWord).toHaveBeenCalledWith('habláis');
    expect(scheduleTimer).toHaveBeenCalledTimes(1);

    scheduledFn!();

    expect(controller.dispatchEscapeTo).toHaveBeenCalledWith(60, 150, 5);
  });
});
