import { useRef, useState, type ReactNode } from 'react';
import { Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, runOnJS, SlideInRight, SlideOutRight } from 'react-native-reanimated';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExerciseKey, exerciseComponents } from './components/app/exercises/registry';
import { FrequencyScopeScreen, LessonMenuScreen, LessonsScreen, SectionDetailsScreen } from './components/app/screens/LessonsScreen';
import { SessionEndScreen, SessionEndVariant } from './components/app/screens/SessionEndScreen';
import { ExercisePickerScreen } from './components/app/screens/ExercisePickerScreen';
import { SessionEndPickerScreen } from './components/app/screens/SessionEndPickerScreen';
import { WordGroup, WordListScreen, WordsScreen } from './components/app/screens/WordsScreen';
import { ThemesScreen, ThemeChoice } from './components/app/screens/ThemesScreen';
import { SettingsScreen } from './components/app/screens/SettingsScreen';
import { OfflineScreen } from './components/app/screens/OfflineScreen';
import { Lesson, LessonState, lessons } from './components/app/model';
import { chalk } from './components/app/ui/theme';
import { AssetGate } from './components/app/ui/AssetGate';
import { BlackboardBackground } from './components/app/ui/BlackboardBackground';
import { ChalkOutline } from './components/app/ui/ChalkOutline';
import { ChalkText } from './components/app/ui/ChalkText';
import { ChalkFontProvider } from './components/app/ui/ChalkFontProvider';
import { HandDrawnStroke } from './components/app/ui/strokes/HandDrawnStroke';

type Tab = 'Lessons' | 'Words' | 'Themes' | 'Settings';
type FrequencyMode = 'more' | 'less';

export default function App() {
  const [tab, setTab] = useState<Tab>('Lessons');
  const [sectionState, setSectionState] = useState<LessonState | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [frequencyScope, setFrequencyScope] = useState<{ lesson: Lesson; mode: FrequencyMode } | null>(null);
  const [wordListGroup, setWordListGroup] = useState<{ group: WordGroup; initialKey: string | null } | null>(null);
  const [activeExercise, setActiveExercise] = useState<ExerciseKey | null>(null);
  const [sessionEnd, setSessionEnd] = useState<SessionEndVariant | null>(null);
  const [exercisePicker, setExercisePicker] = useState(false);
  const [sessionEndPicker, setSessionEndPicker] = useState(false);
  const [learnedLessonIds, setLearnedLessonIds] = useState<string[]>([]);
  const [frequencyChoices, setFrequencyChoices] = useState<Record<string, number>>({});
  const [themeChoice, setThemeChoice] = useState<ThemeChoice>('undersea');
  const [offlineOpen, setOfflineOpen] = useState(false);
  const [visitedTabs, setVisitedTabs] = useState<Tab[]>(['Lessons']);
  const [closingWordList, setClosingWordList] = useState(false);
  const [closingLessonOverlay, setClosingLessonOverlay] = useState(false);
  const [lessonsRevealKey, setLessonsRevealKey] = useState(0);
  const [wordsRevealKey, setWordsRevealKey] = useState(0);
  const closingLessonOverlayRef = useRef(false);
  const showTab = (next: Tab) => {
    if (next === 'Lessons' && tab !== 'Lessons') setLessonsRevealKey(key => key + 1);
    setVisitedTabs(current => current.includes(next) ? current : [...current, next]);
    setTab(next); setSectionState(null); setSelectedLesson(null); setWordListGroup(null); setClosingWordList(false); setClosingLessonOverlay(false);
    closingLessonOverlayRef.current = false;
  };
  const returnToLessons = () => setLessonsRevealKey(key => key + 1);
  const finishLessonOverlayExit = () => {
    if (!closingLessonOverlayRef.current) return;
    setSelectedLesson(null);
    setSectionState(null);
    closingLessonOverlayRef.current = false;
    setClosingLessonOverlay(false);
    setLessonsRevealKey(key => key + 1);
  };
  const closeLessonOverlay = () => {
    closingLessonOverlayRef.current = true;
    setClosingLessonOverlay(true);
  };
  const finishWordListExit = () => {
    setWordListGroup(null);
    setClosingWordList(false);
    setWordsRevealKey(key => key + 1);
  };

  const clearLessonDetail = closeLessonOverlay;
  const openLessonMenu = (lesson: Lesson) => setSelectedLesson(lesson);
  const lessonMenuMore = (mode: FrequencyMode) => {
    if (selectedLesson) setFrequencyScope({ lesson: selectedLesson, mode });
    setSelectedLesson(null);
  };
  const onLearned = () => {
    if (selectedLesson) setLearnedLessonIds(ids => ids.includes(selectedLesson.id) ? ids : [...ids, selectedLesson.id]);
    closeLessonOverlay();
  };
  const displayLessons = lessons.map(lesson => learnedLessonIds.includes(lesson.id) ? { ...lesson, state: 'learned' as const, percent: 100 } : lesson);
  const endExercise = () => {
    setActiveExercise(null);
    const choices: SessionEndVariant[] = ['lesson', 'word', 'exercise'];
    setSessionEnd(choices[Math.floor(Math.random() * choices.length)]);
  };

  if (activeExercise) return <RootProviders><ExerciseScreen exerciseKey={activeExercise} onBack={endExercise} /></RootProviders>;
  if (sessionEnd) return <RootProviders><SessionEndScreen variant={sessionEnd} onContinue={() => { setSessionEnd(null); setTab('Lessons'); setSectionState(null); returnToLessons(); }} /></RootProviders>;
  if (sessionEndPicker) return <RootProviders><FullScreen><SessionEndPickerScreen onBack={() => setSessionEndPicker(false)} onSelect={variant => { setSessionEndPicker(false); setSessionEnd(variant); }} /></FullScreen></RootProviders>;
  if (exercisePicker) return <RootProviders><FullScreen><ExercisePickerScreen onBack={() => { setExercisePicker(false); returnToLessons(); }} onSelectExercise={setActiveExercise} onSessionPreviews={() => setSessionEndPicker(true)} /></FullScreen></RootProviders>;
  if (frequencyScope) return <RootProviders><FullScreen><FrequencyScopeScreen lesson={frequencyScope.lesson} mode={frequencyScope.mode} onBack={() => { setFrequencyScope(null); returnToLessons(); }} onSave={() => {
    setFrequencyChoices(current => ({ ...current, [frequencyScope.lesson.id]: frequencyScope.mode === 'more' ? 1 : 3 }));
    setFrequencyScope(null);
    returnToLessons();
  }} /></FullScreen></RootProviders>;
  return <RootProviders><DashboardShell tab={tab} onTab={showTab}>
    {visitedTabs.includes('Lessons') ? <View pointerEvents={tab === 'Lessons' ? 'auto' : 'none'} style={[styles.tabLayer, tab === 'Lessons' && styles.tabVisible]}>
      <View style={styles.tabFill}>
        <View pointerEvents={selectedLesson || sectionState ? 'none' : 'auto'} style={[styles.tabFill, (selectedLesson || sectionState) && styles.hiddenUnderlying]}>
          <LessonsScreen revealKey={lessonsRevealKey} lessonItems={displayLessons} onSectionDetails={state => setSectionState(state)} onLessonMenu={openLessonMenu} onContinue={() => setExercisePicker(true)} />
        </View>
        {selectedLesson || sectionState ? !closingLessonOverlay ? <Animated.View
          key={selectedLesson ? `lesson-${selectedLesson.id}` : `section-${sectionState}`}
          entering={SlideInRight.duration(250)}
          exiting={SlideOutRight.duration(180).withCallback(finished => {
            'worklet';
            if (finished) runOnJS(finishLessonOverlayExit)();
          })}
          style={styles.pushLayer}>
          {selectedLesson ? <LessonMenuScreen lesson={selectedLesson} frequency={frequencyChoices[selectedLesson.id] ?? 2} onBack={clearLessonDetail} onMoreOften={() => lessonMenuMore('more')} onLessOften={() => lessonMenuMore('less')} onLearned={onLearned} />
          : <SectionDetailsScreen state={sectionState!} lessonItems={displayLessons} frequencyChoices={frequencyChoices} onBack={closeLessonOverlay} onLessonMenu={openLessonMenu} onExerciseFrequencyChoice={(lesson, exerciseTitle, value) => {
            setFrequencyChoices(current => ({ ...current, [`${lesson.id}:${exerciseTitle}`]: value }));
          }} onLessonBulkChoice={updates => {
            setFrequencyChoices(current => ({ ...current, ...updates }));
          }} />}
        </Animated.View> : null : null}
      </View>
    </View> : null}
    {visitedTabs.includes('Words') ? <View pointerEvents={tab === 'Words' ? 'auto' : 'none'} style={[styles.tabLayer, tab === 'Words' && styles.tabVisible]}>
      <AssetGate cacheKey="words" showLoader={false}>
      <View style={styles.tabFill}>
        <View pointerEvents={wordListGroup ? 'none' : 'auto'} style={[styles.tabFill, wordListGroup && styles.hiddenUnderlying]}>
          <WordsScreen revealKey={wordsRevealKey} onGroup={(group, word) => setWordListGroup({ group, initialKey: word ? `${word.spanish}|${word.english}` : null })} />
        </View>
        {wordListGroup && !closingWordList ? <Animated.View
          key={`word-list-${wordListGroup.group}-${wordListGroup.initialKey ?? 'all'}`}
          entering={SlideInRight.duration(180)}
          exiting={SlideOutRight.duration(150).withCallback(finished => {
            'worklet';
            if (finished) runOnJS(finishWordListExit)();
          })}
          style={styles.pushLayer}>
          <Animated.View entering={FadeIn.duration(180)} style={styles.tabFill}>
            <WordListScreen group={wordListGroup.group} initialSelectedKey={wordListGroup.initialKey} onBack={() => setClosingWordList(true)} />
          </Animated.View>
        </Animated.View> : null}
      </View>
      </AssetGate>
    </View> : null}
    {visitedTabs.includes('Themes') ? <View pointerEvents={tab === 'Themes' ? 'auto' : 'none'} style={[styles.tabLayer, tab === 'Themes' && styles.tabVisible]}>
      <ThemesScreen selected={themeChoice} onSelect={setThemeChoice} />
    </View> : null}
    {visitedTabs.includes('Settings') ? <View pointerEvents={tab === 'Settings' ? 'auto' : 'none'} style={[styles.tabLayer, tab === 'Settings' && styles.tabVisible]}>
      <SettingsScreen onOffline={() => setOfflineOpen(true)} />
    </View> : null}
    {offlineOpen ? <View style={styles.offlineLayer}>
      <AssetGate cacheKey="offline"><OfflineScreen onBack={() => setOfflineOpen(false)} /></AssetGate>
    </View> : null}
  </DashboardShell></RootProviders>;
}

function RootProviders({ children }: { children: ReactNode }) {
  return <GestureHandlerRootView style={styles.root}><BlackboardBackground><SafeAreaProvider><ChalkFontProvider><StatusBar barStyle="light-content" backgroundColor={chalk.background} />{children}</ChalkFontProvider></SafeAreaProvider></BlackboardBackground></GestureHandlerRootView>;
}

function DashboardShell({ children, tab, onTab }: { children: ReactNode; tab: Tab; onTab: (tab: Tab) => void }) {
  const insets = useSafeAreaInsets();
  const tabs: Tab[] = ['Lessons', 'Words', 'Themes', 'Settings'];
  return <View style={styles.dashboard}>
    <View style={[styles.pageBody, { paddingTop: insets.top }]}><View style={styles.tabViewport}>{children}</View></View>
    <View style={[styles.bottomNav, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <HandDrawnStroke color="#677073" strokeWidth={1.5} shape="line" styleType="chalkClean" style={styles.navTopRule} seed="bottom-nav-separator" />
      {tabs.map(item => <Pressable key={item} onPress={() => onTab(item)} style={({ pressed }) => [styles.navItem, pressed && styles.pressed]}>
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
  return <View style={styles.exerciseScreen}><Pressable onPress={onBack} style={({ pressed }) => [styles.exerciseBack, { top: insets.top + 8 }, pressed && styles.pressed]}><ChalkOutline color={chalk.paper} radius={20} strokeWidth={1.5} /><Text style={styles.backGlyph}>←</Text></Pressable><Exercise /></View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: 'transparent' }, dashboard: { flex: 1, backgroundColor: 'transparent' }, pageBody: { flex: 1 }, tabViewport: { flex: 1 }, tabLayer: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: 0 }, tabVisible: { opacity: 1, zIndex: 1 }, tabFill: { flex: 1 }, hiddenUnderlying: { opacity: 0 }, pushLayer: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 1000, elevation: 1000 }, offlineLayer: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 100 }, bottomNav: { position: 'relative', minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingTop: 8, backgroundColor: 'transparent' }, navTopRule: { position: 'absolute', left: 0, right: 0, top: 0, height: 2 }, navItem: { alignItems: 'center', minWidth: 70 }, navLabel: { color: chalk.muted, fontSize: 19, fontStyle: 'italic', fontWeight: '700' }, navLabelActive: { color: chalk.yellow }, navUnderline: { height: 3, backgroundColor: 'transparent', width: '90%', marginTop: 4 }, fullScreen: { flex: 1, backgroundColor: 'transparent' }, exerciseScreen: { flex: 1, backgroundColor: 'transparent' }, exerciseBack: { position: 'absolute', left: 10, zIndex: 200, width: 38, height: 38, borderRadius: 20, backgroundColor: 'rgba(32,36,38,0.75)', alignItems: 'center', justifyContent: 'center' }, backGlyph: { color: chalk.paper, fontSize: 25 }, pressed: { opacity: 0.6 },
});
