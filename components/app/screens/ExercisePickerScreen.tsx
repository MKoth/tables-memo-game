import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ExerciseKey } from '../exercises/registry';
import { BackHeading } from '../ui/ChalkUI';
import { ChalkOutline } from '../ui/ChalkOutline';
import { ChalkText } from '../ui/ChalkText';
import { chalk } from '../ui/theme';

type ThemeKey = 'undersea' | 'flowerGarden' | 'swamp';
const themes: { key: ThemeKey; title: string; emoji: string }[] = [
  { key: 'undersea', title: 'Undersea', emoji: '🐠' },
  { key: 'flowerGarden', title: 'Flower Garden', emoji: '🌼' },
  { key: 'swamp', title: 'Swamp', emoji: '🐸' },
];
const availableExercises: { key: string; title: string }[] = [
  { key: 'table', title: 'Table (Conjugation)' },
  { key: 'wordTransformation', title: 'Word Transformation' },
  { key: 'sentenceTransformation', title: 'Sentence Transformation' },
  { key: 'variantSelection', title: 'Variant Selection' },
  { key: 'translationChoice', title: 'Translation Choice' },
  { key: 'translationSpelling', title: 'Translation Spelling' },
  { key: 'translationMatch', title: 'Translation Match' },
];

export function ExercisePickerScreen({ onBack, onSelectExercise, onSessionPreviews }: {
  onBack: () => void;
  onSelectExercise: (key: ExerciseKey) => void;
  onSessionPreviews: () => void;
}) {
  const [theme, setTheme] = useState<ThemeKey>('undersea');
  return <View style={styles.screen}>
    <BackHeading title="Choose an exercise" onBack={onBack} />
    <View style={styles.themeTabs}>{themes.map(item => <Pressable key={item.key} onPress={() => setTheme(item.key)} style={({ pressed }) => [styles.themeTab, theme === item.key && styles.themeTabActive, pressed && styles.pressed]}><ChalkOutline color={theme === item.key ? chalk.yellow : chalk.line} radius={13} strokeWidth={1.5} />
      <Text style={styles.themeEmoji}>{item.emoji}</Text><ChalkText style={[styles.themeLabel, theme === item.key && styles.themeLabelActive]}>{item.title}</ChalkText>
    </Pressable>)}</View>
    <ScrollView contentContainerStyle={styles.exerciseList} showsVerticalScrollIndicator={false}>
      <ChalkText style={styles.sectionTitle}>{themes.find(item => item.key === theme)?.title} exercises</ChalkText>
      {availableExercises.map((item, index) => <Pressable key={item.key} onPress={() => onSelectExercise(`${theme === 'undersea' ? '' : theme === 'flowerGarden' ? 'flowerGarden' : 'swamp'}${theme === 'undersea' ? item.key : item.key[0].toUpperCase() + item.key.slice(1)}` as ExerciseKey)} style={({ pressed }) => [styles.exerciseButton, pressed && styles.pressed]}><ChalkOutline color="#555e61" radius={14} strokeWidth={1} />
        <ChalkText style={styles.exerciseNumber}>{index + 1}</ChalkText><ChalkText style={styles.exerciseLabel}>{item.title}</ChalkText><Text style={styles.exerciseArrow}>›</Text>
      </Pressable>)}
      <Pressable onPress={onSessionPreviews} style={({ pressed }) => [styles.sessionPreviewButton, pressed && styles.pressed]}><ChalkOutline color={chalk.mint} radius={16} strokeWidth={2} /><ChalkText style={styles.previewTitle}>Choose a session-end screen</ChalkText><ChalkText style={styles.previewSubtitle}>Preview any of the three variants</ChalkText></Pressable>
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' }, themeTabs: { flexDirection: 'row', gap: 7, paddingHorizontal: 16, marginBottom: 8 }, themeTab: { position: 'relative', flex: 1, minHeight: 64, borderRadius: 13, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 3 }, themeTabActive: { backgroundColor: 'rgba(242, 220, 99, 0.08)' }, themeEmoji: { fontSize: 20 }, themeLabel: { color: chalk.muted, fontSize: 11, fontWeight: '700', marginTop: 2 }, themeLabelActive: { color: chalk.yellow }, exerciseList: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 30 }, sectionTitle: { color: chalk.yellow, fontSize: 21, fontWeight: '800', fontStyle: 'italic', marginBottom: 13 }, exerciseButton: { position: 'relative', flexDirection: 'row', alignItems: 'center', minHeight: 61, borderRadius: 14, paddingHorizontal: 14, marginBottom: 9, backgroundColor: chalk.panel }, exerciseNumber: { color: chalk.yellow, width: 28, fontSize: 16, fontWeight: '800' }, exerciseLabel: { color: chalk.paper, fontSize: 17, fontWeight: '700', flex: 1, fontStyle: 'italic' }, exerciseArrow: { color: chalk.muted, fontSize: 25 }, sessionPreviewButton: { position: 'relative', marginTop: 16, minHeight: 76, borderRadius: 16, padding: 14, alignItems: 'center', justifyContent: 'center' }, previewTitle: { color: chalk.mint, fontSize: 17, fontWeight: '800', fontStyle: 'italic' }, previewSubtitle: { color: chalk.muted, fontSize: 13, marginTop: 4 }, pressed: { opacity: 0.6 },
});
