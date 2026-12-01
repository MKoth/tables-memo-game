import { useEffect, useMemo, useRef, type RefObject } from 'react';
import type { ZoneRect } from '../../../../core/layout/computeExerciseLayout';
import type { WordOperationSequence } from '../../../../wordTransformation/domain';
import type { GoldfishRoamerController } from '../GoldfishRoamerLayer';
import {
  createSwampRoamerEscapeCoordinator,
  type SwampWordSpriteEscapeLayout,
} from './swampRoamerEscapeCoordinator';

export type UseSwampRoamerEscapeCoordinatorParams = {
  roamerControllerRef: RefObject<GoldfishRoamerController | null>;
  spriteBridge: SwampWordSpriteEscapeLayout;
  spriteRect: ZoneRect;
};

export function useSwampRoamerEscapeCoordinator({
  roamerControllerRef,
  spriteBridge,
  spriteRect,
}: UseSwampRoamerEscapeCoordinatorParams): (sequence: WordOperationSequence) => void {
  const spriteBridgeRef = useRef(spriteBridge);
  spriteBridgeRef.current = spriteBridge;

  const spriteRectRef = useRef(spriteRect);
  spriteRectRef.current = spriteRect;

  const coordinator = useMemo(
    () =>
      createSwampRoamerEscapeCoordinator({
        getController: () => roamerControllerRef.current,
        getSpriteBridge: () => spriteBridgeRef.current,
        getSpriteRect: () => spriteRectRef.current,
        scheduleTimer: (fn: () => void, delayMs: number) => {
          const id = setTimeout(fn, delayMs);
          return () => clearTimeout(id);
        },
      }),
    [roamerControllerRef],
  );

  useEffect(() => () => coordinator.dispose(), [coordinator]);

  return coordinator.onSequenceSolved;
}
