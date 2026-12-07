import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { allWordLists, WordEntry } from '../../../data/wordsData';
import { chalkCatAssets } from '../ui/assets';
import { BackHeading, OutlineButton, PageFrame, PageHeading } from '../ui/ChalkUI';
import { ChalkFill } from '../ui/ChalkFill';
import { ChalkOutline } from '../ui/ChalkOutline';
import { ChalkIcon, type ChalkIconName } from '../ui/ChalkIcon';
import { ChalkText } from '../ui/ChalkText';
import { PaperText } from '../ui/PaperText';
import { paperFonts, paperInkColors } from '../ui/paperTheme';
import { HandDrawnStroke } from '../ui/strokes/HandDrawnStroke';
import { chalk } from '../ui/theme';

export type WordGroup = 'learned' | 'progress' | 'ahead';

const words = allWordLists.flatMap(list => list.words);
const wordGroups: { key: WordGroup; title: string; count: string; color: string; icon: ChalkIconName }[] = [
  { key: 'learned', title: 'Words learned', count: '1,240', color: '#cce4dd', icon: 'check' },
  { key: 'progress', title: 'Words in progress', count: '86', color: '#f4df9e', icon: 'play' },
  { key: 'ahead', title: 'Words ahead', count: '1,674', color: 'transparent', icon: 'clock' },
];

export function WordsScreen({ onWord, onGroup }: { onWord: (word: WordEntry, group: WordGroup) => void; onGroup: (group: WordGroup) => void }) {
  const [pageSize, setPageSize] = useState({ width: 0, height: 0 });
  const [headingHeight, setHeadingHeight] = useState(0);
  const [sectionHeadingHeight, setSectionHeadingHeight] = useState(0);
  const reservedHeight = headingHeight + sectionHeadingHeight * wordGroups.length + 92;
  const cloudHeight = Math.max(0, pageSize.height - reservedHeight);
  const baseRows = Math.max(1, Math.floor(cloudHeight / (wordGroups.length * 51)));
  const extraRows = Math.min(wordGroups.length - 1, Math.floor(Math.max(0, cloudHeight - baseRows * wordGroups.length * 51) / 51));
  const cloudWidth = Math.max(0, pageSize.width - 40);
  return <View style={styles.page} onLayout={event => {
    const { width, height } = event.nativeEvent.layout;
    setPageSize(current => current.width === width && current.height === height ? current : { width, height });
  }}>
    <View onLayout={event => setHeadingHeight(event.nativeEvent.layout.height)}><PageHeading title="Words" subtitle="Small number = how many times shown" compact /></View>
    {wordGroups.map((group, groupIndex) => <View key={group.key} style={styles.group}>
      <View onLayout={event => {
        const height = event.nativeEvent.layout.height;
        setSectionHeadingHeight(current => current === height ? current : height);
      }} style={styles.groupHeading}><View style={styles.groupIcon}><ChalkIcon name={group.icon} size={34} color={groupIndex === 0 ? chalk.mint : groupIndex === 1 ? chalk.yellow : chalk.muted} /></View><ChalkText numberOfLines={1} style={styles.groupTitle}>{group.count} {group.title.toLowerCase().replace('words ', 'words ')}</ChalkText><Pressable onPress={() => onGroup(group.key)} style={[styles.detailsPill, styles.detailsPillLarge, styles.shaderOutline]}><ChalkOutline color={chalk.line} radius={18} strokeWidth={2} /><View style={styles.detailsContent}><ChalkText style={styles.detailsTextLarge}>More details</ChalkText><ChalkIcon name="info" size={16} color={chalk.muted} /></View></Pressable></View>
      <View style={[styles.wordCloud, styles.wordCloudShader]}><HandDrawnStroke color="#586064" strokeWidth={1} shape="line" styleType="chalkClean" style={styles.wordCloudRule} seed="word-cloud-separator" />{overviewWordsForGroup(group.key).slice(0, getVisibleWordCount(overviewWordsForGroup(group.key), cloudWidth, baseRows + (groupIndex >= wordGroups.length - extraRows ? 1 : 0))).map((word, index) => <WordChip key={`${word.spanish}-${index}`} word={word} count={(index * 7 + 4) % 20 + 1} onPress={() => onWord(word, group.key)} />)}<Pressable onPress={() => onGroup(group.key)} style={styles.moreEllipsis}><ChalkText style={styles.moreEllipsisText}>…</ChalkText></Pressable></View>
    </View>)}
  </View>;
}

function getVisibleWordCount(groupWords: WordEntry[], availableWidth: number, maxRows: number) {
  let wordIndex = 0;
  for (let row = 0; row < maxRows && wordIndex < groupWords.length; row += 1) {
    let usedWidth = 0;
    const isLastRow = row === maxRows - 1;
    while (wordIndex < groupWords.length) {
      const gap = usedWidth > 0 ? 1 : 0;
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

export function WordListScreen({ group, onBack, onWord }: { group: WordGroup; onBack: () => void; onWord: (word: WordEntry) => void }) {
  const [filter, setFilter] = useState('All');
  const filters = ['All', 'Verbs', 'Prepositions', 'Weak'];
  const list = wordsForGroup(group);
  const visibleWords = filter === 'All' ? list : list.filter(word => {
    if (filter === 'Verbs') return /(?:ar|er|ir)$/.test(word.spanish);
    if (filter === 'Prepositions') return ['con', 'sin', 'en', 'a', 'de'].some(part => word.spanish.includes(part));
    return word.spanish.length <= 5;
  });
  return <>
    <BackHeading title={group === 'progress' ? 'In progress' : group === 'learned' ? 'Learned' : 'Words ahead'} count={`${group === 'progress' ? 86 : list.length} words`} onBack={onBack} />
    <View style={styles.filters}>{filters.map(item => <Pressable key={item} onPress={() => setFilter(item)} style={[styles.filterChip, styles.shaderOutline, filter === item && styles.filterActive]}><ChalkOutline color={filter === item ? chalk.yellow : chalk.line} radius={20} strokeWidth={1.5} /><ChalkText style={[styles.filterText, filter === item && styles.filterTextActive]}>{item}</ChalkText></Pressable>)}</View>
    <ScrollView contentContainerStyle={styles.listPage} showsVerticalScrollIndicator={false}>
      <View style={[styles.wordCloud, styles.wordCloudShader]}><HandDrawnStroke color="#586064" strokeWidth={1} shape="line" styleType="chalkClean" style={styles.wordCloudRule} seed="word-list-separator" />{visibleWords.map((word, index) => <WordChip key={`${word.spanish}-${index}`} word={word} count={(index * 7 + 4) % 20 + 1} onPress={() => onWord(word)} />)}</View>
      {group === 'progress' ? visibleWords.map(word => <Pressable key={word.spanish} onPress={() => onWord(word)} style={[styles.wordProgressCard, styles.shaderCard]}><ChalkOutline color={chalk.yellow} radius={20} strokeWidth={1.5} />
        <ChalkText style={styles.wordProgressSpanish}>{word.spanish}</ChalkText><ChalkText style={styles.wordProgressMeaning}>{word.english} · verb + phrase</ChalkText>
        <ChalkText style={styles.wordProgressMeta}>WHERE IT LIVES</ChalkText><ChalkText style={styles.wordProgressLesson}>Prepositions · Hidden word · learning 1×</ChalkText>
      </Pressable>) : null}
    </ScrollView>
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
        {linkedExercises.map((exercise, index) => <Pressable key={exercise} onPress={() => onExercise(exercise)} style={[styles.statusRow, styles.rowShader]}><Text style={[styles.statusMark, { color: index === 0 ? chalk.mint : chalk.yellow }]}>{index === 0 ? '✓' : '◐'}</Text><ChalkText style={styles.statusName}>{exercise}</ChalkText><ChalkText style={styles.statusMeta}>{index === 0 ? 'learned · 3×' : 'learning · 1×'}</ChalkText><ChalkFill color="#454c4e" style={styles.statusRule} /></Pressable>)}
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
      {mode === 'learned' ? <View style={styles.learnedStats}><ChalkText style={styles.statBox}>12  times done</ChalkText><ChalkText style={styles.statBox}>9  with no mistakes</ChalkText></View> : null}
      {items.map((item, index) => <Pressable key={item} onPress={() => setSelected(value => value.includes(item) ? value.filter(entry => entry !== item) : [...value, item])} style={[styles.exerciseCheckRow, styles.rowShader]}>
        <View style={styles.checkboxWrap}><ChalkOutline color={selected.includes(item) ? chalk.mint : chalk.muted} radius={6} strokeWidth={2} /><Text style={[styles.checkbox, styles.checkboxText, selected.includes(item) && styles.checkboxChecked]}>{selected.includes(item) ? '✓' : ''}</Text></View><View style={styles.exerciseCheckCopy}><ChalkText style={styles.exerciseCheckTitle}>{item}</ChalkText>{index > 0 ? <ChalkText style={styles.exerciseCheckHint}>{selected.includes(item) ? 'swapped for another word' : 'only word here · stays'}</ChalkText> : null}</View><ChalkFill color="#50585b" style={styles.exerciseCheckRule} />
      </Pressable>)}
      <View style={styles.frequencySave}><OutlineButton title={mode === 'more' ? 'Add more' : mode === 'less' ? 'Take it out' : 'Yes, I’ve learned it'} subtitle={mode === 'learned' ? 'moves to Learned' : undefined} onPress={() => onSave(selected)} color={mode === 'less' ? chalk.coral : mode === 'learned' ? chalk.mint : chalk.yellow} icon={mode === 'learned' ? 'check' : undefined} /></View>
      {mode === 'learned' ? <OutlineButton title="Not yet" subtitle="keep practising" color={chalk.muted} onPress={onBack} /> : null}
    </PageFrame>
  </>;
}

function WordChip({ word, count, onPress }: { word: WordEntry; count: number; onPress: () => void }) {
  const wordHash = word.spanish.split('').reduce((total, character) => total + character.charCodeAt(0), 0);
  const stickerIndex = wordHash % chalkCatAssets.paperStickers.length;
  return <Pressable onPress={onPress} style={[styles.wordChip, { width: getWordChipWidth(word.spanish) }]}>
    <Image source={chalkCatAssets.paperStickers[stickerIndex]} resizeMode="stretch" style={styles.wordNoteImage} />
    <View style={styles.wordChipContent}><PaperText numberOfLines={1} style={styles.wordChipText}>{word.spanish}</PaperText></View>
    <PaperText font={paperFonts.readable} inkColor={paperInkColors[wordHash % paperInkColors.length]} style={styles.wordCount}>{count}</PaperText>
  </Pressable>;
}

function wordsForGroup(group: WordGroup): WordEntry[] {
  if (group === 'learned') return words.slice(0, 10);
  if (group === 'progress') return words.slice(10, 19);
  return words.slice(19);
}

function overviewWordsForGroup(group: WordGroup): WordEntry[] {
  const examples = wordsForGroup(group);
  return Array.from({ length: 60 }, (_, index) => examples[index % examples.length]);
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, justifyContent: 'flex-start' }, group: { marginBottom: 6 }, groupHeading: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: -14, marginBottom: 6 }, groupIcon: { width: 34, alignItems: 'center', justifyContent: 'center' }, groupTitle: { color: chalk.paper, fontSize: 19, flex: 1, fontWeight: '700', fontStyle: 'italic' }, detailsPill: { borderWidth: 1, borderStyle: 'dashed', borderColor: chalk.line, borderRadius: 18, paddingHorizontal: 10, paddingVertical: 6 }, detailsText: { color: chalk.muted, fontSize: 11, fontStyle: 'italic' }, wordCloud: { flexDirection: 'row', flexWrap: 'wrap', gap: 1, borderTopWidth: 1, borderColor: '#586064', paddingTop: 8 }, wordChip: { position: 'relative', alignSelf: 'flex-start', flexShrink: 0, overflow: 'visible', borderRadius: 8, marginTop: 1, minWidth: 72, height: 50, justifyContent: 'center' }, wordChipContent: { marginLeft: 8, marginRight: 18, alignSelf: 'stretch', justifyContent: 'center' }, wordChipText: { color: chalk.ink, fontSize: 19, fontWeight: '800', fontStyle: 'italic' }, wordNoteImage: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }, wordCount: { position: 'absolute', right: 3, top: 2, minWidth: 12, textAlign: 'center', fontSize: 11 }, filters: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, marginBottom: 12 }, filterChip: { borderColor: chalk.line, borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7 }, filterActive: { borderColor: chalk.yellow }, filterText: { color: chalk.muted, fontStyle: 'italic' }, filterTextActive: { color: chalk.yellow }, listPage: { paddingHorizontal: 20, paddingBottom: 28 }, wordProgressCard: { marginTop: 14, padding: 18, borderWidth: 1.5, borderColor: chalk.yellow, borderRadius: 20, backgroundColor: chalk.panel }, wordProgressSpanish: { color: chalk.yellow, fontSize: 26, fontWeight: '800', fontStyle: 'italic' }, wordProgressMeaning: { color: chalk.muted, fontSize: 15, fontStyle: 'italic', marginTop: 4 }, wordProgressMeta: { color: chalk.muted, marginTop: 17, fontSize: 13, fontStyle: 'italic' }, wordProgressLesson: { color: chalk.paper, marginTop: 8, fontSize: 16, fontWeight: '700' }, detailPage: { paddingHorizontal: 20, paddingBottom: 30 }, wordDetailCard: { padding: 20, borderWidth: 2, borderColor: chalk.yellow, borderRadius: 22, backgroundColor: chalk.panel }, wordTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, wordDetailSpanish: { color: chalk.yellow, fontSize: 32, fontWeight: '900', fontStyle: 'italic' }, wordNumber: { color: chalk.paper, fontSize: 32, fontWeight: '800' }, wordDetailMeaning: { color: chalk.muted, fontSize: 16, fontStyle: 'italic', marginTop: 4 }, wordSectionTitle: { color: chalk.muted, fontSize: 14, marginTop: 21, fontStyle: 'italic' }, locationRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, marginBottom: 8 }, locationIcon: { fontSize: 24, color: chalk.yellow }, locationTitle: { color: chalk.paper, fontSize: 19, fontWeight: '800', fontStyle: 'italic' }, statusRow: { minHeight: 43, borderBottomWidth: 1, borderColor: '#454c4e', flexDirection: 'row', alignItems: 'center', gap: 10 }, statusMark: { width: 26, fontSize: 21, textAlign: 'center' }, statusName: { flex: 1, color: chalk.paper, fontSize: 16, fontStyle: 'italic' }, statusMeta: { color: chalk.muted, fontSize: 13, fontStyle: 'italic' }, wordActions: { gap: 10, marginTop: 20 }, wordToken: { alignSelf: 'flex-start', borderRadius: 8, backgroundColor: '#f2df9e', paddingHorizontal: 15, paddingVertical: 10, marginBottom: 12 }, wordTokenText: { color: chalk.ink, fontSize: 20, fontWeight: '800', fontStyle: 'italic' }, wordFrequencyHint: { color: chalk.muted, fontSize: 16, fontStyle: 'italic', marginBottom: 16 }, exerciseCheckRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 63, borderBottomWidth: 1, borderStyle: 'dashed', borderColor: '#50585b' }, checkbox: { width: 30, height: 30, borderWidth: 2, borderRadius: 6, borderColor: chalk.muted, color: chalk.mint, textAlign: 'center', textAlignVertical: 'center', fontSize: 21 }, checkboxChecked: { borderColor: chalk.mint }, exerciseCheckCopy: { flex: 1 }, exerciseCheckTitle: { color: chalk.paper, fontSize: 18, fontStyle: 'italic', fontWeight: '700' }, exerciseCheckHint: { color: chalk.muted, fontSize: 13, fontStyle: 'italic' }, learnedStats: { flexDirection: 'row', gap: 10, marginBottom: 15 }, statBox: { flex: 1, color: chalk.paper, padding: 16, borderWidth: 1.5, borderColor: chalk.muted, borderRadius: 14, textAlign: 'center', fontSize: 15 }, frequencySave: { marginTop: 22, marginBottom: 12 },
  moreEllipsis: { minWidth: 56, height: 50, justifyContent: 'center', alignItems: 'center' }, moreEllipsisText: { color: chalk.yellow, fontSize: 26, fontWeight: '800' },
  wordCloudRule: { position: 'absolute', top: 0, left: 0, right: 0, height: 1 },
  shaderOutline: { position: 'relative', borderWidth: 0 },
  wordCloudShader: { position: 'relative', borderTopWidth: 0 },
  detailsContent: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  detailsPillLarge: { paddingHorizontal: 12, paddingVertical: 8 },
  detailsTextLarge: { color: chalk.muted, fontSize: 13, fontStyle: 'italic' },
  shaderCard: { position: 'relative', borderWidth: 0 },
  rowShader: { position: 'relative', borderBottomWidth: 0 },
  statusRule: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 1 },
  checkboxWrap: { position: 'relative', width: 30, height: 30, justifyContent: 'center', alignItems: 'center' },
  checkboxText: { borderWidth: 0 },
  exerciseCheckRule: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 1 },
});
