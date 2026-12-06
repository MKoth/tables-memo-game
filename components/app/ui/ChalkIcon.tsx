import { Canvas, Group, Path, Shader } from '@shopify/react-native-skia';
import { chalkColorUniform, chalkEffect } from './materials/chalkShader';

export type ChalkIconName = 'check' | 'play' | 'clock' | 'info';

const iconPaths: Record<ChalkIconName, string[]> = {
  check: ['M20 6 9 17l-5-5'],
  play: ['M8 5v14l11-7z'],
  clock: ['M12 8v4l3 3', 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z'],
  info: ['M12 16v-4', 'M12 8h.01', 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z'],
};

export function ChalkIcon({ name, size, color }: { name: ChalkIconName; size: number; color: string }) {
  const scale = size / 24;
  const effect = chalkEffect;

  return <Canvas style={{ width: size, height: size }} pointerEvents="none">
    {effect ? <Group transform={[{ scale }]}>
      {iconPaths[name].map(path => <Path key={path} path={path} style="stroke" strokeWidth={2} strokeCap="round" strokeJoin="round">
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
