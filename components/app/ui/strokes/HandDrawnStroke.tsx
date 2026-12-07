import { useId, useMemo, useState } from 'react';
import { Canvas, Path, Shader } from '@shopify/react-native-skia';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { chalkColorUniform, chalkStrokeEffect, paperInkStrokeEffect } from '../materials/chalkShader';
import { hashStrokeSeed, makeHandDrawnStrokePath } from './strokeGeometry';
import { chalkStrokePresets, type ChalkStrokeStyle } from './strokePresets';

type HandDrawnStrokeProps = {
  color: string;
  strokeWidth: number;
  shape?: 'line' | 'roundedRect';
  radius?: number;
  styleType?: ChalkStrokeStyle;
  seed?: string | number;
  opacity?: number;
  material?: 'chalk' | 'paperInk';
  style?: StyleProp<ViewStyle>;
};

export function HandDrawnStroke({
  color,
  strokeWidth,
  shape = 'line',
  radius = 0,
  styleType = 'chalkClean',
  seed,
  opacity = 1,
  material = 'chalk',
  style,
}: HandDrawnStrokeProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const id = useId();
  const stableSeed = typeof seed === 'number' ? seed : hashStrokeSeed(seed ?? id);
  const preset = chalkStrokePresets[styleType];
  const washAxis = shape === 'line' && size.height > size.width ? [0, 1] : [1, 0];
  const path = useMemo(() => makeHandDrawnStrokePath({
    width: size.width,
    height: size.height,
    strokeWidth,
    radius,
    style: styleType,
    seed: stableSeed,
    shape,
  }), [radius, shape, size.height, size.width, stableSeed, strokeWidth, styleType]);
  const effect = material === 'paperInk' ? paperInkStrokeEffect : chalkStrokeEffect;

  return <View pointerEvents="none" style={[style, styles.wrapper]} onLayout={event => {
    const { width, height } = event.nativeEvent.layout;
    if (size.width !== width || size.height !== height) setSize({ width, height });
  }}>
    {effect && path ? <Canvas style={StyleSheet.absoluteFill}>
      <Path path={path} fillType="evenOdd">
        <Shader source={effect} uniforms={{
          chalkColor: chalkColorUniform(color),
          opacity,
          grainIntensity: preset.grainIntensity,
          grainScale: preset.grainScale,
          roughness: preset.roughness,
          edgeIrregularity: preset.edgeIrregularity,
          opacityVariation: preset.opacityVariation,
          size: [size.width, size.height],
          washAxis,
          rightWash: preset.rightWash,
          endWash: shape === 'line' ? preset.endWash : 0,
        }} />
      </Path>
    </Canvas> : null}
  </View>;
}

const styles = StyleSheet.create({ wrapper: { backgroundColor: 'transparent' } });
