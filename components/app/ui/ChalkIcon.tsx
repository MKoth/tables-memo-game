import { Canvas, Group, Path, Shader } from '@shopify/react-native-skia';
import { useContext } from 'react';
import { AssetGateVisibilityContext } from './AssetGateContext';
import { chalkColorUniform, chalkEffect, paperInkEffect } from './materials/chalkShader';

export type ChalkIconName = 'check' | 'play' | 'clock' | 'info' | 'chevronDown' | 'plus' | 'minus' | 'wifiOff';

const iconPaths: Record<ChalkIconName, string[]> = {
  check: ['M20 6 9 17l-5-5'],
  play: ['M8 5v14l11-7z'],
  clock: ['M12 8v4l3 3', 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z'],
  info: ['M12 16v-4', 'M12 8h.01', 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z'],
  chevronDown: ['m6 9 6 6 6-6'],
  plus: ['M5 12h14', 'M12 5v14'],
  minus: ['M5 12h14'],
  wifiOff: ['M1 1l22 22', 'M16.72 11.06A10.94 10.94 0 0 1 19 12.55', 'M5 12.55a10.94 10.94 0 0 1 5.17-2.39', 'M10.71 5.05A16 16 0 0 1 22.58 9', 'M1.42 9a15.91 15.91 0 0 1 4.7-2.88', 'M8.53 16.11a6 6 0 0 1 6.95 0', 'M12 20h.01'],
};

export function ChalkIcon({ name, size, color, material = 'chalk', strokeWidth = 2 }: { name: ChalkIconName; size: number; color: string; material?: 'chalk' | 'paperInk'; strokeWidth?: number }) {
  const scale = size / 24;
  const effect = material === 'paperInk' ? paperInkEffect : chalkEffect;
  const assetGateVisible = useContext(AssetGateVisibilityContext);

  return <Canvas key={`chalk-icon-${assetGateVisible}`} style={{ width: size, height: size }} pointerEvents="none">
    {effect ? <Group transform={[{ scale }]}>
      {iconPaths[name].map(path => <Path key={path} path={path} style="stroke" strokeWidth={strokeWidth} strokeCap="round" strokeJoin="round">
        <Shader source={effect} uniforms={{
          chalkColor: chalkColorUniform(color),
          opacity: 1,
          grainIntensity: 1.15,
          grainScale: 0.42,
          roughness: 0.55,
          variation: 0.4,
        }} />
      </Path>)}
    </Group> : null}
  </Canvas>;
}
