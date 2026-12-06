import { Fragment, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { chalkCatAssets } from '../ui/assets';
import { BackHeading, CheckRow, OutlineButton, PageFrame, PageHeading, ProgressBar } from '../ui/ChalkUI';
import { ChalkOutline } from '../ui/ChalkOutline';
import { ChalkIcon, type ChalkIconName } from '../ui/ChalkIcon';
import { ChalkText } from '../ui/ChalkText';
import { PaperInkProvider, PaperText } from '../ui/PaperText';
import { paperFonts } from '../ui/paperTheme';
import { chalk } from '../ui/theme';
import { FabricPocket, getFabricPocketBackHeight } from '../ui/pockets/FabricPocket';
import { exercises, Lesson, LessonState } from '../model';

type LessonsScreenProps = {
  lessonItems: Lesson[];
  onSectionDetails: (state: LessonState) => void;
  onLessonMenu: (lesson: Lesson) => void;
  onContinue: () => void;
};

const sections: { state: LessonState; title: string; icon: ChalkIconName }[] = [
  { state: 'learned', title: 'Lessons learned', icon: 'check' },
  { state: 'progress', title: 'Lessons in progress', icon: 'play' },
  { state: 'ahead', title: 'Lessons ahead', icon: 'clock' },
];

const lessonStickerGroups = {
  learned: chalkCatAssets.lessonStickers.slice(0, 10),
  progress: chalkCatAssets.lessonStickers.slice(10, 18),
  ahead: chalkCatAssets.lessonStickers.slice(18),
};

export function LessonsScreen({ lessonItems, onSectionDetails, onLessonMenu, onContinue }: LessonsScreenProps) {
  const { height, width } = useWindowDimensions();
  const compact = height < 750;
  const pocketTileScale = compact ? 0.28 : 0.34;
  const pocketWidth = width - 40;
  const stickerHeight = Math.min(
    getFabricPocketBackHeight('green', pocketWidth, pocketTileScale),
    getFabricPocketBackHeight('yellow', pocketWidth, pocketTileScale),
  ) * 0.6;
  const pocketStickerHeight = stickerHeight * 1.8;
  return <View style={styles.homeScreen}>
    <PageHeading title="Lessons" compact />
    {sections.map(section => <View key={section.state} style={[styles.section, section.state === 'progress' && styles.progressSection, compact && styles.compactSection]}>
      <View style={[styles.sectionHeading, styles.sectionHeadingWide, compact && styles.sectionHeadingCompact]}>
        <View style={[styles.sectionIcon, styles.sectionIconLarge]}><ChalkIcon name={section.icon} size={34} color={section.state === 'learned' ? chalk.mint : section.state === 'progress' ? chalk.yellow : chalk.muted} /></View>
        <ChalkText numberOfLines={1} style={[styles.sectionTitle, styles.sectionTitleLarge]}>{section.title} ({lessonStickerGroups[section.state].length})</ChalkText>
        <Pressable onPress={() => onSectionDetails(section.state)} style={[styles.detailsPill, styles.detailsPillLarge, styles.shaderOutline]}><ChalkOutline color={chalk.line} radius={18} strokeWidth={2} /><View style={styles.detailsContent}><ChalkText style={styles.detailsTextLarge}>More details</ChalkText><ChalkIcon name="info" size={16} color={chalk.muted} /></View></Pressable>
      </View>
      {section.state === 'progress'
        ? <InProgressShelf lessonItems={lessonItems} onLessonMenu={onLessonMenu} onSectionDetails={onSectionDetails} onContinue={onContinue} stickerHeight={stickerHeight} compact={compact} />
        : <PocketSection state={section.state} lessonItems={lessonItems} onLessonMenu={onLessonMenu} onSectionDetails={onSectionDetails} tileScale={pocketTileScale} stickerHeight={pocketStickerHeight} />}
    </View>)}
  </View>;
}

function PocketSection({ state, lessonItems, onLessonMenu, onSectionDetails, tileScale, stickerHeight }: { state: Exclude<LessonState, 'progress'>; lessonItems: Lesson[]; onLessonMenu: (lesson: Lesson) => void; onSectionDetails: (state: LessonState) => void; tileScale: number; stickerHeight: number }) {
  const { width: screenWidth } = useWindowDimensions();
  const stickers = lessonStickerGroups[state];
  const matchingLessons = lessonItems.filter(lesson => lesson.state === state);
  const pocketWidth = screenWidth - 40;
  const horizontalPadding = pocketWidth * 0.1;
  const usableWidth = pocketWidth - horizontalPadding * 2;
  const stickerSize = Math.min(stickerHeight, usableWidth / (stickers.length * 0.5));
  const stickerAngles = [-9, 7, -4, 11, -7, 5, -12, 8, -3, 10, -6, 4];
  return <FabricPocket variation={state === 'learned' ? 'green' : 'yellow'} width={screenWidth - 40} tileScale={tileScale}>
    <View style={[styles.pocketStickers, { width: pocketWidth, height: stickerSize * 1.4 }]}>{stickers.map((source, index) => {
      const lesson = matchingLessons[index];
      const left = horizontalPadding + index * ((usableWidth - stickerSize) / Math.max(stickers.length - 1, 1));
      return <Pressable key={index} onPress={() => lesson ? onLessonMenu(lesson) : onSectionDetails(state)} style={[styles.pocketSticker, { left, top: (0.35 + [0, 0.12, 0.04, 0.16][index % 4]) * stickerSize * 1.4, width: stickerSize, height: stickerSize, transform: [{ rotate: `${stickerAngles[index % stickerAngles.length]}deg` }], zIndex: index }]}>
        <Image source={source} resizeMode="contain" style={{ width: stickerSize, height: stickerSize }} />
      </Pressable>;
    })}</View>
  </FabricPocket>;
}

function InProgressShelf({ lessonItems, onLessonMenu, onSectionDetails, onContinue, stickerHeight, compact }: { lessonItems: Lesson[]; onLessonMenu: (lesson: Lesson) => void; onSectionDetails: (state: LessonState) => void; onContinue: () => void; stickerHeight: number; compact: boolean }) {
  const { width: screenWidth } = useWindowDimensions();
  const progressLessons = lessonItems.filter(lesson => lesson.state === 'progress');
  const stickers = lessonStickerGroups.progress;
  const stickerAngles = [-8, 6, -4, 10, -7, 4, -11, 7];
  const [stickerDrops] = useState(() => stickers.map(() => Math.random() * 0.15));
  const stickerSize = Math.min(stickerHeight, (screenWidth - 40) / (stickers.length * 0.5));
  const cardWidth = stickerSize * 0.48;
  const cardHeight = stickerSize * 0.58;
  const paperWidth = cardWidth * 0.82 * 3.6;
  const paperHeight = cardHeight * 0.82 * 3.6;
  const paperTop = (cardHeight - paperHeight) / 2;
  const lessonImageSize = paperWidth * 0.48;
  const pinSize = paperWidth * 0.17;
  const titleWidth = paperWidth * 0.84;
  const stickerDrop = stickerSize * 0.25;
  const stickerTop = -paperTop + stickerSize * 0.12 + stickerDrop;
  const stickerShelfHeight = stickerSize * 0.12 + paperHeight + 8 + stickerDrop;
  return <View style={styles.inProgressContent}>
    <View style={[styles.lessonShelf, { height: stickerShelfHeight }]}><View style={[styles.lessonCards, { height: stickerSize }]}>{stickers.map((source, index) => {
      const lesson = progressLessons[index];
      const left = index * ((screenWidth - 40 - cardWidth) / (stickers.length - 1));
      const top = stickerTop + paperHeight * stickerDrops[index];
      return <Pressable key={index} onPress={() => lesson ? onLessonMenu(lesson) : onSectionDetails('progress')} style={[styles.lessonSticker, { left, top, width: cardWidth, height: cardHeight, transform: [{ rotate: `${stickerAngles[index]}deg` }] }]}>
        <Image source={chalkCatAssets.paperStickers[index % chalkCatAssets.paperStickers.length]} resizeMode="stretch" tintColor="#000000" style={[styles.lessonPaperShadow, { left: (cardWidth - paperWidth) / 2 - 3, top: (cardHeight - paperHeight) / 2 + 4, width: paperWidth, height: paperHeight }]} />
        <Image source={chalkCatAssets.paperStickers[index % chalkCatAssets.paperStickers.length]} resizeMode="stretch" style={[styles.lessonPaperBackground, { left: (cardWidth - paperWidth) / 2, top: (cardHeight - paperHeight) / 2, width: paperWidth, height: paperHeight }]} />
        <Image source={source} resizeMode="contain" style={{ position: 'absolute', top: paperTop + paperHeight * 0.23, left: '50%', width: lessonImageSize, height: lessonImageSize, transform: [{ translateX: -lessonImageSize / 2 }] }} />
        <PaperText numberOfLines={2} style={[styles.lessonStickerTitle, { left: (cardWidth - titleWidth) / 2, right: (cardWidth - titleWidth) / 2, bottom: paperTop + paperHeight * 0.1 }]}>{lesson?.title ?? 'More practice'}</PaperText>
      </Pressable>;
    })}
      <View pointerEvents="none" style={styles.lessonPinsLayer}>{stickers.map((_, index) => {
        const left = index * ((screenWidth - 40 - cardWidth) / (stickers.length - 1)) + (cardWidth - pinSize) / 2;
        const top = stickerTop + paperTop + paperHeight * stickerDrops[index];
        const pin = chalkCatAssets.pins[index % chalkCatAssets.pins.length];
        return <Fragment key={index}>
          <Image source={pin} tintColor="#000000" resizeMode="contain" style={[styles.lessonPin, { left: left + 1, top: top + 2, width: pinSize, height: pinSize, zIndex: 99, opacity: 0.28 }]} />
          <Image source={pin} resizeMode="contain" style={[styles.lessonPin, { left, top, width: pinSize, height: pinSize }]} />
        </Fragment>;
      })}</View>
    </View></View>
    <Pressable onPress={onContinue} style={[styles.continueButton, compact && styles.continueButtonCompact]}><ChalkOutline color={chalk.yellow} radius={48} strokeWidth={3} styleType="chalkSketch" seed="lessons-continue" /><ChalkText style={styles.continueText}>Continue  ›</ChalkText></Pressable>
  </View>;
}

export function SectionDetailsScreen({ state, lessonItems, frequencyChoices, onBack, onLessonMenu, onExerciseMenu }: {
  state: LessonState; lessonItems: Lesson[]; frequencyChoices: Record<string, number>; onBack: () => void; onLessonMenu: (lesson: Lesson) => void; onExerciseMenu: (lesson: Lesson, exerciseTitle: string) => void;
}) {
  const names = { learned: 'Learned', progress: 'In progress', ahead: 'Lessons ahead' };
  const list = lessonItems.filter(lesson => lesson.state === state);
  return <>
    <BackHeading title={names[state]} count={`${list.length} lessons`} onBack={onBack} />
    <PageFrame>
      {list.map((lesson: Lesson) => <View key={lesson.id} style={styles.detailLesson}>
        <Pressable onPress={() => onLessonMenu(lesson)} style={styles.lessonSummary}><ChalkOutline color="#d3d0c6" radius={18} strokeWidth={1.5} />
          <View style={[styles.lessonIconTile, { backgroundColor: lesson.tint }]}><Text style={styles.lessonIconText}>{lesson.icon}</Text></View>
          <View style={styles.lessonSummaryCopy}><ChalkText style={styles.lessonSummaryTitle}>{lesson.title}</ChalkText><ChalkText style={styles.detailMeta}>{lesson.parts.length} parts · {lesson.parts.length * 4} exercises</ChalkText><ChalkText style={styles.detailMeta}>{lesson.percent} / 100 words</ChalkText><ChalkText style={styles.frequencyText}>returns in {frequencyChoices[lesson.id] === 1 ? '1 session' : frequencyChoices[lesson.id] === 3 ? '3 sessions' : lesson.state === 'progress' ? '2 sessions' : 'next session'}⌄</ChalkText></View>
          <Text style={styles.chevron}>⌄</Text>
        </Pressable>
        <ProgressBar value={lesson.percent} color={chalk.blue} />
      {lesson.parts.map((part, partIndex) => <View key={part} style={styles.partNote}><PaperInkProvider>
          <Image source={chalkCatAssets.wordNote} resizeMode="stretch" style={styles.noteHeaderArt} />
          <Image source={chalkCatAssets.magnetPin} style={styles.paperPin} />
           <Pressable onPress={() => onLessonMenu(lesson)}><PaperText style={styles.partTitle}>{part}</PaperText><PaperText font={paperFonts.readable} style={styles.partMeta}>6 exercises · 30 / 200 words</PaperText></Pressable>
           {exercises.slice(partIndex ? 3 : 0, partIndex ? 6 : 3).map((exercise, index) => <Pressable key={exercise.id} onPress={() => onExerciseMenu(lesson, exercise.title)} style={styles.exerciseRow}>
             <PaperText font={paperFonts.readable} style={styles.exerciseIndex}>{partIndex * 3 + index + 1}.</PaperText><PaperText font={paperFonts.readable} style={styles.exerciseTitle}>{exercise.title}</PaperText><PaperText font={paperFonts.readable} style={styles.exerciseDue}>in {index + 1} sessions⌄</PaperText>
          </Pressable>)}
          </PaperInkProvider></View>)}
      </View>)}
    </PageFrame>
  </>;
}

export function LessonMenuScreen({ lesson, frequency, onBack, onMoreOften, onLessOften, onLearned }: {
  lesson: Lesson; frequency: number; onBack: () => void; onMoreOften: () => void; onLessOften: () => void; onLearned: () => void;
}) {
  return <>
    <BackHeading title={lesson.state === 'progress' ? 'In progress' : lesson.title} count="Lesson" onBack={onBack} />
    <PageFrame>
      <View style={styles.lessonMenuCard}><ChalkOutline color="#d3d0c6" radius={18} strokeWidth={2} /><View style={[styles.lessonIconTile, { backgroundColor: lesson.tint }]}><Text style={styles.lessonIconText}>{lesson.icon}</Text></View><ChalkText style={styles.lessonSummaryTitle}>{lesson.title}</ChalkText><ChalkText style={styles.detailMeta}>{lesson.parts.length} parts · {lesson.parts.length * 4} exercises</ChalkText><ChalkText style={styles.frequencyText}>returns {frequency === 1 ? 'next session' : frequency === 3 ? 'in 3 sessions' : 'in 2 sessions'}⌄</ChalkText><ProgressBar value={lesson.percent} /></View>
      <View style={styles.menuActions}>
        <OutlineButton title="Show more often" subtitle="all exercises" color={chalk.blue} onPress={onMoreOften} />
        <OutlineButton title="Show less often" subtitle="all exercises" color={chalk.coral} onPress={onLessOften} />
        <OutlineButton title="✓ I learned this" subtitle="whole lesson" color={chalk.mint} onPress={onLearned} />
      </View>
    </PageFrame>
  </>;
}

export function ExerciseMenuScreen({ lesson, exerciseTitle, frequency, onBack, onStart, onChoose }: {
  lesson: Lesson; exerciseTitle: string; frequency: number; onBack: () => void; onStart: () => void; onChoose: (choice: 'sooner' | 'later' | 'archive') => void;
}) {
  return <>
    <BackHeading title={lesson.title} count="Exercise" onBack={onBack} />
    <PageFrame>
      <View style={styles.exerciseMenuCard}><ChalkOutline color={chalk.yellow} radius={18} strokeWidth={2} /><ChalkText style={styles.exerciseMenuTitle}>{exerciseTitle}</ChalkText><ChalkText style={styles.detailMeta}>returns {frequency === 1 ? 'next session' : frequency === 3 ? 'in 3 sessions' : frequency === 99 ? 'archived' : 'in 2 sessions'}</ChalkText></View>
      <View style={styles.menuActions}>
        <OutlineButton title="Start this exercise" subtitle={lesson.title} onPress={onStart} />
        <OutlineButton title="Make it sooner" subtitle="in 1 session" color={chalk.blue} onPress={() => onChoose('sooner')} />
        <OutlineButton title="Move it later" subtitle="in 3 sessions" color={chalk.coral} onPress={() => onChoose('later')} />
        <OutlineButton title="✓ I know this" subtitle="archive this exercise" color={chalk.mint} onPress={() => onChoose('archive')} />
      </View>
    </PageFrame>
  </>;
}

export function FrequencyScopeScreen({ lesson, mode, onBack, onSave }: {
  lesson: Lesson; mode: 'more' | 'less'; onBack: () => void; onSave: (selected: string[]) => void;
}) {
  const [selected, setSelected] = useState<string[]>(['Everywhere', ...exercises.slice(0, 4).map(item => item.title)]);
  const toggle = (id: string) => setSelected(value => value.includes(id) ? value.filter(item => item !== id) : [...value, id]);
  return <>
    <BackHeading title={mode === 'more' ? 'Show it in more places' : 'Take it out'} onBack={onBack} />
    <PageFrame>
      <View style={styles.wordToken}><PaperText style={styles.wordTokenText}>{lesson.title}</PaperText></View>
      <ChalkText style={styles.scopeDescription}>{mode === 'more' ? 'It will come up more often in the exercises you tick.' : 'Where another lesson can take its place, it will. Where it’s the only lesson, it stays.'}</ChalkText>
      <CheckRow title="Everywhere" subtitle="every exercise below" selected={selected.includes('Everywhere')} onPress={() => toggle('Everywhere')} />
      <ChalkText style={styles.scopeSectionTitle}>In progress</ChalkText>
      {exercises.map((exercise, index) => <CheckRow key={exercise.id} title={exercise.title} subtitle={index % 2 ? 'learning · 1×' : 'learned · 3×'} selected={selected.includes(exercise.title)} onPress={() => toggle(exercise.title)} />)}
      <View style={styles.scopeSave}><OutlineButton title={mode === 'more' ? 'Add more' : 'Take it out'} onPress={() => onSave(selected)} /></View>
    </PageFrame>
  </>;
}

const styles = StyleSheet.create({
    homeScreen: { flex: 1, paddingHorizontal: 20, paddingTop: 2, paddingBottom: 6, justifyContent: 'space-between' }, section: { marginBottom: 7 }, progressSection: { flexGrow: 1, marginTop: 4, justifyContent: 'space-between', zIndex: 10 }, compactSection: { marginBottom: 2 }, sectionHeading: { flexDirection: 'row', alignItems: 'center', marginBottom: 7, gap: 8, position: 'relative', zIndex: 20 }, sectionHeadingCompact: { marginBottom: 4 }, sectionIcon: { fontSize: 24, width: 29, textAlign: 'center', fontWeight: '700' }, sectionTitle: { color: chalk.paper, fontSize: 16, fontWeight: '700', fontStyle: 'italic', flex: 1 }, detailsPill: { borderWidth: 1, borderStyle: 'dashed', borderColor: chalk.line, borderRadius: 18, paddingHorizontal: 9, paddingVertical: 5 }, detailsPillLarge: { paddingHorizontal: 9, paddingVertical: 7 }, shaderOutline: { position: 'relative', borderWidth: 0 }, detailsText: { color: chalk.muted, fontSize: 10, fontStyle: 'italic' }, detailsTextLarge: { color: chalk.muted, fontSize: 12, fontStyle: 'italic' },
   inProgressContent: { flex: 1, justifyContent: 'space-between' },
    lessonShelf: { height: 142 }, lessonShelfCompact: { height: 120 }, lessonCards: { height: '100%', position: 'relative' }, lessonSticker: { position: 'absolute', top: 0, alignItems: 'center', justifyContent: 'center', overflow: 'visible' }, lessonPinsLayer: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 100, overflow: 'visible' }, lessonPin: { position: 'absolute', zIndex: 100 }, lessonPaperBackground: { position: 'absolute' }, lessonPaperShadow: { position: 'absolute', opacity: 0.2 }, lessonStickerTitle: { position: 'absolute', left: 2, right: 2, bottom: 3, color: chalk.ink, fontSize: 10, lineHeight: 11, fontWeight: '800', textAlign: 'center' },
    pocketStickers: { position: 'relative', overflow: 'visible' }, pocketSticker: { position: 'absolute', overflow: 'visible' }, continueButton: { position: 'relative', alignSelf: 'center', borderRadius: 48, minWidth: 230, paddingHorizontal: 26, paddingVertical: 9, alignItems: 'center', marginTop: 6 }, continueButtonCompact: { minHeight: 48, paddingVertical: 5 }, continueText: { color: chalk.paper, fontSize: 23, fontWeight: '800', fontStyle: 'italic' },
   detailLesson: { marginBottom: 19 }, lessonSummary: { position: 'relative', padding: 14, backgroundColor: chalk.panel, borderWidth: 0, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 12 }, lessonIconTile: { width: 56, height: 56, borderRadius: 12, borderWidth: 4, borderColor: chalk.paper, alignItems: 'center', justifyContent: 'center' }, lessonIconText: { color: chalk.ink, fontSize: 26 }, lessonSummaryCopy: { flex: 1 }, lessonSummaryTitle: { color: chalk.paper, fontSize: 20, fontWeight: '800', fontStyle: 'italic' }, detailMeta: { color: chalk.muted, fontSize: 13, marginTop: 3, fontStyle: 'italic' }, frequencyText: { color: chalk.yellow, fontSize: 14, fontWeight: '700', marginTop: 5, fontStyle: 'italic' }, chevron: { color: chalk.muted, fontSize: 24 }, partNote: { minHeight: 138, marginTop: 12, padding: 15, backgroundColor: '#f5e1a1', borderRadius: 5, overflow: 'visible' }, noteHeaderArt: { position: 'absolute', top: 0, left: 0, width: '100%', height: 72 }, paperPin: { position: 'absolute', top: -9, left: '48%', width: 22, height: 22 }, partTitle: { color: chalk.ink, fontSize: 20, fontWeight: '800', fontStyle: 'italic' }, partMeta: { color: '#655b48', fontSize: 13, marginTop: 3 }, exerciseRow: { minHeight: 35, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderStyle: 'dashed', borderColor: '#91815e', gap: 4 }, exerciseIndex: { color: chalk.ink, width: 22, fontWeight: '700' }, exerciseTitle: { color: chalk.ink, flex: 1, fontSize: 14, fontStyle: 'italic', fontWeight: '700' }, exerciseDue: { color: '#655b48', fontSize: 11, fontStyle: 'italic' },
   lessonMenuCard: { position: 'relative', alignItems: 'center', padding: 20, backgroundColor: chalk.panel, borderWidth: 0, borderRadius: 18, marginBottom: 20 }, menuActions: { gap: 12 }, exerciseMenuCard: { position: 'relative', minHeight: 100, padding: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 0, borderRadius: 18, marginBottom: 20 }, exerciseMenuTitle: { color: chalk.paper, fontSize: 25, fontWeight: '800', fontStyle: 'italic' }, wordToken: { alignSelf: 'flex-start', borderRadius: 8, backgroundColor: '#f2df9e', paddingHorizontal: 15, paddingVertical: 12, marginBottom: 14 }, wordTokenText: { color: chalk.ink, fontSize: 20, fontWeight: '800', fontStyle: 'italic' }, scopeDescription: { color: chalk.muted, fontSize: 16, fontStyle: 'italic', marginBottom: 12 }, scopeSectionTitle: { color: chalk.yellow, fontSize: 19, fontWeight: '800', fontStyle: 'italic', marginTop: 20 }, scopeSave: { marginTop: 22, marginBottom: 15 },
  sectionHeadingWide: { marginLeft: -14, gap: 4 },
  sectionIconLarge: { width: 34, alignItems: 'center', justifyContent: 'center' },
  sectionTitleLarge: { fontSize: 19 },
  detailsContent: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
