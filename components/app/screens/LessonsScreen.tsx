import { Fragment, memo, useContext, useRef, useState, type PropsWithChildren, type RefObject } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { AssetGate, ChalkImage, ChalkImageBackground } from '../ui/AssetGate';
import { AssetGateVisibilityContext } from '../ui/AssetGateContext';
import { chalkCatAssets } from '../ui/assets';
import { BackHeading, CheckRow, OutlineButton, PageFrame, PageHeading, ProgressBar } from '../ui/ChalkUI';
import { BottomSheet } from '../ui/BottomSheet';
import { ChalkOutline } from '../ui/ChalkOutline';
import { PaperOutline } from '../ui/PaperOutline';
import { ChalkIcon, type ChalkIconName } from '../ui/ChalkIcon';
import { ChalkText } from '../ui/ChalkText';
import { PaperText } from '../ui/PaperText';
import { pickPaperInkColor } from '../ui/paperTheme';
import { chalk } from '../ui/theme';
import { FabricPocket, getFabricPocketBackHeight } from '../ui/pockets/FabricPocket';
import { exercises, Lesson, LessonState } from '../model';
import { useRevealFade } from '../ui/useRevealFade';

type LessonsScreenProps = {
  lessonItems: Lesson[];
  revealKey?: number;
  onSectionDetails: (state: LessonState) => void;
  onLessonMenu: (lesson: Lesson) => void;
  onContinue: () => void;
};

const sections: { state: LessonState; title: string; icon: ChalkIconName }[] = [
  { state: 'learned', title: 'Lessons learned', icon: 'check' },
  { state: 'progress', title: 'Lessons in progress', icon: 'play' },
  { state: 'ahead', title: 'Lessons ahead', icon: 'clock' },
];

export const lessonStickerGroups = {
  learned: chalkCatAssets.lessonStickers.slice(0, 10),
  progress: chalkCatAssets.lessonStickers.slice(10, 18),
  ahead: chalkCatAssets.lessonStickers.slice(18),
};

const lessonChalkColors = [chalk.yellow, chalk.mint, chalk.blue, chalk.coral, '#e8a7c7', '#b6a4e8'];

function washChalkColor(color: string, amount: number) {
  const channels = [1, 3, 5].map(index => Number.parseInt(color.slice(index, index + 2), 16));
  const background = [1, 3, 5].map(index => Number.parseInt(chalk.background.slice(index, index + 2), 16));
  return `#${channels.map((channel, index) => Math.round(channel * (1 - amount) + background[index] * amount).toString(16).padStart(2, '0')).join('')}`;
}

function getPartStickerLayout(lessonId: string, part: string) {
  const hash = [...`${lessonId}-${part}`].reduce((value, character) => (value * 31 + character.charCodeAt(0)) >>> 0, 7);
  const placements = ['flex-start', 'center', 'flex-end'] as const;
  const tilt = ((hash % 13) - 6) * 1.1;
  return { alignSelf: placements[hash % placements.length], transform: [{ rotate: `${tilt}deg` }] } as const;
}

function PartSticker({ source, pinSource, style, children }: PropsWithChildren<{
  source: number;
  pinSource: number;
  style: object;
  index: number;
}>) {
  const [width, setWidth] = useState(0);
  const pinSize = Math.min(21, width * 0.075);
  const pinLeft = (width - pinSize) / 2;

  return <Animated.View
    style={style}
    entering={FadeIn.duration(280)}
    exiting={FadeOut.duration(160)}
    onLayout={event => {
      const nextWidth = event.nativeEvent.layout.width;
      setWidth(current => current === nextWidth ? current : nextWidth);
    }}>
    <ChalkImageBackground source={source} resizeMode="stretch" style={styles.partPaper}>
      {children}
    </ChalkImageBackground>
    {pinSize > 0 ? <Animated.View pointerEvents="none" style={[styles.pinOverlay, { width: pinSize, height: pinSize, left: pinLeft, top: -pinSize * 0.15 }]} entering={FadeIn.duration(200)} exiting={FadeOut.duration(100)}>
      <ChalkImage source={pinSource} resizeMode="contain" tintColor="#000000" style={[styles.partPinShadow, { width: pinSize, height: pinSize }]} />
      <ChalkImage source={pinSource} resizeMode="contain" style={{ width: pinSize, height: pinSize }} />
    </Animated.View> : null}
  </Animated.View>;
}

const ExerciseDuePill = memo(function ExerciseDuePillInner({ label, seed }: { label: string; seed: string }) {
  const [inkColor] = useState(pickPaperInkColor);

  return <View style={styles.exerciseDuePill}>
    <PaperOutline color={inkColor} radius={14} strokeWidth={1.5} opacity={0.9} seed={seed} />
    <PaperText numberOfLines={1} inkColor={inkColor} style={styles.exerciseDue}>{label}</PaperText>
    <ChalkIcon name="chevronDown" size={13} color={inkColor} material="paperInk" />
  </View>;
});

const ExerciseName = memo(function ExerciseNameInner({ title }: { title: string }) {
  return <PaperText numberOfLines={1} style={styles.exerciseTitle}>{title}</PaperText>;
});

function RevealFadeView({ children, visible, trigger, delay = 0, duration = 220, style, pointerEvents }: PropsWithChildren<{
  visible: boolean;
  trigger: number;
  delay?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
  pointerEvents?: 'auto' | 'none' | 'box-none' | 'box-only';
}>) {
  const animatedStyle = useRevealFade(visible, trigger, delay, duration);
  return <Animated.View pointerEvents={pointerEvents} style={[style, animatedStyle]}>{children}</Animated.View>;
}

function FadingLessonSticker({ source, style }: { source: number; style: StyleProp<ViewStyle> }) {
  const [loaded, setLoaded] = useState(false);
  const animatedStyle = useRevealFade(loaded, 0, 0, 180);
  return <Animated.View style={[style, animatedStyle]}>
    <ChalkImage source={source} resizeMode="contain" style={styles.detailLessonSticker} onLoadEnd={() => setLoaded(true)} />
  </Animated.View>;
}

export function LessonsScreen({ lessonItems, revealKey = 0, onSectionDetails, onLessonMenu, onContinue }: LessonsScreenProps) {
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
    {sections.map((section, sectionIndex) => <View key={section.state} style={[styles.section, section.state === 'progress' && styles.progressSection, compact && styles.compactSection]}>
      <View style={[styles.sectionHeading, styles.sectionHeadingWide, compact && styles.sectionHeadingCompact]}>
        <View style={[styles.sectionIcon, styles.sectionIconLarge]}><ChalkIcon name={section.icon} size={34} color={section.state === 'learned' ? chalk.mint : section.state === 'progress' ? chalk.yellow : chalk.muted} /></View>
        <ChalkText numberOfLines={1} style={[styles.sectionTitle, styles.sectionTitleLarge]}>{section.title} ({lessonStickerGroups[section.state].length})</ChalkText>
        <Pressable onPress={() => onSectionDetails(section.state)} style={({ pressed }) => [styles.detailsPill, styles.detailsPillLarge, styles.shaderOutline, pressed && styles.pressed]}><ChalkOutline color={chalk.line} radius={18} strokeWidth={2} /><View style={styles.detailsContent}><ChalkText style={styles.detailsTextLarge}>More details</ChalkText><ChalkIcon name="info" size={16} color={chalk.muted} /></View></Pressable>
      </View>
      <AssetGate key={`lessons-section-${section.state}-${revealKey}`} cacheKey={`lessons-section-${section.state}-${revealKey}`} fill={section.state === 'progress'} maskContent>
        {section.state === 'progress'
          ? <InProgressShelf revealKey={revealKey} revealDelay={sectionIndex * 80} lessonItems={lessonItems} onLessonMenu={onLessonMenu} onSectionDetails={onSectionDetails} onContinue={onContinue} stickerHeight={stickerHeight} compact={compact} />
          : <PocketSection revealKey={revealKey} revealDelay={sectionIndex * 80} state={section.state} lessonItems={lessonItems} onLessonMenu={onLessonMenu} onSectionDetails={onSectionDetails} tileScale={pocketTileScale} stickerHeight={pocketStickerHeight} />}
      </AssetGate>
    </View>)}
  </View>;
}

function PocketSection({ state, lessonItems, onLessonMenu, onSectionDetails, tileScale, stickerHeight, revealKey, revealDelay }: { state: Exclude<LessonState, 'progress'>; lessonItems: Lesson[]; onLessonMenu: (lesson: Lesson) => void; onSectionDetails: (state: LessonState) => void; tileScale: number; stickerHeight: number; revealKey: number; revealDelay: number }) {
  const assetsVisible = useContext(AssetGateVisibilityContext);
  const { width: screenWidth } = useWindowDimensions();
  const stickers = lessonStickerGroups[state];
  const matchingLessons = lessonItems.filter(lesson => lesson.state === state);
  const pocketWidth = screenWidth - 40;
  const horizontalPadding = pocketWidth * 0.1;
  const usableWidth = pocketWidth - horizontalPadding * 2;
  const stickerSize = Math.min(stickerHeight, usableWidth / (stickers.length * 0.5));
  const stickerAngles = [-9, 7, -4, 11, -7, 5, -12, 8, -3, 10, -6, 4];
  return <RevealFadeView visible={assetsVisible} trigger={revealKey} delay={revealDelay} duration={260}>
    <FabricPocket variation={state === 'learned' ? 'green' : 'yellow'} width={screenWidth - 40} tileScale={tileScale}>
    <View style={[styles.pocketStickers, { width: pocketWidth, height: stickerSize * 1.4 }]}>{stickers.map((source, index) => {
      const lesson = matchingLessons[index];
      const left = horizontalPadding + index * ((usableWidth - stickerSize) / Math.max(stickers.length - 1, 1));
      return <RevealFadeView key={index} visible={assetsVisible} trigger={revealKey} delay={revealDelay + 120} style={[styles.pocketSticker, { left, top: (0.35 + [0, 0.12, 0.04, 0.16][index % 4]) * stickerSize * 1.4, width: stickerSize, height: stickerSize, transform: [{ rotate: `${stickerAngles[index % stickerAngles.length]}deg` }], zIndex: index }]}>
        <Pressable onPress={() => lesson ? onLessonMenu(lesson) : onSectionDetails(state)} style={({ pressed }) => [StyleSheet.absoluteFill, pressed && styles.pressed]}>
          <ChalkImage source={source} resizeMode="contain" style={{ width: stickerSize, height: stickerSize }} />
        </Pressable>
      </RevealFadeView>;
    })}</View>
    </FabricPocket>
  </RevealFadeView>;
}

function InProgressShelf({ lessonItems, onLessonMenu, onSectionDetails, onContinue, stickerHeight, compact, revealKey, revealDelay }: { lessonItems: Lesson[]; onLessonMenu: (lesson: Lesson) => void; onSectionDetails: (state: LessonState) => void; onContinue: () => void; stickerHeight: number; compact: boolean; revealKey: number; revealDelay: number }) {
  const assetsVisible = useContext(AssetGateVisibilityContext);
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
      return <RevealFadeView key={index} visible={assetsVisible} trigger={revealKey} delay={revealDelay} duration={240} style={[styles.lessonSticker, { left, top, width: cardWidth, height: cardHeight, transform: [{ rotate: `${stickerAngles[index]}deg` }] }]}>
        <Pressable onPress={() => lesson ? onLessonMenu(lesson) : onSectionDetails('progress')} style={({ pressed }) => [StyleSheet.absoluteFill, pressed && styles.pressed]}>
        <ChalkImage source={chalkCatAssets.paperStickers[index % chalkCatAssets.paperStickers.length]} resizeMode="stretch" tintColor="#000000" style={[styles.lessonPaperShadow, { left: (cardWidth - paperWidth) / 2 - 3, top: (cardHeight - paperHeight) / 2 + 4, width: paperWidth, height: paperHeight }]} />
        <ChalkImage source={chalkCatAssets.paperStickers[index % chalkCatAssets.paperStickers.length]} resizeMode="stretch" style={[styles.lessonPaperBackground, { left: (cardWidth - paperWidth) / 2, top: (cardHeight - paperHeight) / 2, width: paperWidth, height: paperHeight }]} />
        <RevealFadeView pointerEvents="none" key={`top-${index}`} visible={assetsVisible} trigger={revealKey} delay={revealDelay + 120} style={StyleSheet.absoluteFill}>
          <ChalkImage source={source} resizeMode="contain" style={{ position: 'absolute', top: paperTop + paperHeight * 0.23, left: '50%', width: lessonImageSize, height: lessonImageSize, transform: [{ translateX: -lessonImageSize / 2 }] }} />
          <PaperText numberOfLines={2} style={[styles.lessonStickerTitle, { left: (cardWidth - titleWidth) / 2, right: (cardWidth - titleWidth) / 2, bottom: paperTop + paperHeight * 0.1 }]}>{lesson?.title ?? 'More practice'}</PaperText>
        </RevealFadeView>
        </Pressable>
      </RevealFadeView>;
    })}
      <RevealFadeView key="pins" visible={assetsVisible} trigger={revealKey} delay={revealDelay + 140} duration={180} pointerEvents="none" style={styles.lessonPinsLayer}>{stickers.map((_, index) => {
        const left = index * ((screenWidth - 40 - cardWidth) / (stickers.length - 1)) + (cardWidth - pinSize) / 2;
        const top = stickerTop + paperTop + paperHeight * stickerDrops[index];
        const pin = chalkCatAssets.pins[index % chalkCatAssets.pins.length];
        return <Fragment key={index}>
          <ChalkImage source={pin} tintColor="#000000" resizeMode="contain" style={[styles.lessonPin, { left: left + 1, top: top + 2, width: pinSize, height: pinSize, zIndex: 99, opacity: 0.28 }]} />
          <ChalkImage source={pin} resizeMode="contain" style={[styles.lessonPin, { left, top, width: pinSize, height: pinSize }]} />
        </Fragment>;
      })}</RevealFadeView>
    </View></View>
    <Pressable onPress={onContinue} style={({ pressed }) => [styles.continueButton, compact && styles.continueButtonCompact, pressed && styles.pressed]}><ChalkOutline color={chalk.yellow} radius={48} strokeWidth={3} styleType="chalkSketch" seed="lessons-continue" /><ChalkText style={styles.continueText}>Continue  ›</ChalkText></Pressable>
  </View>;
}

type SheetTarget =
  | { scope: 'exercise'; lesson: Lesson; exerciseTitle: string; exerciseId: string }
  | { scope: 'lesson'; lesson: Lesson };

export function SectionDetailsScreen({ state, lessonItems, frequencyChoices, onBack, onLessonMenu, onExerciseFrequencyChoice, onLessonBulkChoice }: {
  state: LessonState; lessonItems: Lesson[]; frequencyChoices: Record<string, number>; onBack: () => void; onLessonMenu: (lesson: Lesson) => void;
  onExerciseFrequencyChoice?: (lesson: Lesson, exerciseTitle: string, value: number) => void;
  onLessonBulkChoice?: (updates: Record<string, number>) => void;
}) {
  const { width: screenWidth } = useWindowDimensions();
  const names = { learned: 'Learned', progress: 'In progress', ahead: 'Lessons ahead' };
  const list = lessonItems.filter(lesson => lesson.state === state);
  const [expandedLessonId, setExpandedLessonId] = useState<string | null>(null);
  const [lessonColorSets] = useState(() => Object.fromEntries(lessonItems.map(lesson => {
    const main = lessonChalkColors[Math.floor(Math.random() * lessonChalkColors.length)];
    const rest = lessonChalkColors.filter(color => color !== main);
    const pill = rest[Math.floor(Math.random() * rest.length)];
    const barPool = rest.filter(color => color !== pill);
    return [lesson.id, { main, pill, bar: barPool[Math.floor(Math.random() * barPool.length)] }];
  })) as Record<string, { main: string; pill: string; bar: string }>);
  const scrollRef = useRef<ScrollView | null>(null);
  const lessonTops = useRef<Record<string, number>>({});
  const pendingScrollRef = useRef<string | null>(null);
  const [sheetTarget, setSheetTarget] = useState<SheetTarget | null>(null);
  const getExerciseFrequencyKey = (lesson: Lesson, exerciseTitle: string) => `${lesson.id}:${exerciseTitle}`;
  const getLessonExerciseTitles = (lesson: Lesson) => {
    const titles: string[] = [];
    lesson.parts.forEach((_, partIndex) => {
      exercises.slice(partIndex ? 3 : 0, partIndex ? 6 : 3).forEach(exercise => {
        if (!titles.includes(exercise.title)) titles.push(exercise.title);
      });
    });
    return titles;
  };
  const getExerciseDefaultSessions = (lesson: Lesson, exerciseTitle: string) => {
    for (let partIndex = 0; partIndex < lesson.parts.length; partIndex += 1) {
      const index = exercises.slice(partIndex ? 3 : 0, partIndex ? 6 : 3).findIndex(exercise => exercise.title === exerciseTitle);
      if (index >= 0) return index + 1;
    }
    return 2;
  };
  const getSheetFrequencyKey = (target: SheetTarget) => target.scope === 'exercise' ? getExerciseFrequencyKey(target.lesson, target.exerciseTitle) : target.lesson.id;
  const getLessonFrequencyLabel = (lesson: Lesson) => {
    const saved = frequencyChoices[lesson.id];
    if (saved === 1) return 'returns in 1 session';
    if (saved === 3) return 'returns in 3 sessions';
    return lesson.state === 'progress' ? 'returns in 2 sessions' : 'returns next session';
  };
  const getExerciseFrequencyLabel = (lesson: Lesson, exerciseTitle: string, fallbackIndex: number) => {
    const saved = frequencyChoices[getExerciseFrequencyKey(lesson, exerciseTitle)];
    if (saved === 1) return 'next session';
    if (saved === 2) return 'in 2 sessions';
    if (saved === 3) return 'in 3 sessions';
    if (saved === 99) return 'archived';
    return `in ${fallbackIndex + 1} sessions`;
  };
  const closeSheet = () => setSheetTarget(null);
  const chooseFrequency = (value: number) => {
    if (!sheetTarget) return;
    if (sheetTarget.scope === 'exercise') {
      if (onExerciseFrequencyChoice) onExerciseFrequencyChoice(sheetTarget.lesson, sheetTarget.exerciseTitle, value);
    } else if (onLessonBulkChoice) {
      const updates: Record<string, number> = {};
      if (value === 99) {
        getLessonExerciseTitles(sheetTarget.lesson).forEach(title => {
          updates[getExerciseFrequencyKey(sheetTarget.lesson, title)] = 99;
        });
      } else {
        const delta = value === 1 ? -1 : 1;
        getLessonExerciseTitles(sheetTarget.lesson).forEach(title => {
          const key = getExerciseFrequencyKey(sheetTarget.lesson, title);
          const current = frequencyChoices[key] ?? getExerciseDefaultSessions(sheetTarget.lesson, title);
          if (current === 99) return;
          updates[key] = Math.min(3, Math.max(1, current + delta));
        });
        const lessonCurrent = frequencyChoices[sheetTarget.lesson.id] ?? (sheetTarget.lesson.state === 'progress' ? 2 : 1);
        updates[sheetTarget.lesson.id] = Math.min(3, Math.max(1, lessonCurrent + delta));
      }
      onLessonBulkChoice(updates);
    }
    closeSheet();
  };
  const sheetFrequency = sheetTarget ? frequencyChoices[getSheetFrequencyKey(sheetTarget)] : undefined;
  return <>
    <BackHeading title={names[state]} count={`${list.length} lessons`} onBack={onBack} />
    <PageFrame scrollRef={scrollRef as RefObject<ScrollView>}>
      {list.map((lesson: Lesson) => {
        const expanded = expandedLessonId === lesson.id;
        const lessonIndex = list.findIndex(item => item.id === lesson.id);
        const lessonSticker = lessonStickerGroups[state][lessonIndex % lessonStickerGroups[state].length];
        const chalkColor = lessonColorSets[lesson.id].main;
        const outlineColor = washChalkColor(chalkColor, 0.4);
        return <Animated.View key={lesson.id} entering={FadeIn.duration(220).delay(Math.min(lessonIndex, 6) * 55)} layout={LinearTransition} style={styles.detailLesson} onLayout={event => {
          const top = event.nativeEvent.layout.y;
          lessonTops.current[lesson.id] = top;
          if (pendingScrollRef.current === lesson.id) {
            pendingScrollRef.current = null;
            scrollRef.current?.scrollTo({ y: Math.max(0, top - 8), animated: true });
          }
        }}>
        <View style={styles.lessonItem}>
        <ChalkOutline color={outlineColor} radius={18} strokeWidth={3} seed={`lesson-item-${lesson.id}`} />
        <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => {
          const next = expandedLessonId === lesson.id ? null : lesson.id;
          if (next) pendingScrollRef.current = next;
          setExpandedLessonId(next);
        }} style={({ pressed }) => [styles.lessonSummary, pressed && styles.pressed]}>
           <FadingLessonSticker source={lessonSticker} style={styles.detailLessonSticker} />
          <View style={styles.lessonSummaryCopy}><ChalkText style={styles.lessonSummaryTitle}>{lesson.title}</ChalkText><ChalkText style={styles.detailMeta}>{lesson.parts.length} parts · {lesson.parts.length * 4} exercises</ChalkText><ChalkText style={styles.detailMeta}>{lesson.percent} / 100 words</ChalkText><Pressable accessibilityRole="button" accessibilityLabel={`Change frequency for ${lesson.title}`} onPress={() => setSheetTarget({ scope: 'lesson', lesson })} style={({ pressed }) => [styles.frequencyPill, pressed && styles.pressed]}>
            <ChalkOutline color={lessonColorSets[lesson.id].pill} radius={14} strokeWidth={2} seed={`lesson-frequency-${lesson.id}`} />
            <ChalkText style={[styles.frequencyText, { color: lessonColorSets[lesson.id].pill }]}>{getLessonFrequencyLabel(lesson)}</ChalkText>
            <ChalkIcon name="chevronDown" size={13} color={lessonColorSets[lesson.id].pill} />
          </Pressable></View>
          <View style={[styles.lessonChevron, expanded && styles.chevronExpanded]}><ChalkIcon name="chevronDown" size={22} color={chalk.muted} /></View>
        </Pressable>
        <ProgressBar value={lesson.percent} color={washChalkColor(lessonColorSets[lesson.id].bar, 0.2)} />
        </View>
      {expanded ? lesson.parts.map((part, partIndex) => {
        const partExercises = exercises.slice(partIndex ? 3 : 0, partIndex ? 6 : 3);
        return <PartSticker key={part} index={partIndex} source={chalkCatAssets.paperStickers[(lessonIndex + partIndex) % chalkCatAssets.paperStickers.length]} pinSource={chalkCatAssets.pins[(lessonIndex + partIndex) % chalkCatAssets.pins.length]} style={[styles.partNote, { maxWidth: screenWidth - 40 }, getPartStickerLayout(lesson.id, part)]}>
          <View style={styles.partContent}>
            <Pressable onPress={() => onLessonMenu(lesson)} style={({ pressed }) => pressed && styles.pressed}>
              <PaperText numberOfLines={2} style={styles.partTitle}>{part}</PaperText>
              <PaperText numberOfLines={1} style={styles.partMeta}>6 exercises · 30 / 200 words</PaperText>
            </Pressable>
            {partExercises.map((exercise, index) => <View key={exercise.id} style={styles.exerciseRow}>
              <View style={styles.exerciseCopy}>
                <PaperText numberOfLines={1} style={styles.exerciseIndex}>{index + 1}.</PaperText>
                <ExerciseName title={exercise.title} />
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={`Change frequency for ${exercise.title}`} onPress={() => setSheetTarget({ scope: 'exercise', lesson, exerciseTitle: exercise.title, exerciseId: exercise.id })} style={({ pressed }) => pressed && styles.pressed}>
                <ExerciseDuePill label={getExerciseFrequencyLabel(lesson, exercise.title, index)} seed={`exercise-due-${exercise.id}`} />
              </Pressable>
            </View>)}
          </View>
        </PartSticker>;
      }) : null}
      </Animated.View>;
      })}
    </PageFrame>
    <BottomSheet visible={sheetTarget != null} onClose={closeSheet}>
      {sheetTarget ? <>
        <ChalkText numberOfLines={1} style={styles.sheetTitle}>{sheetTarget.scope === 'exercise' ? sheetTarget.exerciseTitle : sheetTarget.lesson.title}</ChalkText>
        <ChalkText numberOfLines={1} style={styles.sheetSubtitle}>{sheetTarget.scope === 'exercise' ? sheetTarget.lesson.title : 'Whole lesson'}</ChalkText>
        {[
          { value: 1, title: 'Make it sooner', subtitle: sheetTarget.scope === 'exercise' ? 'next session' : '-1 session to each exercise', color: chalk.blue },
          { value: 3, title: 'Push it to later', subtitle: sheetTarget.scope === 'exercise' ? 'in 3 sessions' : '+1 session for each exercise', color: chalk.coral },
          { value: 99, title: 'I know this', subtitle: sheetTarget.scope === 'exercise' ? 'archive this exercise' : 'archive each exercise', color: chalk.mint },
        ].map(option => {
          const selected = sheetFrequency === option.value;
          return <Pressable key={option.value} accessibilityRole="radio" accessibilityState={{ checked: selected }} onPress={() => chooseFrequency(option.value)} style={({ pressed }) => [styles.sheetOption, pressed && styles.pressed]}>
            <ChalkOutline color={option.color} radius={14} strokeWidth={2} seed={`sheet-option-${option.value}`} />
            <View style={styles.sheetOptionTitleRow}>
              {option.value === 99 ? <ChalkIcon name="check" size={15} color={option.color} /> : null}
              <ChalkText style={[styles.sheetOptionTitle, { color: option.color }]}>{option.title}</ChalkText>
              {selected ? <ChalkIcon name="check" size={15} color={option.color} /> : null}
            </View>
            <ChalkText style={[styles.sheetOptionSubtitle, { color: option.color }]}>{option.subtitle}</ChalkText>
          </Pressable>;
        })}
      </> : null}
    </BottomSheet>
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
        <OutlineButton title="I learned this" subtitle="whole lesson" color={chalk.mint} icon="check" onPress={onLearned} />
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
        <OutlineButton title="I know this" subtitle="archive this exercise" color={chalk.mint} icon="check" onPress={() => onChoose('archive')} />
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
    detailLesson: { marginBottom: 19 }, lessonItem: { position: 'relative', padding: 14, borderRadius: 18 }, lessonSummary: { position: 'relative', flexDirection: 'row', alignItems: 'center', gap: 12 }, detailLessonSticker: { width: 64, height: 64 }, lessonIconTile: { width: 56, height: 56, borderRadius: 12, borderWidth: 4, borderColor: chalk.paper, alignItems: 'center', justifyContent: 'center' }, lessonIconText: { color: chalk.ink, fontSize: 26 }, lessonSummaryCopy: { flex: 1 }, lessonSummaryTitle: { color: chalk.paper, fontSize: 20, fontWeight: '800', fontStyle: 'italic' }, detailMeta: { color: chalk.muted, fontSize: 13, marginTop: 3, fontStyle: 'italic' }, frequencyPill: { position: 'relative', flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 5, alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6 }, frequencyText: { color: chalk.yellow, fontSize: 14, fontWeight: '700', fontStyle: 'italic' }, lessonChevron: { marginRight: 8 }, chevronExpanded: { transform: [{ rotate: '180deg' }] }, partNote: { position: 'relative', overflow: 'visible', alignSelf: 'center', alignItems: 'stretch', marginTop: -5 }, partPaper: { position: 'relative', overflow: 'visible', justifyContent: 'center', paddingVertical: 18, shadowColor: '#000000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 4 }, pinOverlay: { position: 'absolute', zIndex: 2 }, partPinShadow: { position: 'absolute', opacity: 0.35, left: -2, top: 1 }, partContent: { alignSelf: 'stretch', alignItems: 'stretch', minWidth: 0, maxWidth: '100%', paddingHorizontal: 20 }, partTitle: { color: chalk.ink, fontSize: 16, lineHeight: 19, fontWeight: '800', fontStyle: 'italic', textAlign: 'center' }, partMeta: { color: '#655b48', fontSize: 11, marginTop: 2, marginBottom: 6, textAlign: 'center' }, exerciseRow: { minHeight: 38, flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', gap: 8 }, exerciseCopy: { flexGrow: 1, flexShrink: 1, flexBasis: 'auto', minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 3, overflow: 'hidden' }, exerciseIndex: { color: '#655b48', fontSize: 11, fontWeight: '700' }, exerciseTitle: { flexShrink: 1, minWidth: 0, color: chalk.ink, fontSize: 12, fontStyle: 'italic', fontWeight: '700' }, exerciseDuePill: { position: 'relative', flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 0, marginLeft: 'auto', paddingHorizontal: 12, paddingVertical: 7 }, exerciseDue: { color: '#655b48', fontSize: 11, fontStyle: 'italic', textAlign: 'right' },
   lessonMenuCard: { position: 'relative', alignItems: 'center', padding: 20, backgroundColor: chalk.panel, borderWidth: 0, borderRadius: 18, marginBottom: 20 }, menuActions: { gap: 12 }, exerciseMenuCard: { position: 'relative', minHeight: 100, padding: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 0, borderRadius: 18, marginBottom: 20 }, exerciseMenuTitle: { color: chalk.paper, fontSize: 25, fontWeight: '800', fontStyle: 'italic' }, wordToken: { alignSelf: 'flex-start', borderRadius: 8, backgroundColor: '#f2df9e', paddingHorizontal: 15, paddingVertical: 12, marginBottom: 14 }, wordTokenText: { color: chalk.ink, fontSize: 20, fontWeight: '800', fontStyle: 'italic' }, scopeDescription: { color: chalk.muted, fontSize: 16, fontStyle: 'italic', marginBottom: 12 }, scopeSectionTitle: { color: chalk.yellow, fontSize: 19, fontWeight: '800', fontStyle: 'italic', marginTop: 20 }, scopeSave: { marginTop: 22, marginBottom: 15 },
  sectionHeadingWide: { marginLeft: -14, gap: 4 },
  sectionIconLarge: { width: 34, alignItems: 'center', justifyContent: 'center' },
  sectionTitleLarge: { fontSize: 19 },
  detailsContent: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pressed: { opacity: 0.6 },
  sheetTitle: { color: chalk.yellow, fontSize: 22, fontWeight: '800', fontStyle: 'italic', textAlign: 'center' },
  sheetOptionTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  sheetSubtitle: { color: chalk.yellow, fontSize: 13, marginTop: 2, marginBottom: 10, textAlign: 'center' },
  sheetStart: { position: 'relative', borderRadius: 14, alignItems: 'center', paddingVertical: 12, marginBottom: 8 },
  sheetStartText: { color: chalk.yellow, fontSize: 17, fontWeight: '800', fontStyle: 'italic' },
  sheetOption: { position: 'relative', borderRadius: 14, alignItems: 'center', paddingVertical: 10, paddingHorizontal: 12, marginTop: 8 },
  sheetOptionTitle: { fontSize: 16, fontWeight: '800', fontStyle: 'italic', textAlign: 'center' },
  sheetOptionSubtitle: { fontSize: 12, marginTop: 1, textAlign: 'center' },
});
