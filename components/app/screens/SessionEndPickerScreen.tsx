import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BackHeading } from '../ui/ChalkUI';
import { chalk } from '../ui/theme';
import { SessionEndVariant } from './SessionEndScreen';

const variants: { key: SessionEndVariant; title: string; subtitle: string; icon: string }[] = [
  { key: 'exercise', title: 'Exercise learned', subtitle: 'Do you think you’ve learned it?', icon: '✓' },
  { key: 'word', title: 'Word learned', subtitle: 'Time for a new word?', icon: '✦' },
  { key: 'lesson', title: 'New lesson', subtitle: 'Ready for a new lesson?', icon: '▣' },
];

export function SessionEndPickerScreen({ onBack, onSelect }: { onBack: () => void; onSelect: (variant: SessionEndVariant) => void }) {
  return <View style={styles.screen}>
    <BackHeading title="Session-end screens" count="Choose a preview" onBack={onBack} />
    <ScrollView contentContainerStyle={styles.list}>
      <Text style={styles.help}>Tap a card to preview the screen shown after a learning session.</Text>
      {variants.map(item => <Pressable key={item.key} onPress={() => onSelect(item.key)} style={styles.card}>
        <View style={styles.icon}><Text style={styles.iconText}>{item.icon}</Text></View><View style={styles.copy}><Text style={styles.title}>{item.title}</Text><Text style={styles.subtitle}>{item.subtitle}</Text></View><Text style={styles.arrow}>›</Text>
      </Pressable>)}
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' }, list: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 30 }, help: { color: chalk.muted, fontSize: 15, fontStyle: 'italic', marginBottom: 18 }, card: { minHeight: 90, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderWidth: 1.5, borderColor: '#c9c7bd', borderRadius: 16, marginBottom: 12, backgroundColor: chalk.panel }, icon: { width: 52, height: 52, borderRadius: 13, borderWidth: 2, borderColor: chalk.yellow, justifyContent: 'center', alignItems: 'center' }, iconText: { color: chalk.yellow, fontSize: 27 }, copy: { flex: 1 }, title: { color: chalk.paper, fontSize: 19, fontWeight: '800', fontStyle: 'italic' }, subtitle: { color: chalk.muted, fontSize: 13, marginTop: 4 }, arrow: { color: chalk.muted, fontSize: 26 },
});
