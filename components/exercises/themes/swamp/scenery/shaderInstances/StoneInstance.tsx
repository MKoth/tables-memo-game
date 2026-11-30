import React, { useMemo } from 'react';
import {
  ImageShader,
  Rect,
  Shader,
  Skia,
  type SkImage,
  type SkRuntimeEffect,
} from '@shopify/react-native-skia';
import {
  MAX_STONE_VORONOI_LAYERS,
  STONE_SKSL,
  stoneDefaults,
} from '../../shaders/stone.sksl';
import { MAX_WAVES_PER_SPRITE } from '../../shaders/waterWaves';

function compileStoneEffect(): SkRuntimeEffect {
  const effect = Skia.RuntimeEffect.Make(STONE_SKSL);
  if (!effect) {
    throw new Error('Failed to compile stone shader');
  }
  return effect;
}

const stoneEffect = compileStoneEffect();

function padArray(arr: readonly number[], fill = 0): number[] {
  return [...arr, ...Array(Math.max(0, MAX_STONE_VORONOI_LAYERS - arr.length)).fill(fill)];
}

function padTintChannel(
  tints: readonly (readonly [number, number, number])[],
  channel: 0 | 1 | 2,
  fill = 1,
): number[] {
  return padArray(
    tints.map(t => t[channel]),
    fill,
  );
}

const {
  switchRate,
  underwaterTint,
  underwaterTintStrength,
  underwaterDepthStrength,
  voronoiCount,
  voronoiScale,
  voronoiIntensity,
  voronoiSharpness,
  voronoiClusterAmp,
  voronoiClusterFreq,
  voronoiTint,
  shadowStrength,
  shadowStart,
  shadowEnd,
  wobbleFreq,
  wobbleAmp,
  wobbleSpeed,
} = stoneDefaults;

const paddedVoronoiScale = padArray(voronoiScale);
const paddedVoronoiIntensity = padArray(voronoiIntensity);
const paddedVoronoiSharpness = padArray(voronoiSharpness);
const paddedVoronoiClusterAmp = padArray(voronoiClusterAmp);
const paddedVoronoiClusterFreq = padArray(voronoiClusterFreq);
const paddedVoronoiTintR = padTintChannel(voronoiTint, 0);
const paddedVoronoiTintG = padTintChannel(voronoiTint, 1);
const paddedVoronoiTintB = padTintChannel(voronoiTint, 2);
const underwaterTintUniform = [...underwaterTint] as [number, number, number];

/**
 * Frozen wave response — stones no longer score nearby ripples per frame.
 * This removes 25 per-frame uniform rebuilds (and their Skia-side
 * string-keyed map conversions) at the cost of stones not rippling on tap.
 */
const EMPTY_WAVE_CENTERS = Array(MAX_WAVES_PER_SPRITE * 2).fill(0);
const EMPTY_WAVE_VALUES = Array(MAX_WAVES_PER_SPRITE).fill(0);

export type StoneInstanceProps = {
  image: SkImage;
  x: number;
  y: number;
  width: number;
  height: number;
  screenWidth: number;
  screenHeight: number;
  shadowStrength?: number;
};

export function StoneInstance({
  image,
  x,
  y,
  width,
  height,
  screenWidth,
  screenHeight,
  shadowStrength: shadowStrengthProp = shadowStrength,
}: StoneInstanceProps) {
  const uniforms = useMemo(
    () => ({
      iTime: 0,
      iResolution: [screenWidth, screenHeight] as [number, number],
      switchRate,
      floorX: x,
      floorY: y,
      floorW: width,
      floorH: height,
      underwaterTint: underwaterTintUniform,
      underwaterTintStrength,
      underwaterDepthStrength,
      voronoiCount,
      voronoiScale: paddedVoronoiScale,
      voronoiIntensity: paddedVoronoiIntensity,
      voronoiSharpness: paddedVoronoiSharpness,
      voronoiClusterAmp: paddedVoronoiClusterAmp,
      voronoiClusterFreq: paddedVoronoiClusterFreq,
      voronoiTintR: paddedVoronoiTintR,
      voronoiTintG: paddedVoronoiTintG,
      voronoiTintB: paddedVoronoiTintB,
      shadowStrength: shadowStrengthProp,
      shadowStart,
      shadowEnd,
      aspectRatio: width / height,
      wobbleFreq,
      wobbleAmp,
      wobbleSpeed,
      waveCenters: EMPTY_WAVE_CENTERS,
      waveRadii: EMPTY_WAVE_VALUES,
      waveStrengths: EMPTY_WAVE_VALUES,
      waveWidths: EMPTY_WAVE_VALUES,
      waveCount: 0,
      waveDecay: 0,
    }),
    [x, y, width, height, screenWidth, screenHeight, shadowStrengthProp],
  );

  return (
    <Rect x={x} y={y} width={width} height={height}>
      <Shader source={stoneEffect} uniforms={uniforms}>
        <ImageShader
          image={image}
          x={x}
          y={y}
          width={width}
          height={height}
          fit="fill"
          tx="clamp"
          ty="clamp"
        />
      </Shader>
    </Rect>
  );
}
