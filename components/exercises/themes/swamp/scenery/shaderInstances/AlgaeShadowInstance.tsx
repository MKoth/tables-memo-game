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
  ALGAE_DEFORM_SKSL,
  algaeDeformDefaults,
} from '../../shaders/algaeDeform.sksl';
import { MAX_WAVES_PER_SPRITE } from '../../shaders/waterWaves';

function compileAlgaeEffect(): SkRuntimeEffect {
  const effect = Skia.RuntimeEffect.Make(ALGAE_DEFORM_SKSL);
  if (!effect) {
    throw new Error('Failed to compile algae deform shader');
  }
  return effect;
}

const algaeEffect = compileAlgaeEffect();
const EMPTY_WAVE_CENTERS = Array(MAX_WAVES_PER_SPRITE * 2).fill(0);
const EMPTY_WAVE_VALUES = Array(MAX_WAVES_PER_SPRITE).fill(0);

export type AlgaeShadowInstanceProps = {
  image: SkImage;
  x: number;
  y: number;
  width: number;
  height: number;
  offsetX?: number;
  offsetY?: number;
  shadowColor?: readonly [number, number, number];
  shadowOpacity?: number;
  currentAngle?: number;
  waveAmplitude?: number;
  waveFreq?: number;
  waveSpeed?: number;
  phase?: number;
};

export function AlgaeShadowInstance({
  image,
  x,
  y,
  width,
  height,
  offsetX = -20,
  offsetY = 20,
  shadowColor = algaeDeformDefaults.shadowColor,
  shadowOpacity = algaeDeformDefaults.shadowOpacity,
  currentAngle = algaeDeformDefaults.currentAngle,
  waveAmplitude = algaeDeformDefaults.waveAmplitude,
  waveFreq = algaeDeformDefaults.waveFreq,
  waveSpeed = algaeDeformDefaults.waveSpeed,
  phase = algaeDeformDefaults.phase,
}: AlgaeShadowInstanceProps) {
  // Shift the entire rect by offset — shadow renders at a displaced position
  const shiftedX = x + offsetX;
  const shiftedY = y + offsetY;

  // Frozen shadow — same deform as the live algae but evaluated once.
  // The shadow tracks position via static props; losing the sway ripple
  // removes one per-frame uniform rebuild per algae instance.
  const uniforms = useMemo(() => {
    const shadowColorUniform = [...shadowColor] as [number, number, number];
    const currentDirUniform = [Math.cos(currentAngle), Math.sin(currentAngle)] as [
      number,
      number,
    ];
    const currentPerpUniform = [-Math.sin(currentAngle), Math.cos(currentAngle)] as [
      number,
      number,
    ];
    return {
      iTime: 0,
      algaeX: shiftedX,
      algaeY: shiftedY,
      algaeW: width,
      algaeH: height,
      currentDir: currentDirUniform,
      currentPerp: currentPerpUniform,
      waveAmplitude,
      waveFreq,
      waveSpeed,
      phase,
      beamIntensity: 0,
      beamSharpness: algaeDeformDefaults.beamSharpness,
      beamDistortion: algaeDeformDefaults.beamDistortion,
      beamSpeed: algaeDeformDefaults.beamSpeed,
      beamPhase: algaeDeformDefaults.beamPhase,
      beamTint: algaeDeformDefaults.beamTint,
      renderMode: 1,
      shadowColor: shadowColorUniform,
      shadowOpacity,
      wobbleFreq: algaeDeformDefaults.wobbleFreq,
      wobbleAmp: algaeDeformDefaults.wobbleAmp,
      wobbleSpeed: algaeDeformDefaults.wobbleSpeed,
      waveCenters: EMPTY_WAVE_CENTERS,
      waveRadii: EMPTY_WAVE_VALUES,
      waveStrengths: EMPTY_WAVE_VALUES,
      waveWidths: EMPTY_WAVE_VALUES,
      waveCount: 0,
      waveDecay: 0.0015,
    };
  }, [
    shiftedX,
    shiftedY,
    width,
    height,
    shadowColor,
    shadowOpacity,
    currentAngle,
    waveAmplitude,
    waveFreq,
    waveSpeed,
    phase,
  ]);

  return (
    <Rect x={shiftedX} y={shiftedY} width={width} height={height}>
      <Shader source={algaeEffect} uniforms={uniforms}>
        <ImageShader
          image={image}
          x={shiftedX}
          y={shiftedY}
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
