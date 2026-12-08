import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChalkOutline } from '../ui/ChalkOutline';
import { ChalkIcon } from '../ui/ChalkIcon';
import { ChalkText } from '../ui/ChalkText';
import { chalk } from '../ui/theme';

export type SessionEndVariant = 'lesson' | 'word' | 'exercise';

const variants: Record<SessionEndVariant, { title: string; subtitle: string; label: string; symbol: string }> = {
  lesson: { label: 'Ser vs estar · new lesson', title: 'Ready for a new lesson?', subtitle: 'Start with the cat’s video, or read the same lesson as text.', symbol: '▣' },
  word: { label: 'Hidden word · Prepositions', title: 'Do you think you’ve learned it?', subtitle: '12 times done · 9 with no mistakes', symbol: '☕' },
  exercise: { label: 'Hidden word · Prepositions', title: 'Time for a new word?', subtitle: 'You’ve got soñar con right 5 times in a row here.', symbol: '✿' },
};

export function SessionEndScreen({ variant, onContinue }: { variant: SessionEndVariant; onContinue: () => void }) {
  const screen = variants[variant];
  return <View style={styles.screen}>
    <View style={styles.context}><Text style={styles.contextSymbol}>{screen.symbol}</Text><ChalkText style={styles.contextLabel}>{screen.label}</ChalkText></View>
    <ChalkText style={styles.title}>{screen.title}</ChalkText>
    <ChalkText style={styles.subtitle}>{screen.subtitle}</ChalkText>
    {variant === 'lesson' ? <>
      <Pressable onPress={onContinue} style={({ pressed }) => [styles.action, styles.primary, pressed && styles.pressed]}><ChalkOutline color={chalk.mint} radius={28} strokeWidth={2} /><ChalkText style={styles.primaryText}>Watch the video</ChalkText><ChalkText style={styles.actionSubtitle}>the cat explains it on the blackboard</ChalkText></Pressable>
      <Pressable onPress={onContinue} style={({ pressed }) => [styles.action, pressed && styles.pressed]}><ChalkOutline color={chalk.muted} radius={28} strokeWidth={2} /><ChalkText style={styles.secondaryText}>Read the text</ChalkText><ChalkText style={styles.actionSubtitle}>the same lesson, in writing</ChalkText></Pressable>
    </> : variant === 'word' ? <>
      <Pressable onPress={onContinue} style={({ pressed }) => [styles.action, styles.primary, pressed && styles.pressed]}><ChalkOutline color={chalk.mint} radius={28} strokeWidth={2} /><View style={styles.primaryTitleRow}><ChalkIcon name="check" size={20} color={chalk.mint} /><ChalkText style={styles.primaryText}>Yes, I’ve learned it</ChalkText></View><ChalkText style={styles.actionSubtitle}>moves to Learned</ChalkText></Pressable>
      <Pressable onPress={onContinue} style={({ pressed }) => [styles.action, pressed && styles.pressed]}><ChalkOutline color={chalk.muted} radius={28} strokeWidth={2} /><ChalkText style={styles.secondaryText}>Not yet</ChalkText><ChalkText style={styles.actionSubtitle}>keep practising</ChalkText></Pressable>
    </> : <>
      <Pressable onPress={onContinue} style={({ pressed }) => [styles.action, styles.primary, pressed && styles.pressed]}><ChalkOutline color={chalk.mint} radius={28} strokeWidth={2} /><ChalkText style={styles.primaryText}>Swap in pensar en</ChalkText><ChalkText style={styles.actionSubtitle}>the exercise goes on with a new word</ChalkText></Pressable>
      <Pressable onPress={onContinue} style={({ pressed }) => [styles.action, pressed && styles.pressed]}><ChalkOutline color={chalk.muted} radius={28} strokeWidth={2} /><ChalkText style={styles.secondaryText}>Keep soñar con</ChalkText></Pressable>
    </>}
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent', justifyContent: 'center', paddingHorizontal: 24 }, pressed: { opacity: 0.6 },
  context: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginBottom: 28 }, contextSymbol: { color: chalk.paper, fontSize: 17, fontWeight: '700', fontStyle: 'italic' }, contextLabel: { color: chalk.paper, fontSize: 17, fontWeight: '700', fontStyle: 'italic', marginLeft: 8 },
  title: { color: chalk.yellow, fontSize: 35, fontWeight: '800', fontStyle: 'italic', textAlign: 'center' },
  subtitle: { color: chalk.muted, fontSize: 16, fontStyle: 'italic', textAlign: 'center', marginVertical: 24 },
  action: { position: 'relative', borderRadius: 28, padding: 18, alignItems: 'center', marginBottom: 14 },
  primary: { borderColor: chalk.mint, backgroundColor: 'rgba(85, 209, 183, 0.1)' },
  primaryText: { color: chalk.mint, fontSize: 23, fontStyle: 'italic', fontWeight: '800', textAlign: 'center' }, primaryTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  secondaryText: { color: chalk.paper, fontSize: 22, fontStyle: 'italic', fontWeight: '800', textAlign: 'center' },
  actionSubtitle: { color: chalk.muted, fontSize: 13, fontStyle: 'italic', textAlign: 'center', marginTop: 6 },
});
