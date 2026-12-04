import type { PropsWithChildren } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { chalkCatAssets } from './assets';

export function BlackboardBackground({ children }: PropsWithChildren) {
  return <View style={styles.container}>
    <Image source={chalkCatAssets.blackboard} resizeMode="repeat" style={StyleSheet.absoluteFill} />
    <View style={styles.content}>{children}</View>
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#202426' },
  content: { flex: 1 },
});
