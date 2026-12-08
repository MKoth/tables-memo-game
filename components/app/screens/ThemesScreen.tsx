import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { ChalkOutline } from '../ui/ChalkOutline';
import { ChalkText } from '../ui/ChalkText';
import { chalk } from '../ui/theme';

export type ThemeChoice = 'undersea' | 'flowerGarden' | 'swamp' | 'random';

const options: { key: ThemeChoice; title: string; emoji: string; subtitle?: string }[] = [
  { key: 'undersea', title: 'Undersea', emoji: '🐠' },
  { key: 'flowerGarden', title: 'Flower Garden', emoji: '🌼' },
  { key: 'swamp', title: 'Swamp', emoji: '🐸' },
  { key: 'random', title: 'Random each session', emoji: '🎲', subtitle: 'Picks Undersea, Flower Garden or Swamp at the start of each session' },
];

export function ThemesScreen({ selected, onSelect }: {
  selected: ThemeChoice;
  onSelect: (theme: ThemeChoice) => void;
}) {
  return <Animated.View entering={FadeIn.duration(320)} style={styles.page}>
    <ChalkText style={styles.title}>Themes</ChalkText>
    {options.map(item => {
      const active = selected === item.key;
      return <Pressable key={item.key} accessibilityRole="radio" accessibilityState={{ checked: active }} onPress={() => onSelect(item.key)} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
        <ChalkOutline color={active ? chalk.yellow : chalk.line} radius={16} strokeWidth={active ? 2 : 1} />
        <View style={styles.radioOuter}>
          {active ? <View style={styles.radioDot} /> : null}
        </View>
        <Text style={styles.emoji}>{item.emoji}</Text>
        <View style={styles.copy}>
          <ChalkText style={[styles.label, active && styles.labelActive]}>{item.title}</ChalkText>
          {item.subtitle ? <ChalkText style={styles.subtitle}>{item.subtitle}</ChalkText> : null}
        </View>
      </Pressable>;
    })}
  </Animated.View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 24, backgroundColor: 'transparent' },
  title: { color: chalk.yellow, fontSize: 36, fontWeight: '800', fontStyle: 'italic', marginBottom: 24 },
  row: { position: 'relative', flexDirection: 'row', padding: 18, borderRadius: 16, alignItems: 'center', marginBottom: 12, gap: 12 },
  pressed: { opacity: 0.6 },
  radioOuter: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: chalk.muted, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: chalk.yellow },
  emoji: { color: chalk.yellow, fontSize: 24, width: 40, textAlign: 'center' },
  copy: { flex: 1 },
  label: { color: chalk.paper, fontSize: 18, fontWeight: '700', fontStyle: 'italic' },
  labelActive: { color: chalk.yellow },
  subtitle: { color: chalk.muted, fontSize: 13, marginTop: 4, fontStyle: 'italic' },
});
