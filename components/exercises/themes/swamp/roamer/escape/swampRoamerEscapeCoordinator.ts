import type { ZoneRect } from '../../../../core/layout/computeExerciseLayout';
import type { ScheduleTimer } from '../../../../wordTransformation/domain';
import type { WordOperationSequence } from '../../../../wordTransformation/domain/types';
import type { GoldfishRoamerController } from '../GoldfishRoamerLayer';

export const SWAMP_ROAMER_ESCAPE_DELAY_MS = 700;

export type SwampRoamerEscapeController = Pick<
  GoldfishRoamerController,
  'armCaptureByWord' | 'dispatchEscapeTo'
>;

export type SwampWordSpriteEscapeLayout = {
  layoutX: { value: number[] };
  layoutY: { value: number[] };
} | null;

export function resolveSwampWordSpriteEscapeTarget({
  cellIndex,
  spriteBridge,
  spriteRect,
}: {
  cellIndex: number;
  spriteBridge: SwampWordSpriteEscapeLayout;
  spriteRect: ZoneRect;
}): { targetX: number; targetY: number } {
  return {
    targetX: spriteBridge?.layoutX.value[cellIndex] ?? spriteRect.x + spriteRect.w * 0.5,
    targetY: spriteBridge?.layoutY.value[cellIndex] ?? spriteRect.y + spriteRect.h * 0.5,
  };
}

export type SwampRoamerEscapeCoordinatorDeps = {
  getController: () => SwampRoamerEscapeController | null;
  getSpriteBridge: () => SwampWordSpriteEscapeLayout;
  getSpriteRect: () => ZoneRect;
  scheduleTimer: ScheduleTimer;
  escapeDelayMs?: number;
};

export type SwampRoamerEscapeCoordinator = {
  onSequenceSolved: (sequence: WordOperationSequence) => void;
  dispose: () => void;
};

export function createSwampRoamerEscapeCoordinator(
  deps: SwampRoamerEscapeCoordinatorDeps,
): SwampRoamerEscapeCoordinator {
  let cancelPendingEscape: (() => void) | null = null;
  const escapeDelayMs = deps.escapeDelayMs ?? SWAMP_ROAMER_ESCAPE_DELAY_MS;

  const clearPendingEscape = () => {
    if (cancelPendingEscape != null) {
      cancelPendingEscape();
      cancelPendingEscape = null;
    }
  };

  return {
    onSequenceSolved(sequence) {
      const roamer = deps.getController();
      if (roamer == null) {
        return;
      }

      const captured = roamer.armCaptureByWord(sequence.targetWord);
      if (!captured) {
        return;
      }

      clearPendingEscape();

      cancelPendingEscape = deps.scheduleTimer(() => {
        cancelPendingEscape = null;

        const controller = deps.getController();
        if (controller == null) {
          return;
        }

        const { targetX, targetY } = resolveSwampWordSpriteEscapeTarget({
          cellIndex: sequence.cellIndex,
          spriteBridge: deps.getSpriteBridge(),
          spriteRect: deps.getSpriteRect(),
        });
        controller.dispatchEscapeTo(targetX, targetY, sequence.cellIndex);
      }, escapeDelayMs);
    },
    dispose() {
      clearPendingEscape();
    },
  };
}
