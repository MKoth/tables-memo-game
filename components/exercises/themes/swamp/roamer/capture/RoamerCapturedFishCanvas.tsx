import React, { useMemo } from 'react';
import { Group } from '@shopify/react-native-skia';
import type { SkImage } from '@shopify/react-native-skia';
import type { SharedValue } from 'react-native-reanimated';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import {
  BUBBLE_FISH_SCALE,
  BUBBLE_SHADOW_OFFSET_MULT,
} from '../bubbles/bubbleAnimPresets';
import {
  ROAMER_SHADOW_COLOR,
  ROAMER_SHADOW_OFFSET_X,
  ROAMER_SHADOW_OFFSET_Y,
  ROAMER_SHADOW_OPACITY,
  ROAMER_SHADOW_SOFTNESS,
} from '../config/roamerShadowConfig';
import { RoamerInstance, RoamerShadowInstance } from '../roamerFish/RoamerInstance';
import type { RoamerRuntimeEntry } from '../simulation/types';

function lerp(a: number, b: number, t: number): number {
  'worklet';
  return a + (b - a) * t;
}

export type RoamerCapturedFishCanvasProps = {
  entry: RoamerRuntimeEntry;
  swapProgress: SharedValue<number>;
  releaseProgress: SharedValue<number>;
  image: SkImage;
  maskImage: SkImage;
  overlayMaskImage: SkImage;
  renderProps: {
    swimZoneX: number;
    swimZoneY: number;
    swimZoneW: number;
    swimZoneH: number;
    fishW: number;
    fishH: number;
    sourceAngle: number;
    tailFlex: {
      tailBendScale: number;
      tailTipBendScale: number;
      headBendScale: number;
    };
    turnDistort: {
      squashGain: number;
      bulgeGain: number;
    };
  };
};

export function RoamerCapturedFishCanvas({
  entry,
  swapProgress,
  releaseProgress,
  image,
  maskImage,
  overlayMaskImage,
  renderProps,
}: RoamerCapturedFishCanvasProps) {
  const { spawn, runtime } = entry;
  /** Bubble clip handles visibility — never clamp captured fish to swim zone. */
  const captureFreeBounds = useSharedValue(true);

  const cloneOpacity = useDerivedValue(() =>
    Math.min(1, swapProgress.value * 2.5) * (1 - releaseProgress.value),
  );

  const growT = useDerivedValue(
    () => swapProgress.value * (1 - releaseProgress.value),
  );

  const fishWScale = useDerivedValue(() =>
    lerp(1, BUBBLE_FISH_SCALE, growT.value),
  );

  const shadowOffsetX = useDerivedValue(() =>
    lerp(
      ROAMER_SHADOW_OFFSET_X,
      ROAMER_SHADOW_OFFSET_X * BUBBLE_SHADOW_OFFSET_MULT,
      growT.value,
    ),
  );

  const shadowOffsetY = useDerivedValue(() =>
    lerp(
      ROAMER_SHADOW_OFFSET_Y,
      ROAMER_SHADOW_OFFSET_Y * BUBBLE_SHADOW_OFFSET_MULT,
      growT.value,
    ),
  );

  const fishState = useMemo(
    () => ({
      x: runtime.x,
      y: runtime.y,
      angle: runtime.angle,
      amplitude: runtime.amplitude,
      turnArc: runtime.turnArc,
      wavePhase: runtime.wavePhase,
      finSquashLeft: runtime.finSquashLeft,
      finSquashRight: runtime.finSquashRight,
      finVariantLeft: runtime.finVariantLeft,
      finVariantRight: runtime.finVariantRight,
    }),
    [runtime],
  );

  return (
    <>
      <Group opacity={cloneOpacity}>
        <RoamerShadowInstance
          image={image}
          maskImage={maskImage}
          overlayMaskImage={overlayMaskImage}
          spotColor={spawn.spotColor}
          bodyColor={spawn.bodyColor}
          bodyTintStrength={spawn.bodyTintStrength}
          overlayColor={spawn.overlayColor}
          overlayStrength={spawn.overlayStrength}
          {...renderProps}
          phase={spawn.phase}
          state={fishState}
          fishWScale={fishWScale}
          freeBounds={captureFreeBounds}
          offsetX={shadowOffsetX}
          offsetY={shadowOffsetY}
          shadowColor={ROAMER_SHADOW_COLOR}
          shadowOpacity={ROAMER_SHADOW_OPACITY}
          shadowSoftness={ROAMER_SHADOW_SOFTNESS}
        />
        <RoamerInstance
          image={image}
          maskImage={maskImage}
          overlayMaskImage={overlayMaskImage}
          spotColor={spawn.spotColor}
          bodyColor={spawn.bodyColor}
          bodyTintStrength={spawn.bodyTintStrength}
          overlayColor={spawn.overlayColor}
          overlayStrength={spawn.overlayStrength}
          {...renderProps}
          phase={spawn.phase}
          state={fishState}
          fishWScale={fishWScale}
          freeBounds={captureFreeBounds}
        />
      </Group>
    </>
  );
}
