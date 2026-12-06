import type { PropsWithChildren } from 'react';
import { Canvas, Fill, ImageShader, useImage } from '@shopify/react-native-skia';
import { StyleSheet, View } from 'react-native';
import { chalkCatAssets } from './assets';

export function BlackboardBackground({ children }: PropsWithChildren) {
  const texture = useImage(chalkCatAssets.blackboard);

  return <View style={styles.container}>
    {texture ? <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
      <Fill>
        <ImageShader image={texture} tx="repeat" ty="repeat" />
      </Fill>
    </Canvas> : null}
    <View style={styles.content}>{children}</View>
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#202426' },
  content: { flex: 1 },
});
