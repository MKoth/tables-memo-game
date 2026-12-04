import { Pressable, StyleSheet, Text, View } from 'react-native';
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
    <Text style={styles.context}>{screen.symbol}  {screen.label}</Text>
    <Text style={styles.title}>{screen.title}</Text>
    <Text style={styles.subtitle}>{screen.subtitle}</Text>
    {variant === 'lesson' ? <>
      <Pressable onPress={onContinue} style={[styles.action, styles.primary]}><Text style={styles.primaryText}>Watch the video</Text><Text style={styles.actionSubtitle}>the cat explains it on the blackboard</Text></Pressable>
      <Pressable onPress={onContinue} style={styles.action}><Text style={styles.secondaryText}>Read the text</Text><Text style={styles.actionSubtitle}>the same lesson, in writing</Text></Pressable>
    </> : variant === 'word' ? <>
      <Pressable onPress={onContinue} style={[styles.action, styles.primary]}><Text style={styles.primaryText}>✓ Yes, I’ve learned it</Text><Text style={styles.actionSubtitle}>moves to Learned</Text></Pressable>
      <Pressable onPress={onContinue} style={styles.action}><Text style={styles.secondaryText}>Not yet</Text><Text style={styles.actionSubtitle}>keep practising</Text></Pressable>
    </> : <>
      <Pressable onPress={onContinue} style={[styles.action, styles.primary]}><Text style={styles.primaryText}>Swap in pensar en</Text><Text style={styles.actionSubtitle}>the exercise goes on with a new word</Text></Pressable>
      <Pressable onPress={onContinue} style={styles.action}><Text style={styles.secondaryText}>Keep soñar con</Text></Pressable>
    </>}
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent', justifyContent: 'center', paddingHorizontal: 24 },
  context: { color: chalk.paper, fontSize: 17, fontWeight: '700', fontStyle: 'italic', textAlign: 'center', marginBottom: 28 },
  title: { color: chalk.yellow, fontSize: 35, fontWeight: '800', fontStyle: 'italic', textAlign: 'center' },
  subtitle: { color: chalk.muted, fontSize: 16, fontStyle: 'italic', textAlign: 'center', marginVertical: 24 },
  action: { borderWidth: 2, borderColor: chalk.muted, borderRadius: 28, padding: 18, alignItems: 'center', marginBottom: 14 },
  primary: { borderColor: chalk.mint, backgroundColor: 'rgba(85, 209, 183, 0.1)' },
  primaryText: { color: chalk.mint, fontSize: 23, fontStyle: 'italic', fontWeight: '800', textAlign: 'center' },
  secondaryText: { color: chalk.paper, fontSize: 22, fontStyle: 'italic', fontWeight: '800', textAlign: 'center' },
  actionSubtitle: { color: chalk.muted, fontSize: 13, fontStyle: 'italic', textAlign: 'center', marginTop: 6 },
});
