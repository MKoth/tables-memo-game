import { useState, type ReactNode } from 'react';
import { Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { WordEntry } from './data/wordsData';
import { ExerciseKey, exerciseComponents, defaultExerciseKeys } from './components/app/exercises/registry';
import { ExerciseMenuScreen, FrequencyScopeScreen, LessonMenuScreen, LessonsScreen, SectionDetailsScreen } from './components/app/screens/LessonsScreen';
import { SessionEndScreen, SessionEndVariant } from './components/app/screens/SessionEndScreen';
import { ExercisePickerScreen } from './components/app/screens/ExercisePickerScreen';
import { SessionEndPickerScreen } from './components/app/screens/SessionEndPickerScreen';
import { WordDetailsScreen, WordFrequencyScreen, WordGroup, WordListScreen, WordsScreen } from './components/app/screens/WordsScreen';
import { ExerciseId, Lesson, LessonState, exercises, lessons } from './components/app/model';
import { chalk } from './components/app/ui/theme';
import { BlackboardBackground } from './components/app/ui/BlackboardBackground';
import { ChalkOutline } from './components/app/ui/ChalkOutline';
import { ChalkText } from './components/app/ui/ChalkText';
import { ChalkFontProvider } from './components/app/ui/ChalkFontProvider';
import { HandDrawnStroke } from './components/app/ui/strokes/HandDrawnStroke';

type Tab = 'Lessons' | 'Words' | 'Themes' | 'Settings';
type FrequencyMode = 'more' | 'less';
type ExerciseTarget = { lesson: Lesson; exerciseTitle: string };

export default function App() {
  const [tab, setTab] = useState<Tab>('Lessons');
  const [sectionState, setSectionState] = useState<LessonState | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [exerciseTarget, setExerciseTarget] = useState<ExerciseTarget | null>(null);
  const [frequencyScope, setFrequencyScope] = useState<{ lesson: Lesson; mode: FrequencyMode } | null>(null);
  const [selectedWord, setSelectedWord] = useState<{ word: WordEntry; group: WordGroup } | null>(null);
  const [wordListGroup, setWordListGroup] = useState<WordGroup | null>(null);
  const [wordFrequency, setWordFrequency] = useState<{ word: WordEntry; mode: 'more' | 'less' | 'learned' } | null>(null);
  const [activeExercise, setActiveExercise] = useState<ExerciseKey | null>(null);
  const [sessionEnd, setSessionEnd] = useState<SessionEndVariant | null>(null);
  const [exercisePicker, setExercisePicker] = useState(false);
  const [sessionEndPicker, setSessionEndPicker] = useState(false);
  const [learnedLessonIds, setLearnedLessonIds] = useState<string[]>([]);
  const [frequencyChoices, setFrequencyChoices] = useState<Record<string, number>>({});

  const clearLessonDetail = () => setSelectedLesson(null);
  const startExercise = (key?: string) => {
    const candidate = defaultExerciseKeys.includes(key as ExerciseKey) ? key as ExerciseKey : defaultExerciseKeys[Math.floor(Math.random() * defaultExerciseKeys.length)];
    setActiveExercise(candidate);
  };
  const openLessonMenu = (lesson: Lesson) => setSelectedLesson(lesson);
  const openExerciseMenu = (lesson: Lesson, exerciseTitle: string) => setExerciseTarget({ lesson, exerciseTitle });
  const lessonMenuMore = (mode: FrequencyMode) => {
    if (selectedLesson) setFrequencyScope({ lesson: selectedLesson, mode });
    setSelectedLesson(null);
  };
  const onLearned = () => {
    if (selectedLesson) setLearnedLessonIds(ids => ids.includes(selectedLesson.id) ? ids : [...ids, selectedLesson.id]);
    setSelectedLesson(null);
  };
  const displayLessons = lessons.map(lesson => learnedLessonIds.includes(lesson.id) ? { ...lesson, state: 'learned' as const, percent: 100 } : lesson);
  const endExercise = () => {
    setActiveExercise(null);
    const choices: SessionEndVariant[] = ['lesson', 'word', 'exercise'];
    setSessionEnd(choices[Math.floor(Math.random() * choices.length)]);
  };

  if (activeExercise) return <RootProviders><ExerciseScreen exerciseKey={activeExercise} onBack={endExercise} /></RootProviders>;
  if (sessionEnd) return <RootProviders><SessionEndScreen variant={sessionEnd} onContinue={() => { setSessionEnd(null); setTab('Lessons'); setSectionState(null); }} /></RootProviders>;
  if (sessionEndPicker) return <RootProviders><FullScreen><SessionEndPickerScreen onBack={() => setSessionEndPicker(false)} onSelect={variant => { setSessionEndPicker(false); setSessionEnd(variant); }} /></FullScreen></RootProviders>;
  if (exercisePicker) return <RootProviders><FullScreen><ExercisePickerScreen onBack={() => setExercisePicker(false)} onSelectExercise={setActiveExercise} onSessionPreviews={() => setSessionEndPicker(true)} /></FullScreen></RootProviders>;
  if (frequencyScope) return <RootProviders><FullScreen><FrequencyScopeScreen lesson={frequencyScope.lesson} mode={frequencyScope.mode} onBack={() => setFrequencyScope(null)} onSave={() => {
    setFrequencyChoices(current => ({ ...current, [frequencyScope.lesson.id]: frequencyScope.mode === 'more' ? 1 : 3 }));
    setFrequencyScope(null);
  }} /></FullScreen></RootProviders>;
  if (wordFrequency) return <RootProviders><FullScreen><WordFrequencyScreen word={wordFrequency.word} mode={wordFrequency.mode} onBack={() => setWordFrequency(null)} onSave={() => { setWordFrequency(null); setSelectedWord(null); }} /></FullScreen></RootProviders>;

  return <RootProviders><DashboardShell tab={tab} onTab={next => {
    setTab(next); setSectionState(null); setSelectedLesson(null); setSelectedWord(null); setWordListGroup(null);
  }}>
    {tab === 'Lessons' ? selectedLesson ? <LessonMenuScreen lesson={selectedLesson} frequency={frequencyChoices[selectedLesson.id] ?? 2} onBack={clearLessonDetail} onMoreOften={() => lessonMenuMore('more')} onLessOften={() => lessonMenuMore('less')} onLearned={onLearned} />
      : exerciseTarget ? <ExerciseMenuScreen lesson={exerciseTarget.lesson} exerciseTitle={exerciseTarget.exerciseTitle} frequency={frequencyChoices[`${exerciseTarget.lesson.id}:${exerciseTarget.exerciseTitle}`] ?? 2} onBack={() => setExerciseTarget(null)} onStart={() => {
        const exercise = exercises.find(item => item.title === exerciseTarget.exerciseTitle);
        setExerciseTarget(null);
        startExercise(exercise?.key);
      }} onChoose={choice => {
        setFrequencyChoices(current => ({ ...current, [`${exerciseTarget.lesson.id}:${exerciseTarget.exerciseTitle}`]: choice === 'sooner' ? 1 : choice === 'later' ? 3 : 99 }));
        setExerciseTarget(null);
      }} />
      : sectionState ? <SectionDetailsScreen state={sectionState} lessonItems={displayLessons} frequencyChoices={frequencyChoices} onBack={() => setSectionState(null)} onLessonMenu={openLessonMenu} onExerciseMenu={openExerciseMenu} />
      : <LessonsScreen lessonItems={displayLessons} onSectionDetails={state => setSectionState(state)} onLessonMenu={openLessonMenu} onContinue={() => setExercisePicker(true)} />
      : tab === 'Words' ? selectedWord ? <WordDetailsScreen word={selectedWord.word} group={selectedWord.group} onBack={() => setSelectedWord(null)} onFrequency={mode => setWordFrequency({ word: selectedWord.word, mode })} onExercise={title => {
        const key: ExerciseId = title === 'Translate' ? 'translationChoice' : title === 'Bubble letters' ? 'wordTransformation' : title === 'Match' ? 'translationMatch' : 'table';
        startExercise(key);
      }} />
        : wordListGroup ? <WordListScreen group={wordListGroup} onBack={() => setWordListGroup(null)} onWord={word => setSelectedWord({ word, group: wordListGroup })} />
        : <WordsScreen onWord={(word, group) => setSelectedWord({ word, group })} onGroup={setWordListGroup} />
      : <SimpleTab tab={tab} />}
  </DashboardShell></RootProviders>;
}

function RootProviders({ children }: { children: ReactNode }) {
  return <GestureHandlerRootView style={styles.root}><BlackboardBackground><SafeAreaProvider><ChalkFontProvider><StatusBar barStyle="light-content" backgroundColor={chalk.background} />{children}</ChalkFontProvider></SafeAreaProvider></BlackboardBackground></GestureHandlerRootView>;
}

function DashboardShell({ children, tab, onTab }: { children: ReactNode; tab: Tab; onTab: (tab: Tab) => void }) {
  const insets = useSafeAreaInsets();
  const tabs: Tab[] = ['Lessons', 'Words', 'Themes', 'Settings'];
  return <View style={styles.dashboard}>
    <View style={[styles.pageBody, { paddingTop: insets.top }]}>{children}</View>
    <View style={[styles.bottomNav, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <HandDrawnStroke color="#677073" strokeWidth={1.5} shape="line" styleType="chalkClean" style={styles.navTopRule} seed="bottom-nav-separator" />
      {tabs.map(item => <Pressable key={item} onPress={() => onTab(item)} style={styles.navItem}>
        <ChalkText style={[styles.navLabel, tab === item && styles.navLabelActive]}>{item}</ChalkText>{tab === item ? <HandDrawnStroke color={chalk.yellow} strokeWidth={2} shape="line" styleType="chalkSketch" style={styles.navUnderline} seed={`nav-underline-${item}`} /> : null}
      </Pressable>)}
    </View>
  </View>;
}

function FullScreen({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return <View style={[styles.fullScreen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>{children}</View>;
}

function ExerciseScreen({ exerciseKey, onBack }: { exerciseKey: ExerciseKey; onBack: () => void }) {
  const insets = useSafeAreaInsets();
  const Exercise = exerciseComponents[exerciseKey];
  return <View style={styles.exerciseScreen}><Pressable onPress={onBack} style={[styles.exerciseBack, { top: insets.top + 8 }]}><ChalkOutline color={chalk.paper} radius={20} strokeWidth={1.5} /><Text style={styles.backGlyph}>←</Text></Pressable><Exercise /></View>;
}

function SimpleTab({ tab }: { tab: Exclude<Tab, 'Lessons' | 'Words'> }) {
  const items = tab === 'Themes' ? ['Undersea', 'Flower Garden', 'Swamp'] : ['Daily reminder', 'Sound effects', 'Text size', 'About'];
  return <View style={styles.simplePage}><ChalkText style={styles.simpleTitle}>{tab}</ChalkText>{items.map((item, index) => <View key={item} style={styles.simpleItem}><ChalkOutline color={chalk.line} radius={16} strokeWidth={1} /><Text style={styles.simpleIcon}>{['✿', '◉', '☼', '✎'][index % 4]}</Text><ChalkText style={styles.simpleLabel}>{item}</ChalkText><Text style={styles.simpleArrow}>›</Text></View>)}</View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: 'transparent' }, dashboard: { flex: 1, backgroundColor: 'transparent' }, pageBody: { flex: 1 }, bottomNav: { position: 'relative', minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingTop: 8, backgroundColor: 'transparent' }, navTopRule: { position: 'absolute', left: 0, right: 0, top: 0, height: 2 }, navItem: { alignItems: 'center', minWidth: 70 }, navLabel: { color: chalk.muted, fontSize: 19, fontStyle: 'italic', fontWeight: '700' }, navLabelActive: { color: chalk.yellow }, navUnderline: { height: 3, backgroundColor: 'transparent', width: '90%', marginTop: 4 }, fullScreen: { flex: 1, backgroundColor: 'transparent' }, exerciseScreen: { flex: 1, backgroundColor: 'transparent' }, exerciseBack: { position: 'absolute', left: 10, zIndex: 200, width: 38, height: 38, borderRadius: 20, backgroundColor: 'rgba(32,36,38,0.75)', alignItems: 'center', justifyContent: 'center' }, backGlyph: { color: chalk.paper, fontSize: 25 }, simplePage: { flex: 1, padding: 24, backgroundColor: 'transparent' }, simpleTitle: { color: chalk.yellow, fontSize: 36, fontWeight: '800', fontStyle: 'italic', marginBottom: 24 }, simpleItem: { position: 'relative', flexDirection: 'row', padding: 18, borderRadius: 16, alignItems: 'center', marginBottom: 12 }, simpleIcon: { color: chalk.yellow, fontSize: 24, width: 40 }, simpleLabel: { color: chalk.paper, flex: 1, fontSize: 18, fontWeight: '700', fontStyle: 'italic' }, simpleArrow: { color: chalk.muted, fontSize: 24 },
});
