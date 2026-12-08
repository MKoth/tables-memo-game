import { useRef, useState } from 'react';
import { type LayoutChangeEvent, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChalkImage } from '../ui/AssetGate';
import { allWordLists, WordEntry } from '../../../data/wordsData';
import { chalkCatAssets } from '../ui/assets';
import { BackHeading, OutlineButton, PageFrame, PageHeading, ProgressBar } from '../ui/ChalkUI';
import { BottomSheet } from '../ui/BottomSheet';
import { ChalkFill } from '../ui/ChalkFill';
import { ChalkOutline } from '../ui/ChalkOutline';
import { ChalkIcon, type ChalkIconName } from '../ui/ChalkIcon';
import { ChalkText } from '../ui/ChalkText';
import { PaperText } from '../ui/PaperText';
import { paperFonts, paperInkColors } from '../ui/paperTheme';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { exercises, lessons, type Lesson, type LessonState } from '../model';
import { lessonStickerGroups } from './LessonsScreen';
import { HandDrawnStroke } from '../ui/strokes/HandDrawnStroke';
import { chalk } from '../ui/theme';
import { useRevealFade } from '../ui/useRevealFade';

export type WordGroup = 'learned' | 'progress' | 'ahead';

const baseWords = allWordLists.flatMap(list => list.words);
const wordKey = (word: WordEntry) => `${word.spanish}|${word.english}`;

const dummyWords: WordEntry[] = Array.from({ length: 120 }, (_, index) => {
  const number = index + 1;
  const slot = index % 4;
  if (slot === 0) {
    const endings = ['ar', 'er', 'ir'] as const;
    const ending = endings[Math.floor(index / 4) % endings.length];
    const stem = ['cant', 'beb', 'viv'][Math.floor(index / 4) % 3];
    return { spanish: `${stem}${number}${ending}`, english: `dummy verb ${number}` };
  }
  if (slot === 1) return { spanish: `luz${number % 10}`, english: `dummy short ${number}` };
  if (slot === 2) return { spanish: `conmar${number}`, english: `dummy prep ${number}` };
  return { spanish: `palabra${number}`, english: `dummy word ${number}` };
});

const wordGroups: { key: WordGroup; title: string; count: string; color: string; icon: ChalkIconName }[] = [
  { key: 'learned', title: 'Words learned', count: '1,240', color: '#cce4dd', icon: 'check' },
  { key: 'progress', title: 'Words in progress', count: '86', color: '#f4df9e', icon: 'play' },
  { key: 'ahead', title: 'Words ahead', count: '1,674', color: 'transparent', icon: 'clock' },
];

export function WordsScreen({ onGroup, revealKey = 0 }: { onGroup: (group: WordGroup, word?: WordEntry) => void; revealKey?: number }) {
  const [pageSize, setPageSize] = useState({ width: 0, height: 0 });
  const [headingHeight, setHeadingHeight] = useState(0);
  const [sectionHeadingHeight, setSectionHeadingHeight] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const reservedHeight = headingHeight + sectionHeadingHeight * wordGroups.length + 92;
  const cloudHeight = Math.max(0, pageSize.height - reservedHeight);
  const baseRows = Math.max(1, Math.floor(cloudHeight / (wordGroups.length * 58)));
  const extraRows = Math.min(wordGroups.length - 1, Math.floor(Math.max(0, cloudHeight - baseRows * wordGroups.length * 58) / 58));
  const cloudWidth = Math.max(0, pageSize.width - 40);
  const layoutReady = pageSize.width > 0 && pageSize.height > 0 && headingHeight > 0 && sectionHeadingHeight > 0;
  const overviewWordsByGroup = wordGroups.map((group, groupIndex) => {
    const words = overviewWordsForGroup(group.key);
    const maxRows = baseRows + (groupIndex >= wordGroups.length - extraRows ? 1 : 0);
    return layoutReady ? words.slice(0, getVisibleWordCount(words, cloudWidth, maxRows)) : [];
  });
  return <View style={styles.page} onLayout={event => {
    const { width, height } = event.nativeEvent.layout;
    setPageSize(current => current.width === width && current.height === height ? current : { width, height });
  }}>
    <View style={styles.headingWrap}><View onLayout={event => setHeadingHeight(event.nativeEvent.layout.height)} style={styles.headingRow}><View style={styles.headingTitleWrap}><PageHeading title="Words" compact /></View><Pressable accessibilityRole="button" accessibilityLabel="What do the small numbers mean?" onPress={() => setShowHint(current => !current)} style={({ pressed }) => [styles.infoButton, pressed && styles.pressed]}><ChalkIcon name="info" size={22} color={chalk.muted} /></Pressable></View></View>
    {showHint ? <><Pressable accessibilityRole="button" accessibilityLabel="Dismiss hint" onPress={() => setShowHint(false)} style={[styles.hintDismiss, { top: headingHeight + 8 }]} /><Pressable onPress={() => setShowHint(false)} style={({ pressed }) => [styles.shaderCard, styles.hintBubble, { top: headingHeight + 12 }, pressed && styles.pressed]}><ChalkOutline color={chalk.line} radius={14} strokeWidth={1.5} /><ChalkText style={styles.hintText}>Small number = how many times shown</ChalkText></Pressable></> : null}
    {wordGroups.map((group, groupIndex) => <View key={group.key} style={styles.group}>
      <View onLayout={event => {
        const height = event.nativeEvent.layout.height;
        setSectionHeadingHeight(current => current === height ? current : height);
      }} style={styles.groupHeading}><View style={styles.groupIcon}><ChalkIcon name={group.icon} size={34} color={groupIndex === 0 ? chalk.mint : groupIndex === 1 ? chalk.yellow : chalk.muted} /></View><ChalkText numberOfLines={1} style={styles.groupTitle}>{group.count} {group.title.toLowerCase().replace('words ', 'words ')}</ChalkText></View>
      <View style={[styles.wordCloud, styles.wordCloudShader]}><HandDrawnStroke color="#586064" strokeWidth={1} shape="line" styleType="chalkClean" style={styles.wordCloudRule} seed="word-cloud-separator" />{overviewWordsByGroup[groupIndex].map((word, index) => <WordChip key={`${word.spanish}-${index}`} word={word} count={(index * 7 + 4) % 20 + 1} enterDelay={groupIndex * 40 + Math.min(index, 4) * 18} revealKey={revealKey} onPress={() => onGroup(group.key, word)} />)}<Pressable onPress={() => onGroup(group.key)} style={({ pressed }) => [styles.moreEllipsis, styles.shaderOutline, pressed && styles.pressed]}><ChalkOutline color={chalk.yellow} radius={16} strokeWidth={2} styleType="chalkSketch" seed={`more-${group.key}`} /><ChalkText style={styles.moreEllipsisText}>…</ChalkText></Pressable></View>
    </View>)}
  </View>;
}

function getVisibleWordCount(groupWords: WordEntry[], availableWidth: number, maxRows: number) {
  let wordIndex = 0;
  for (let row = 0; row < maxRows && wordIndex < groupWords.length; row += 1) {
    let usedWidth = 0;
    const isLastRow = row === maxRows - 1;
    while (wordIndex < groupWords.length) {
      const gap = usedWidth > 0 ? 8 : 0;
      const wordWidth = getWordChipWidth(groupWords[wordIndex].spanish);
      const ellipsisWidth = isLastRow ? 56 : 0;
      if (usedWidth + gap + wordWidth + ellipsisWidth > availableWidth) break;
      usedWidth += gap + wordWidth;
      wordIndex += 1;
    }
    if (usedWidth === 0) break;
  }
  return wordIndex;
}

function getWordChipWidth(word: string) {
  const textWidth = [...word].reduce((width, character) => width + (/[ilíì!.,'’]/i.test(character) ? 7 : /[mwñ]/i.test(character) ? 16 : 12), 0);
  return Math.max(72, textWidth + 34);
}

export function WordListScreen({ group, onBack, initialSelectedKey = null, onFrequencyChoice }: { group: WordGroup; onBack: () => void; initialSelectedKey?: string | null; onFrequencyChoice?: (word: WordEntry, mode: 'more' | 'less' | 'learned', selected: string[]) => void }) {
  const [filter, setFilter] = useState('All');
  const [selectedKey, setSelectedKey] = useState<string | null>(initialSelectedKey);
  const [statusFilter, setStatusFilter] = useState<'learned' | 'progress' | 'future'>('progress');
  const [sheetTarget, setSheetTarget] = useState<{ word: WordEntry; mode: 'more' | 'less' | 'learned' } | null>(null);
  const filters = ['All', 'Verbs', 'Prepositions', 'Weak'];
  const list = wordsForGroup(group);
  const visibleWords = filter === 'All' ? list : list.filter(word => {
    if (filter === 'Verbs') return /(?:ar|er|ir)$/.test(word.spanish);
    if (filter === 'Prepositions') return ['con', 'sin', 'en', 'a', 'de'].some(part => word.spanish.includes(part));
    return word.spanish.length <= 5;
  });
  const scrollRef = useRef<ScrollView | null>(null);
  const chipTops = useRef<Record<string, number>>({});
  const pendingScrollKey = useRef<string | null>(initialSelectedKey);
  const handleSelect = (word: WordEntry) => {
    const key = `${word.spanish}|${word.english}`;
    const next = selectedKey === key ? null : key;
    pendingScrollKey.current = next;
    setSelectedKey(next);
    setStatusFilter('progress');
    if (next) {
      const top = chipTops.current[key];
      if (top != null) scrollRef.current?.scrollTo({ y: Math.max(0, top - 8), animated: true });
    }
  };
  const handleChipLayout = (key: string) => (event: LayoutChangeEvent) => {
    const top = event.nativeEvent.layout.y;
    chipTops.current[key] = top;
    if (pendingScrollKey.current === key) {
      pendingScrollKey.current = null;
      scrollRef.current?.scrollTo({ y: Math.max(0, top - 8), animated: true });
    }
  };
  return <>
    <BackHeading title={group === 'progress' ? 'In progress' : group === 'learned' ? 'Learned' : 'Words ahead'} count={`${group === 'progress' ? 86 : list.length} words`} onBack={onBack} />
    <View style={styles.filters}>{filters.map(item => <Pressable key={item} onPress={() => setFilter(item)} style={({ pressed }) => [styles.filterChip, styles.shaderOutline, filter === item && styles.filterActive, pressed && styles.pressed]}><ChalkOutline color={filter === item ? chalk.yellow : chalk.line} radius={20} strokeWidth={1.5} /><ChalkText style={[styles.filterText, filter === item && styles.filterTextActive]}>{item}</ChalkText></Pressable>)}</View>
    <ScrollView ref={scrollRef} contentContainerStyle={styles.listPage} showsVerticalScrollIndicator={false}>
      <Animated.View style={[styles.wordCloud, styles.wordCloudShader]} layout={LinearTransition.duration(300)}><HandDrawnStroke color="#586064" strokeWidth={1} shape="line" styleType="chalkClean" style={styles.wordCloudRule} seed="word-list-separator" />{visibleWords.flatMap((word, index) => {
        const key = wordKey(word);
        const chip = <WordChip key={`${word.spanish}-${index}`} word={word} count={(index * 7 + 4) % 20 + 1} selected={selectedKey === key} enterDelay={Math.min(index, 4) * 18} onPress={() => handleSelect(word)} onLayout={handleChipLayout(key)} />;
        if (selectedKey !== key) return [chip];
        const count = (index * 7 + 4) % 20 + 1;
        const meta = wordMeta(word);
        const lessonList = wordLessons(word, statusFilter);
        const lessonExercises = exercises.slice(0, 4);
        return [chip, <Animated.View key={`panel-${key}`} style={styles.wordPanel} layout={LinearTransition.duration(300)} entering={FadeIn.duration(250)} exiting={FadeOut.duration(160)}>
          <ChalkOutline color={chalk.yellow} radius={14} strokeWidth={2} styleType="chalkSketch" seed={`card-${key}`} />
          <View style={styles.wordPanelTop}>
            <View style={styles.wordPanelWordWrap}>
              <ChalkText numberOfLines={1} style={styles.wordPanelWord}>{word.spanish}</ChalkText>
              <ChalkText numberOfLines={2} style={styles.wordPanelTranslation}>{word.english} · {meta.part}</ChalkText>
            </View>
            <View style={styles.wordPanelCountWrap}>
              <ChalkText style={styles.wordPanelCount}>{count}</ChalkText>
              <ChalkText style={styles.wordPanelCountLabel}>times shown</ChalkText>
            </View>
          </View>
          <View style={styles.liveHead}>
            <ChalkText style={styles.liveTitle}>WHERE IT LIVES</ChalkText>
            <View style={styles.liveFilters}>
              {(['learned', 'progress', 'future'] as const).map(status => (
                <Pressable key={status} onPress={() => setStatusFilter(status)} style={({ pressed }) => [styles.filterChip, styles.liveFilterChip, styles.shaderOutline, statusFilter === status && styles.filterActive, pressed && styles.pressed]}>
                  <ChalkOutline color={statusFilter === status ? chalk.yellow : chalk.line} radius={20} strokeWidth={1.5} />
                  <ChalkText style={[styles.filterText, statusFilter === status && styles.filterTextActive]}>{status === 'learned' ? 'Learned' : status === 'progress' ? 'In progress' : 'Future'}</ChalkText>
                </Pressable>
              ))}
            </View>
          </View>
          {lessonList.map(item => {
            const icon = statusFilter === 'learned' ? '✓' : statusFilter === 'future' ? '○' : '◐';
            const iconColor = statusFilter === 'learned' ? chalk.mint : statusFilter === 'future' ? chalk.muted : chalk.yellow;
            return <View key={item.id}>
              <View style={styles.liveLessonRow}>
                <ChalkImage source={lessonStickerSource(item)} resizeMode="contain" style={styles.liveLessonSticker} />
                <ChalkText numberOfLines={1} style={styles.liveLessonTitle}>{item.title}</ChalkText>
                <Text style={[styles.liveLessonStatus, { color: iconColor }]}>{icon}</Text>
              </View>
              {statusFilter === 'progress' ? lessonExercises.map((exercise, exerciseIndex) => {
                const status = lessonExerciseStatus(item, exerciseIndex);
                return <View key={exercise.id} style={[styles.statusRow, styles.rowShader]}>
                  <Text style={[styles.statusMark, { color: status === 'learned' ? chalk.mint : status === 'progress' ? chalk.yellow : chalk.muted }]}>{status === 'learned' ? '✓' : status === 'progress' ? '◐' : '○'}</Text>
                  <ChalkText style={styles.statusName}>{exercise.title}</ChalkText>
                  {status !== 'future' ? <ChalkText style={styles.statusMeta}>{exerciseSeenCount(word, exerciseIndex)}×</ChalkText> : null}
                  <ChalkFill color="#454c4e" style={styles.statusRule} />
                </View>;
              }) : null}
            </View>;
          })}
          <View style={styles.wordPanelButtons}>
            <OutlineButton title="Show more" color={chalk.yellow} icon="plus" onPress={() => setSheetTarget({ word, mode: 'more' })} style={styles.wordPanelButton} />
            <OutlineButton title="Show less" color={chalk.coral} icon="minus" onPress={() => setSheetTarget({ word, mode: 'less' })} style={styles.wordPanelButton} />
            <OutlineButton title="I know it" color={chalk.mint} icon="check" onPress={() => setSheetTarget({ word, mode: 'learned' })} style={styles.wordPanelButton} />
          </View>
        </Animated.View>];
      })}</Animated.View>
    </ScrollView>
    <BottomSheet visible={sheetTarget != null} onClose={() => setSheetTarget(null)}>
      {sheetTarget ? <WordFrequencySheetBody key={`${sheetTarget.word.spanish}|${sheetTarget.word.english}|${sheetTarget.mode}`} word={sheetTarget.word} mode={sheetTarget.mode} onClose={() => setSheetTarget(null)} onSave={selected => {
        if (onFrequencyChoice) onFrequencyChoice(sheetTarget.word, sheetTarget.mode, selected);
        setSheetTarget(null);
      }} /> : null}
    </BottomSheet>
  </>;
}

export function WordDetailsScreen({ word, group, onBack, onFrequency, onExercise }: {
  word: WordEntry; group: WordGroup; onBack: () => void; onFrequency: (mode: 'more' | 'less' | 'learned') => void; onExercise: (title: string) => void;
}) {
  const linkedExercises = ['Hidden word', 'Translate', 'Bubble letters', 'Match'];
  return <>
    <BackHeading title="Word details" count={group === 'progress' ? 'In progress' : group === 'learned' ? 'Learned' : 'Ahead'} onBack={onBack} />
    <ScrollView contentContainerStyle={styles.detailPage} showsVerticalScrollIndicator={false}>
      <View style={[styles.wordDetailCard, styles.shaderCard]}><ChalkOutline color={chalk.yellow} radius={22} strokeWidth={2} />
        <View style={styles.wordTop}><ChalkText style={styles.wordDetailSpanish}>{word.spanish}</ChalkText><ChalkText style={styles.wordNumber}>4</ChalkText></View>
        <ChalkText style={styles.wordDetailMeaning}>{word.english} · verb + phrase</ChalkText><ChalkText style={styles.wordSectionTitle}>WHERE IT LIVES</ChalkText>
        <View style={styles.locationRow}><Text style={styles.locationIcon}>☕</Text><ChalkText style={styles.locationTitle}>Prepositions</ChalkText></View>
        {linkedExercises.map((exercise, index) => <Pressable key={exercise} onPress={() => onExercise(exercise)} style={({ pressed }) => [styles.statusRow, styles.rowShader, pressed && styles.pressed]}><Text style={[styles.statusMark, { color: index === 0 ? chalk.mint : chalk.yellow }]}>{index === 0 ? '✓' : '◐'}</Text><ChalkText style={styles.statusName}>{exercise}</ChalkText><ChalkText style={styles.statusMeta}>{index === 0 ? 'learned · 3×' : 'learning · 1×'}</ChalkText><ChalkFill color="#454c4e" style={styles.statusRule} /></Pressable>)}
        <View style={styles.wordActions}><OutlineButton title="Show more" color={chalk.yellow} onPress={() => onFrequency('more')} /><OutlineButton title="Show less" color={chalk.coral} onPress={() => onFrequency('less')} /><OutlineButton title="I know it" color={chalk.mint} icon="check" onPress={() => onFrequency('learned')} /></View>
      </View>
    </ScrollView>
  </>;
}

export function WordFrequencyScreen({ word, mode, onBack, onSave }: {
  word: WordEntry; mode: 'more' | 'less' | 'learned'; onBack: () => void; onSave: (selected: string[]) => void;
}) {
  const items = ['Prepositions', 'Hidden word', 'Translate', 'Bubble letters', 'Match'];
  const [selected, setSelected] = useState<string[]>(['Hidden word', 'Translate']);
  const title = mode === 'more' ? 'Show it in more places' : mode === 'less' ? 'Take it out' : 'Do you think you’ve learned it?';
  return <>
    <BackHeading title={title} onBack={onBack} />
    <PageFrame>
      <View style={styles.wordToken}><PaperText style={styles.wordTokenText}>{word.spanish}</PaperText></View>
      <ChalkText style={styles.wordFrequencyHint}>{mode === 'more' ? 'It will come up more often in the exercises you tick.' : mode === 'less' ? 'Where another word can take its place, it will. Where it’s the only word, it stays.' : 'Review your progress, then choose whether to archive this word.'}</ChalkText>
      {mode === 'learned' ? <View style={styles.learnedStatsSingle}><ChalkText numberOfLines={1} style={styles.learnedStatsLine}>12 times done · 9 of 10 with no mistakes</ChalkText><ProgressBar value={90} color={chalk.mint} /></View> : null}
      {items.map((item, index) => <Pressable key={item} onPress={() => setSelected(value => value.includes(item) ? value.filter(entry => entry !== item) : [...value, item])} style={({ pressed }) => [styles.exerciseCheckRow, styles.rowShader, pressed && styles.pressed]}>
        <View style={styles.checkboxWrap}><ChalkOutline color={selected.includes(item) ? chalk.mint : chalk.muted} radius={6} strokeWidth={2} /><Text style={[styles.checkbox, styles.checkboxText, selected.includes(item) && styles.checkboxChecked]}>{selected.includes(item) ? '✓' : ''}</Text></View><View style={styles.exerciseCheckCopy}><ChalkText style={styles.exerciseCheckTitle}>{item}</ChalkText>{index > 0 ? <ChalkText style={styles.exerciseCheckHint}>{selected.includes(item) ? 'will be swapped for another word' : 'only word here · stays'}</ChalkText> : null}</View><ChalkFill color="#50585b" style={styles.exerciseCheckRule} />
      </Pressable>)}
      <View style={styles.frequencySave}><OutlineButton title={mode === 'more' ? 'Add more' : mode === 'less' ? 'Take it out' : 'Yes, I’ve learned it'} subtitle={mode === 'learned' ? 'moves to Learned' : undefined} onPress={() => onSave(selected)} color={mode === 'less' ? chalk.coral : mode === 'learned' ? chalk.mint : chalk.yellow} icon={mode === 'learned' ? 'check' : undefined} /></View>
      {mode === 'learned' ? <OutlineButton title="Not yet" subtitle="keep practising" color={chalk.muted} onPress={onBack} /> : null}
    </PageFrame>
  </>;
}

function WordFrequencySheetBody({ word, mode, onClose, onSave }: {
  word: WordEntry; mode: 'more' | 'less' | 'learned'; onClose: () => void; onSave: (selected: string[]) => void;
}) {
  const [lessonFilter, setLessonFilter] = useState<'learned' | 'progress'>('progress');
  const [selected, setSelected] = useState<string[]>(() => {
    if (mode !== 'learned') return [];
    const keys: string[] = [];
    for (const lesson of wordLessons(word, 'progress')) {
      for (const row of lessonSheetExercises(word, lesson)) {
        if (row.present && !row.sole) keys.push(`${lesson.id}:${row.exercise.id}`);
      }
    }
    return keys;
  });
  const title = mode === 'more' ? 'Show it in more places' : mode === 'less' ? 'Take it out' : 'Do you think you’ve learned it?';
  const sheetLessons = mode === 'more' ? wordLessons(word, lessonFilter) : wordLessons(word, 'progress');
  const toggle = (key: string) => setSelected(value => value.includes(key) ? value.filter(entry => entry !== key) : [...value, key]);
  const visibleKeys = sheetLessons.flatMap(lesson => lessonSheetExercises(word, lesson).filter(row => (mode === 'more' ? !row.present : row.present) && (mode === 'more' || !row.sole)).map(row => `${lesson.id}:${row.exercise.id}`));
  const allSelected = visibleKeys.length > 0 && visibleKeys.every(key => selected.includes(key));
  const toggleAll = () => setSelected(current => allSelected ? current.filter(key => !visibleKeys.includes(key)) : [...new Set([...current, ...visibleKeys])]);
  return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetBody}>
    <ChalkText numberOfLines={2} style={styles.sheetTitle}>{title}</ChalkText>
    <ChalkText numberOfLines={1} style={styles.sheetSubtitle}>{word.spanish} · {word.english}</ChalkText>
    <View style={styles.wordToken}><PaperText style={styles.wordTokenText}>{word.spanish}</PaperText></View>
    <ChalkText style={styles.wordFrequencyHint}>{mode === 'more' ? 'It will come up more often in the exercises you tick.' : mode === 'less' ? 'Where another word can take its place, it will. Where it’s the only word, it stays.' : 'Review your progress, then choose whether to archive this word.'}</ChalkText>
    {mode === 'learned' ? <View style={styles.learnedStatsSingle}><ChalkText numberOfLines={1} style={styles.learnedStatsLine}>12 times done · 9 of 10 with no mistakes</ChalkText><ProgressBar value={90} color={chalk.mint} /></View> : null}
    {mode === 'more' ? <View style={styles.liveFilters}>
      {(['learned', 'progress'] as const).map(status => (
        <Pressable key={status} onPress={() => setLessonFilter(status)} style={({ pressed }) => [styles.filterChip, styles.liveFilterChip, styles.shaderOutline, lessonFilter === status && styles.filterActive, pressed && styles.pressed]}>
          <ChalkOutline color={lessonFilter === status ? chalk.yellow : chalk.line} radius={20} strokeWidth={1.5} />
          <ChalkText style={[styles.filterText, lessonFilter === status && styles.filterTextActive]}>{status === 'learned' ? 'Learned' : 'In progress'}</ChalkText>
        </Pressable>
      ))}
    </View> : null}
    {visibleKeys.length > 0 ? <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: allSelected }} onPress={toggleAll} style={({ pressed }) => [styles.exerciseCheckRow, styles.rowShader, pressed && styles.pressed]}>
      <View style={styles.checkboxWrap}><ChalkOutline color={allSelected ? chalk.mint : chalk.muted} radius={6} strokeWidth={2} /><Text style={[styles.checkbox, styles.checkboxText, allSelected && styles.checkboxChecked]}>{allSelected ? '✓' : ''}</Text></View>
      <View style={styles.exerciseCheckCopy}><ChalkText style={styles.exerciseCheckTitle}>{allSelected ? 'Unselect all' : 'Select all'}</ChalkText></View>
      <ChalkFill color="#50585b" style={styles.exerciseCheckRule} />
    </Pressable> : null}
    {sheetLessons.map(lesson => {
      const rows = lessonSheetExercises(word, lesson).filter(row => mode === 'more' ? !row.present : row.present);
      if (rows.length === 0) return null;
      return <View key={lesson.id} style={styles.sheetLessonBlock}>
        <View style={styles.liveLessonRow}>
          <ChalkImage source={lessonStickerSource(lesson)} resizeMode="contain" style={styles.liveLessonSticker} />
          <ChalkText numberOfLines={1} style={styles.liveLessonTitle}>{lesson.title}</ChalkText>
        </View>
        {rows.map(row => {
          const key = `${lesson.id}:${row.exercise.id}`;
          const isSelected = selected.includes(key);
          const disabled = mode !== 'more' && row.sole;
          return <Pressable key={key} disabled={disabled} accessibilityState={{ checked: isSelected, disabled }} onPress={() => toggle(key)} style={({ pressed }) => [styles.exerciseCheckRow, styles.rowShader, disabled && styles.exerciseCheckDisabled, !disabled && pressed && styles.pressed]}>
            <View style={styles.checkboxWrap}><ChalkOutline color={disabled ? chalk.muted : isSelected ? chalk.mint : chalk.muted} radius={6} strokeWidth={2} /><Text style={[styles.checkbox, styles.checkboxText, isSelected && !disabled && styles.checkboxChecked]}>{isSelected && !disabled ? '✓' : ''}</Text></View>
            <View style={styles.exerciseCheckCopy}>
              <ChalkText style={[styles.exerciseCheckTitle, disabled && styles.exerciseCheckTitleDisabled]}>{row.exercise.title}</ChalkText>
              <ChalkText style={styles.exerciseCheckHint}>{mode === 'more' ? 'not in this exercise yet' : row.sole ? 'only word here · stays' : `will be swapped for ${row.swap}`}</ChalkText>
            </View>
            <ChalkFill color="#50585b" style={styles.exerciseCheckRule} />
          </Pressable>;
        })}
      </View>;
    })}
    <View style={styles.frequencySave}><OutlineButton title={mode === 'more' ? 'Add more' : mode === 'less' ? 'Take it out' : 'Yes, I’ve learned it'} subtitle={mode === 'learned' ? 'moves to Learned' : undefined} onPress={() => onSave(selected)} color={mode === 'less' ? chalk.coral : mode === 'learned' ? chalk.mint : chalk.yellow} icon={mode === 'learned' ? 'check' : undefined} /></View>
    {mode === 'learned' ? <OutlineButton title="Not yet" subtitle="keep practising" color={chalk.muted} onPress={onClose} /> : null}
  </ScrollView>;
}

function lessonSheetExercises(word: WordEntry, lesson: Lesson): { exercise: (typeof exercises)[number]; present: boolean; sole: boolean; swap: string }[] {
  return exercises.slice(0, 4).map(exercise => {
    const hash = [...`${word.spanish}|${lesson.id}|${exercise.id}`].reduce((total, character) => total + character.charCodeAt(0), 0);
    const present = hash % 3 !== 0;
    const sole = present && hash % 5 === 0;
    const fallback = baseWords[hash % baseWords.length]?.spanish ?? 'otro';
    const swap = fallback === word.spanish ? baseWords[(hash + 1) % baseWords.length]?.spanish ?? 'otro' : fallback;
    return { exercise, present, sole, swap };
  });
}

function WordChip({ word, count, onPress, selected = false, enterDelay = 0, revealKey = 0, onLayout }: { word: WordEntry; count: number; onPress: () => void; selected?: boolean; enterDelay?: number; revealKey?: number; onLayout?: (event: LayoutChangeEvent) => void }) {
  const wordHash = word.spanish.split('').reduce((total, character) => total + character.charCodeAt(0), 0);
  const stickerIndex = wordHash % chalkCatAssets.paperStickers.length;
  const width = getWordChipWidth(word.spanish);
  const fadeStyle = useRevealFade(true, revealKey, enterDelay, 160);
  return <Animated.View onLayout={onLayout} style={[styles.wordChipEntrance, { width, height: 50 }, fadeStyle]}>
    <Pressable onPress={onPress} style={({ pressed }) => [styles.wordChip, { width }, pressed && styles.pressed]}>
    <ChalkImage source={chalkCatAssets.paperStickers[stickerIndex]} resizeMode="stretch" style={styles.wordNoteImage} />
    {selected ? <View pointerEvents="none" style={styles.wordSelectedOutline}><ChalkOutline color={chalk.yellow} radius={16} strokeWidth={2} styleType="chalkSketch" seed={`word-${word.spanish}`} /></View> : null}
    <View style={styles.wordChipContent}><PaperText numberOfLines={1} style={styles.wordChipText}>{word.spanish}</PaperText></View>
    <PaperText font={paperFonts.readable} inkColor={paperInkColors[wordHash % paperInkColors.length]} style={styles.wordCount}>{count}</PaperText>
    </Pressable>
  </Animated.View>;
}

function wordMeta(word: WordEntry): { part: string; set: string } {
  for (const list of allWordLists) {
    if (list.words.some(entry => entry.spanish === word.spanish && entry.english === word.english)) {
      return { part: list.id === 'common-verbs' ? 'Verb' : 'Noun', set: list.title };
    }
  }
  if (word.english.startsWith('dummy verb')) return { part: 'Verb', set: 'Practice verbs' };
  if (word.english.startsWith('dummy prep')) return { part: 'Preposition', set: 'Practice prepositions' };
  return { part: 'Noun', set: 'Practice words' };
}

function wordLesson(word: WordEntry): Lesson {
  for (const list of allWordLists) {
    if (list.words.some(entry => entry.spanish === word.spanish && entry.english === word.english)) {
      const lessonId = list.id === 'animals' ? 'animals' : list.id === 'food' ? 'food' : list.id === 'common-verbs' ? 'irregular' : 'travel';
      return lessons.find(lesson => lesson.id === lessonId) ?? lessons[0];
    }
  }
  if (word.english.startsWith('dummy verb')) return lessons.find(lesson => lesson.id === 'irregular') ?? lessons[0];
  if (word.english.startsWith('dummy prep')) return lessons.find(lesson => lesson.id === 'prepositions') ?? lessons[0];
  if (word.english.startsWith('dummy short')) return lessons.find(lesson => lesson.id === 'greetings') ?? lessons[0];
  return lessons.find(lesson => lesson.id === 'food') ?? lessons[0];
}

function wordLessons(word: WordEntry, filter: 'learned' | 'progress' | 'future'): Lesson[] {
  const state: LessonState = filter === 'future' ? 'ahead' : filter;
  const primary = wordLesson(word);
  const pool = lessons.filter(lesson => lesson.state === state);
  if (pool.length === 0) return [];
  const hash = [...word.spanish].reduce((total, character) => total + character.charCodeAt(0), 0);
  const wanted = state === 'progress' ? 2 + (hash % 2) : 3;
  const start = hash % pool.length;
  const ordered = pool.slice(start).concat(pool.slice(0, start));
  const picked = ordered.slice(0, Math.min(wanted, pool.length));
  if (primary.state === state && !picked.some(lesson => lesson.id === primary.id)) {
    picked[picked.length - 1] = primary;
  }
  return picked;
}

function lessonStickerSource(lesson: Lesson) {
  const stateLessons = lessons.filter(item => item.state === lesson.state);
  const lessonIndex = Math.max(0, stateLessons.findIndex(item => item.id === lesson.id));
  const group = lessonStickerGroups[lesson.state];
  return group[lessonIndex % group.length];
}

function lessonExerciseStatus(lesson: Lesson, index: number): 'learned' | 'progress' | 'future' {
  if (lesson.state === 'learned') return 'learned';
  if (lesson.state === 'ahead') return 'future';
  return index === 0 ? 'learned' : index === 1 ? 'progress' : 'future';
}

function exerciseSeenCount(word: WordEntry, index: number): number {
  const hash = word.spanish.split('').reduce((total, character) => total + character.charCodeAt(0), 0);
  return ((hash + index * 5) % 11) + 2;
}

function wordsForGroup(group: WordGroup): WordEntry[] {
  if (group === 'learned') return [...baseWords.slice(0, 10), ...dummyWords.slice(0, 40)];
  if (group === 'progress') return [...baseWords.slice(10, 19), ...dummyWords.slice(40, 80)];
  return [...baseWords.slice(19), ...dummyWords.slice(80)];
}

function overviewWordsForGroup(group: WordGroup): WordEntry[] {
  const examples = wordsForGroup(group);
  return Array.from({ length: 120 }, (_, index) => examples[index % examples.length]);
}

const styles = StyleSheet.create({
  wordChipEntrance: { alignSelf: 'flex-start' },
  page: { flex: 1, position: 'relative', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, justifyContent: 'flex-start' }, group: { marginBottom: 6 }, groupHeading: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: -14, marginBottom: 6 }, groupIcon: { width: 34, alignItems: 'center', justifyContent: 'center' }, groupTitle: { color: chalk.paper, fontSize: 19, flex: 1, fontWeight: '700', fontStyle: 'italic' }, wordCloud: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, borderTopWidth: 1, borderColor: '#586064', paddingTop: 8 }, wordChip: { position: 'relative', alignSelf: 'flex-start', flexShrink: 0, overflow: 'visible', borderRadius: 8, minWidth: 72, height: 50, justifyContent: 'center' }, wordChipContent: { marginLeft: 8, marginRight: 18, alignSelf: 'stretch', justifyContent: 'center' }, wordChipText: { color: chalk.ink, fontSize: 19, fontWeight: '800', fontStyle: 'italic' }, wordNoteImage: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }, wordCount: { position: 'absolute', right: 3, top: 2, minWidth: 12, textAlign: 'center', fontSize: 11 }, wordSelectedOutline: { position: 'absolute', left: -7, right: -7, top: -7, bottom: -7 }, detailPage: { paddingHorizontal: 20, paddingBottom: 30 }, wordDetailCard: { padding: 20, borderWidth: 2, borderColor: chalk.yellow, borderRadius: 22, backgroundColor: chalk.panel }, wordTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, wordDetailSpanish: { color: chalk.yellow, fontSize: 32, fontWeight: '900', fontStyle: 'italic' }, wordNumber: { color: chalk.paper, fontSize: 32, fontWeight: '800' }, wordDetailMeaning: { color: chalk.muted, fontSize: 16, fontStyle: 'italic', marginTop: 4 }, wordSectionTitle: { color: chalk.muted, fontSize: 14, marginTop: 21, fontStyle: 'italic' }, locationRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, marginBottom: 8 }, locationIcon: { fontSize: 24, color: chalk.yellow }, locationTitle: { color: chalk.paper, fontSize: 19, fontWeight: '800', fontStyle: 'italic' }, statusRow: { minHeight: 43, borderBottomWidth: 1, borderColor: '#454c4e', flexDirection: 'row', alignItems: 'center', gap: 10 }, statusMark: { width: 26, fontSize: 21, textAlign: 'center' }, statusName: { flex: 1, color: chalk.paper, fontSize: 16, fontStyle: 'italic' }, statusMeta: { color: chalk.muted, fontSize: 13, fontStyle: 'italic' }, wordActions: { gap: 10, marginTop: 20 }, wordToken: { alignSelf: 'flex-start', borderRadius: 8, backgroundColor: '#f2df9e', paddingHorizontal: 15, paddingVertical: 10, marginBottom: 12 }, wordTokenText: { color: chalk.ink, fontSize: 20, fontWeight: '800', fontStyle: 'italic' }, wordFrequencyHint: { color: chalk.muted, fontSize: 16, fontStyle: 'italic', marginBottom: 16 }, exerciseCheckRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 63, borderBottomWidth: 1, borderStyle: 'dashed', borderColor: '#50585b' }, checkbox: { width: 30, height: 30, borderWidth: 2, borderRadius: 6, borderColor: chalk.muted, color: chalk.mint, textAlign: 'center', textAlignVertical: 'center', fontSize: 21 }, checkboxChecked: { borderColor: chalk.mint }, exerciseCheckCopy: { flex: 1 }, exerciseCheckTitle: { color: chalk.paper, fontSize: 18, fontStyle: 'italic', fontWeight: '700' }, exerciseCheckHint: { color: chalk.muted, fontSize: 13, fontStyle: 'italic' }, learnedStats: { flexDirection: 'row', gap: 10, marginBottom: 15 }, statBox: { flex: 1, color: chalk.paper, padding: 16, borderWidth: 1.5, borderColor: chalk.muted, borderRadius: 14, textAlign: 'center', fontSize: 15 }, frequencySave: { marginTop: 22, marginBottom: 12 },
  moreEllipsis: { minWidth: 56, height: 50, justifyContent: 'center', alignItems: 'center' }, moreEllipsisText: { color: chalk.yellow, fontSize: 26, fontWeight: '800' },
  filters: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, marginBottom: 12 }, filterChip: { borderColor: chalk.line, borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7 }, filterActive: { borderColor: chalk.yellow }, filterText: { color: chalk.muted, fontStyle: 'italic' }, filterTextActive: { color: chalk.yellow }, listPage: { paddingHorizontal: 20, paddingBottom: 28 },   wordCloudRule: { position: 'absolute', top: 0, left: 0, right: 0, height: 1 },
  shaderOutline: { position: 'relative', borderWidth: 0 },
  wordCloudShader: { position: 'relative', borderTopWidth: 0 },
  shaderCard: { position: 'relative', borderWidth: 0 },
  rowShader: { position: 'relative', borderBottomWidth: 0 },
  statusRule: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 1 },
  checkboxWrap: { position: 'relative', width: 30, height: 30, justifyContent: 'center', alignItems: 'center' },
  checkboxText: { borderWidth: 0 },
  exerciseCheckRule: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 1 },
  headingWrap: { position: 'relative', zIndex: 10 },
  headingRow: { flexDirection: 'row', alignItems: 'flex-start' },
  headingTitleWrap: { flex: 1 },
  infoButton: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  hintDismiss: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 19 },
  hintBubble: { position: 'absolute', left: 20, right: 20, zIndex: 20, elevation: 5, marginTop: 4, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: chalk.panel, borderRadius: 14 },
  hintText: { color: chalk.muted, fontSize: 14, fontStyle: 'italic' },
  wordPanel: { position: 'relative', width: '100%', backgroundColor: chalk.panel, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, gap: 8, marginTop: 4, marginBottom: 4 },
  wordPanelTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  wordPanelWordWrap: { flex: 1, minWidth: 0 },
  wordPanelWord: { color: chalk.paper, fontSize: 20, fontWeight: '800', fontStyle: 'italic' },
  wordPanelTranslation: { color: chalk.muted, fontSize: 15, fontStyle: 'italic', marginTop: 2 },

  wordPanelCountWrap: { alignItems: 'flex-end' },
  wordPanelCount: { color: chalk.yellow, fontSize: 18, fontWeight: '800', fontStyle: 'italic' },
  wordPanelCountLabel: { color: chalk.muted, fontSize: 11, fontStyle: 'italic' },
  liveHead: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  liveTitle: { color: chalk.muted, fontSize: 14, fontStyle: 'italic' },
  liveFilters: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', flexShrink: 1 },
  liveFilterChip: { paddingHorizontal: 9, paddingVertical: 5 },
  liveLessonRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  liveLessonSticker: { width: 48, height: 48 },
  liveLessonTitle: { color: chalk.paper, fontSize: 18, fontWeight: '800', fontStyle: 'italic', flex: 1 },
  liveLessonStatus: { fontSize: 20, width: 26, textAlign: 'center' },
  wordPanelButtons: { flexDirection: 'row', gap: 8, alignItems: 'stretch' },
  wordPanelButton: { flex: 1 },
  pressed: { opacity: 0.6 },
  sheetBody: { paddingBottom: 8 },
  sheetTitle: { color: chalk.yellow, fontSize: 22, fontWeight: '800', fontStyle: 'italic', textAlign: 'center' },
  sheetSubtitle: { color: chalk.yellow, fontSize: 13, marginTop: 2, marginBottom: 10, textAlign: 'center' },
  sheetLessonBlock: { marginTop: 10 },
  exerciseCheckDisabled: { opacity: 0.45 },
  exerciseCheckTitleDisabled: { color: chalk.muted },
  learnedStatsSingle: { marginBottom: 12 },
  learnedStatsLine: { color: chalk.paper, fontSize: 15, fontStyle: 'italic' },
});
