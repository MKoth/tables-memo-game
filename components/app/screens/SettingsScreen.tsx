import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { ChalkFill } from '../ui/ChalkFill';
import { ChalkIcon } from '../ui/ChalkIcon';
import { ChalkOutline } from '../ui/ChalkOutline';
import { ChalkText } from '../ui/ChalkText';
import { HandDrawnStroke } from '../ui/strokes/HandDrawnStroke';
import { chalk } from '../ui/theme';

type ExerciseSetting = { id: string; title: string; enabled: boolean; doneAfter: number };

export function SettingsScreen({ onOffline }: { onOffline: () => void }) {
  const [learnedAfter, setLearnedAfter] = useState(5);
  const [exercises, setExercises] = useState<ExerciseSetting[]>([
    { id: 'hidden', title: 'Hidden word', enabled: true, doneAfter: 4 },
    { id: 'translate', title: 'Translate', enabled: true, doneAfter: 4 },
    { id: 'bubbles', title: 'Bubble letters', enabled: true, doneAfter: 5 },
    { id: 'match', title: 'Match', enabled: false, doneAfter: 3 },
    { id: 'sentence', title: 'Sentence transformation', enabled: true, doneAfter: 4 },
    { id: 'variant', title: 'Choose the form', enabled: true, doneAfter: 4 },
    { id: 'spelling', title: 'Spell the translation', enabled: true, doneAfter: 4 },
  ]);
  const [perSession, setPerSession] = useState(10);
  const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
  const toggleExercise = (id: string) => setExercises(current => current.map(item => item.id === id ? { ...item, enabled: !item.enabled } : item));
  const stepExercise = (id: string, delta: number) => setExercises(current => current.map(item => item.id === id ? { ...item, doneAfter: clamp(item.doneAfter + delta, 1, 20) } : item));
  return <Animated.View entering={FadeIn.duration(320)} style={styles.screen}><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.page}>
    <ChalkText style={styles.title}>Settings</ChalkText>
    <HandDrawnStroke color={chalk.yellow} strokeWidth={3} shape="line" styleType="chalkSketch" seed="settings-heading-rule" style={styles.rule} />
    <ChalkText style={styles.sectionLabel}>LEARNING RULES</ChalkText>
    <View style={styles.card}>
      <ChalkOutline color={chalk.line} radius={16} strokeWidth={1.5} />
      <View style={styles.row}>
        <ChalkText style={styles.rowLabel}>A word is learned after</ChalkText>
        <Stepper value={learnedAfter} onDec={() => setLearnedAfter(value => clamp(value - 1, 1, 20))} onInc={() => setLearnedAfter(value => clamp(value + 1, 1, 20))} />
      </View>
    </View>
    <ChalkText style={styles.sectionLabel}>EXERCISE TYPES</ChalkText>
    <View style={styles.card}>
      <ChalkOutline color={chalk.line} radius={16} strokeWidth={1.5} />
      <View style={styles.cardHead}>
        <ChalkText style={styles.cardHeadLabel}>Done for good after</ChalkText>
      </View>
      {exercises.map(item => <View key={item.id} style={[styles.exerciseRow, styles.rowShader]}>
        <Pressable accessibilityRole="switch" accessibilityState={{ checked: item.enabled }} onPress={() => toggleExercise(item.id)} style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}>
          <ChalkOutline color={item.enabled ? chalk.mint : chalk.muted} radius={15} strokeWidth={1.5} />
          <View style={[styles.knob, item.enabled ? styles.knobOn : styles.knobOff]} />
        </Pressable>
        <ChalkText style={[styles.exerciseName, !item.enabled && styles.exerciseNameOff]}>{item.title}</ChalkText>
        <Stepper value={item.doneAfter} dimmed={!item.enabled} onDec={() => stepExercise(item.id, -1)} onInc={() => stepExercise(item.id, 1)} />
        <ChalkFill color="#50585b" style={styles.rowRule} />
      </View>)}
    </View>
    <ChalkText style={styles.sectionLabel}>SESSIONS</ChalkText>
    <View style={styles.card}>
      <ChalkOutline color={chalk.line} radius={16} strokeWidth={1.5} />
      <View style={styles.row}>
        <ChalkText style={styles.rowLabel}>Exercises per session</ChalkText>
        <Stepper value={perSession} onDec={() => setPerSession(value => clamp(value - 1, 1, 30))} onInc={() => setPerSession(value => clamp(value + 1, 1, 30))} />
      </View>
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel="Open offline" onPress={onOffline} style={({ pressed }) => [styles.card, styles.menuCard, pressed && styles.pressed]}>
      <ChalkOutline color={chalk.line} radius={16} strokeWidth={1.5} />
      <ChalkIcon name="wifiOff" size={22} color={chalk.muted} />
      <ChalkText style={styles.rowLabel}>Offline</ChalkText>
      <ChalkText style={styles.menuArrow}>›</ChalkText>
    </Pressable>
  </ScrollView></Animated.View>;
}

function Stepper({ value, onDec, onInc, dimmed = false }: {
  value: number;
  onDec: () => void;
  onInc: () => void;
  dimmed?: boolean;
}) {
  return <View style={styles.stepper}>
    <Pressable accessibilityRole="button" accessibilityLabel="Decrease" onPress={onDec} style={({ pressed }) => [styles.stepButton, pressed && styles.pressed]}>
      <ChalkText style={[styles.stepGlyph, dimmed && styles.stepDimmed]}>–</ChalkText>
    </Pressable>
    <ChalkText style={[styles.stepValue, dimmed && styles.stepDimmed]}>{value}</ChalkText>
    <Pressable accessibilityRole="button" accessibilityLabel="Increase" onPress={onInc} style={({ pressed }) => [styles.stepButton, pressed && styles.pressed]}>
      <ChalkText style={[styles.stepGlyph, dimmed && styles.stepDimmed]}>+</ChalkText>
    </Pressable>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  page: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 30 },
  title: { color: chalk.yellow, fontSize: 36, fontWeight: '800', fontStyle: 'italic' },
  rule: { width: 122, height: 4, marginTop: 2, marginBottom: 16 },
  sectionLabel: { color: chalk.muted, fontSize: 13, marginBottom: 8, marginTop: 14, fontStyle: 'italic' },
  card: { position: 'relative', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 6 },
  menuCard: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, marginTop: 20, gap: 12 },
  menuArrow: { color: chalk.muted, fontSize: 24 },
  cardHead: { paddingVertical: 12 },
  cardHeadLabel: { color: chalk.paper, fontSize: 19, fontStyle: 'italic' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 },
  rowLabel: { color: chalk.paper, fontSize: 18, fontStyle: 'italic', flex: 1 },
  exerciseRow: { position: 'relative', flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 },
  rowShader: { position: 'relative', borderBottomWidth: 0 },
  rowRule: { position: 'absolute', left: 0, right: 0, top: 0, height: 1 },
  toggle: { position: 'relative', width: 52, height: 30, borderRadius: 15, justifyContent: 'center', paddingHorizontal: 4 },
  knob: { width: 20, height: 20, borderRadius: 10 },
  knobOn: { backgroundColor: chalk.mint, alignSelf: 'flex-end' },
  knobOff: { backgroundColor: '#6b7477', alignSelf: 'flex-start' },
  exerciseName: { color: chalk.paper, fontSize: 18, fontStyle: 'italic', flex: 1 },
  exerciseNameOff: { color: chalk.muted },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stepButton: { minWidth: 28, minHeight: 28, alignItems: 'center', justifyContent: 'center' },
  stepGlyph: { color: chalk.paper, fontSize: 22, fontWeight: '700' },
  stepValue: { color: chalk.yellow, fontSize: 20, fontWeight: '800', fontStyle: 'italic', minWidth: 28, textAlign: 'center' },
  stepDimmed: { color: chalk.muted, opacity: 0.7 },
  pressed: { opacity: 0.6 },
});
