import { useState } from 'react';
import { Canvas, Rect, Shader } from '@shopify/react-native-skia';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { chalkColorUniform, chalkEffect } from './materials/chalkShader';

export function ChalkFill({ color, opacity = 1, style }: { color: string; opacity?: number; style: StyleProp<ViewStyle> }) {
  const [size, setSize] = useState({ width: 0, height: 0 });

  return <View style={[style, styles.wrapper]} onLayout={event => {
    const { width, height } = event.nativeEvent.layout;
    if (size.width !== width || size.height !== height) setSize({ width, height });
  }}>
    {chalkEffect && size.width > 0 && size.height > 0 ? <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
      <Rect x={0} y={0} width={size.width} height={size.height}>
        <Shader source={chalkEffect} uniforms={{
          chalkColor: chalkColorUniform(color),
          opacity,
          grainIntensity: 0.8,
          grainScale: 0.42,
          roughness: 0.45,
          variation: 0.3,
        }} />
      </Rect>
    </Canvas> : null}
  </View>;
}

const styles = StyleSheet.create({ wrapper: { backgroundColor: 'transparent' } });
