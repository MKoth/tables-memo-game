import { BubblePhase } from '../../roamer/bubbles/bubbleAnimTypes';
import {
  createEmptySwampBubbleRuntimes,
  SWAMP_BUBBLE_MAX_LETTERS,
} from '../swampBubbleActorTypes';
import { reconcileSwampBubbleScene } from '../reconcileSwampBubbleScene';
import { computeSwampBubblePose } from '../computeSwampBubblePose';
import type { WordTransformationSceneState } from '../../../../wordTransformation/scene/sceneStateTypes';

function makeScene(): WordTransformationSceneState {
  return {
    wordOrbsVisible: true,
    lettersInteractive: true,
    letters: [
      {
        position: 0,
        char: 'h',
        centerX: 100,
        centerY: 200,
        diameter: 60,
        popped: false,
        wrong: false,
        popDelayMs: null,
        enterDelayMs: 0,
      },
      {
        position: 1,
        char: 'o',
        centerX: 170,
        centerY: 200,
        diameter: 60,
        popped: false,
        wrong: false,
        popDelayMs: null,
        enterDelayMs: 300,
      },
    ],
    insertAnimation: null,
    variantPicker: { visible: false, interactive: false, items: [] },
  };
}

describe('reconcileSwampBubbleScene', () => {
  it('seeds letter slots and schedules inflate sound', () => {
    const prev = createEmptySwampBubbleRuntimes();
    const { runtimes, soundEvents } = reconcileSwampBubbleScene(prev, makeScene(), 1000);
    expect(runtimes[0]!.char).toBe('h');
    expect(runtimes[0]!.phase).toBe(BubblePhase.Enter);
    expect(runtimes[1]!.char).toBe('o');
    expect(soundEvents.length).toBeGreaterThan(0);
  });

  it('marks popped letters as burst immediately', () => {
    const prev = createEmptySwampBubbleRuntimes();
    const scene = makeScene();
    scene.letters[0] = { ...scene.letters[0]!, popped: true, popDelayMs: 0 };
    const { runtimes } = reconcileSwampBubbleScene(prev, scene, 1000);
    expect(runtimes[0]!.phase).toBe(BubblePhase.Burst);
    expect(runtimes[0]!.popped).toBe(true);
  });

  it('tracks wrong instantly via wrongStartMs', () => {
    const prev = createEmptySwampBubbleRuntimes();
    const scene = makeScene();
    const first = reconcileSwampBubbleScene(prev, scene, 1000).runtimes;
    const wrongScene = makeScene();
    wrongScene.letters[0] = { ...wrongScene.letters[0]!, wrong: true };
    const second = reconcileSwampBubbleScene(first, wrongScene, 1016);
    expect(second.runtimes[0]!.wrongStartMs).toBe(1016);
  });
});

describe('computeSwampBubblePose', () => {
  it('returns invisible pose for None phase', () => {
    const prev = createEmptySwampBubbleRuntimes();
    const pose = computeSwampBubblePose(prev[0]!, 1000);
    expect(pose.opacity).toBe(0);
  });

  it('uses no base tint when idle and red tint when wrong', () => {
    const prev = createEmptySwampBubbleRuntimes();
    const scene = makeScene();
    const first = reconcileSwampBubbleScene(prev, scene, 1000).runtimes;
    const idlePose = computeSwampBubblePose(first[0]!, 2000);
    expect(idlePose.tintStrength).toBe(0);

    const wrongScene = makeScene();
    wrongScene.letters[0] = { ...wrongScene.letters[0]!, wrong: true };
    const second = reconcileSwampBubbleScene(first, wrongScene, 2000).runtimes;
    const wrongPose = computeSwampBubblePose(second[0]!, 2300);
    expect(wrongPose.tintR).toBeGreaterThan(0.9);
    expect(wrongPose.tintStrength).toBeGreaterThan(0.7);
  });

  it('keeps letter count within slot budget', () => {
    expect(SWAMP_BUBBLE_MAX_LETTERS).toBe(16);
  });

  it('hides picked variant while its flight bubble shows (no split)', () => {
    const prev = createEmptySwampBubbleRuntimes();
    const scene: WordTransformationSceneState = {
      wordOrbsVisible: true,
      lettersInteractive: false,
      letters: [
        {
          position: 0,
          char: 'h',
          centerX: 100,
          centerY: 200,
          diameter: 60,
          popped: false,
          wrong: false,
          popDelayMs: null,
          enterDelayMs: null,
        },
      ],
      insertAnimation: {
        phase: 'fly',
        selectedVariant: 'hablo',
        selectedChoiceId: 'hablo',
        allVariants: ['hablo', 'hablas'],
        wrongVariants: ['hablas'],
        poppedWrongVariants: new Set(),
        dismissPopOrder: [],
        char: 'hablo',
        fromCenterX: 170,
        fromCenterY: 400,
        fromDiameter: 60,
        toCenterX: 100,
        toCenterY: 200,
        toDiameter: 60,
        flyDurationMs: 480,
        nextWord: 'hablo',
        insertIndex: 0,
        insertLength: 5,
      },
      variantPicker: {
        visible: true,
        interactive: false,
        items: [
          {
            id: 'hablo',
            label: 'hablo',
            centerX: 170,
            centerY: 400,
            diameter: 60,
            popped: false,
            wrong: false,
            hidden: true,
            popDelayMs: null,
          },
          {
            id: 'hablas',
            label: 'hablas',
            centerX: 240,
            centerY: 400,
            diameter: 60,
            popped: false,
            wrong: false,
            hidden: false,
            popDelayMs: null,
          },
        ],
      },
    };
    const { runtimes } = reconcileSwampBubbleScene(prev, scene, 1000);
    const pickerSlot = runtimes[16]!;
    expect(pickerSlot.visible).toBe(false);
    const pickerPose = computeSwampBubblePose(pickerSlot, 1100);
    expect(pickerPose.opacity).toBe(0);
    expect(pickerPose.diameter).toBe(0);

    const flightSlot = runtimes[runtimes.length - 1]!;
    expect(flightSlot.char).toBe('hablo');
    const flightPose = computeSwampBubblePose(flightSlot, 1100);
    expect(flightPose.opacity).toBeGreaterThan(0);
  });
});
