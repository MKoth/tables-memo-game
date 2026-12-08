import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BackHeading } from '../ui/ChalkUI';
import { ChalkOutline } from '../ui/ChalkOutline';
import { ChalkText } from '../ui/ChalkText';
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
      <ChalkText style={styles.help}>Tap a card to preview the screen shown after a learning session.</ChalkText>
      {variants.map(item => <Pressable key={item.key} onPress={() => onSelect(item.key)} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
        <ChalkOutline color="#c9c7bd" radius={16} strokeWidth={1.5} /><View style={styles.icon}><ChalkOutline color={chalk.yellow} radius={13} strokeWidth={2} /><Text style={styles.iconText}>{item.icon}</Text></View><View style={styles.copy}><ChalkText style={styles.title}>{item.title}</ChalkText><ChalkText style={styles.subtitle}>{item.subtitle}</ChalkText></View><Text style={styles.arrow}>›</Text>
      </Pressable>)}
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' }, list: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 30 }, help: { color: chalk.muted, fontSize: 15, fontStyle: 'italic', marginBottom: 18 }, card: { position: 'relative', minHeight: 90, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 16, marginBottom: 12, backgroundColor: chalk.panel }, icon: { position: 'relative', width: 52, height: 52, borderRadius: 13, justifyContent: 'center', alignItems: 'center' }, iconText: { color: chalk.yellow, fontSize: 27 }, copy: { flex: 1 }, title: { color: chalk.paper, fontSize: 19, fontWeight: '800', fontStyle: 'italic' }, subtitle: { color: chalk.muted, fontSize: 13, marginTop: 4 }, arrow: { color: chalk.muted, fontSize: 26 }, pressed: { opacity: 0.6 },
});
