import { type PropsWithChildren, type RefObject } from 'react';
import { ImageSourcePropType, Pressable, ScrollView, StyleSheet, type StyleProp, Text, View, type ViewStyle } from 'react-native';
import { ChalkImage } from './AssetGate';
import { ChalkOutline } from './ChalkOutline';
import { ChalkFill } from './ChalkFill';
import { ChalkText } from './ChalkText';
import { ChalkIcon, type ChalkIconName } from './ChalkIcon';
import { HandDrawnStroke } from './strokes/HandDrawnStroke';
import { chalk } from './theme';

export function PageFrame({ children, scroll = true, scrollRef }: PropsWithChildren<{ scroll?: boolean; scrollRef?: RefObject<ScrollView | null> }>) {
  return scroll ? <ScrollView ref={scrollRef} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>{children}</ScrollView> : <View style={styles.content}>{children}</View>;
}

export function PageHeading({ title, subtitle, compact = false }: { title: string; subtitle?: string; compact?: boolean }) {
  return <View style={[styles.heading, compact && styles.headingCompact]}><ChalkText style={[styles.title, compact && styles.titleCompact]}>{title}</ChalkText><HandDrawnStroke color={chalk.yellow} strokeWidth={3} shape="line" styleType="chalkSketch" style={[styles.rule, compact && styles.ruleCompact]} seed="page-heading-rule" />{subtitle ? <ChalkText style={[styles.subtitle, compact && styles.subtitleCompact]}>{subtitle}</ChalkText> : null}</View>;
}

export function BackHeading({ title, count, onBack }: { title: string; count?: string; onBack: () => void }) {
  return <View style={styles.backHeading}>
    <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={onBack} style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}><ChalkOutline color={chalk.muted} radius={22} strokeWidth={2} /><Text style={styles.backText}>←</Text></Pressable>
    <View style={styles.backTitle}><ChalkText style={styles.title}>{title}</ChalkText><HandDrawnStroke color={chalk.yellow} strokeWidth={3} shape="line" styleType="chalkClean" style={styles.rule} seed="back-heading-rule" /></View>
    {count ? <ChalkText style={styles.subtitle}>{count}</ChalkText> : null}
  </View>;
}

export function PaperNote({ source, children, style }: PropsWithChildren<{ source: ImageSourcePropType; style?: object }>) {
  return <View style={[styles.paperNote, style]}><ChalkImage source={source} resizeMode="stretch" style={StyleSheet.absoluteFill} />{children}</View>;
}

export function ProgressBar({ value, color = chalk.yellow, opacity = 1 }: { value: number; color?: string; opacity?: number }) {
  return <View style={styles.progress}><ChalkOutline color="#928970" radius={5} strokeWidth={1} /><ChalkFill color={color} opacity={opacity} style={[styles.progressFill, { width: `${Math.min(100, Math.max(0, value))}%` }]} /></View>;
}

export function OutlineButton({ title, onPress, color = chalk.yellow, subtitle, icon, style }: { title: string; onPress: () => void; color?: string; subtitle?: string; icon?: ChalkIconName; style?: StyleProp<ViewStyle> }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.outlineButton, style, pressed && styles.pressed]}>
    <ChalkOutline color={color} radius={20} strokeWidth={2} />
    {icon ? <View style={styles.outlineTitleRow}><ChalkIcon name={icon} size={22} strokeWidth={2.6} color={color} /><ChalkText style={[styles.outlineTitle, { color }]}>{title}</ChalkText></View> : <ChalkText style={[styles.outlineTitle, { color }]}>{title}</ChalkText>}{subtitle ? <ChalkText style={styles.outlineSubtitle}>{subtitle}</ChalkText> : null}
  </Pressable>;
}

export function CheckRow({ title, subtitle, selected, onPress }: { title: string; subtitle?: string; selected: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: selected }} onPress={onPress} style={({ pressed }) => [styles.checkRow, pressed && styles.pressed]}>
    <View style={[styles.checkbox, selected && styles.checkboxSelected]}><ChalkOutline color={selected ? chalk.mint : chalk.muted} radius={6} strokeWidth={2} /><Text style={styles.checkmark}>{selected ? '✓' : ''}</Text></View>
    <View style={styles.checkCopy}><ChalkText style={styles.checkTitle}>{title}</ChalkText>{subtitle ? <ChalkText style={styles.checkSubtitle}>{subtitle}</ChalkText> : null}</View>
    <ChalkFill color="#50585b" style={styles.checkRule} />
  </Pressable>;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 34 }, pressed: { opacity: 0.6 },
  heading: { marginHorizontal: 4, marginBottom: 25 }, title: { color: chalk.yellow, fontSize: 36, fontWeight: '800', fontStyle: 'italic' },
  headingCompact: { marginBottom: 8 }, titleCompact: { fontSize: 30 }, ruleCompact: { height: 3, width: 104, marginBottom: 5 }, subtitleCompact: { fontSize: 13 },
  rule: { width: 122, height: 4, backgroundColor: chalk.yellow, marginTop: 2, marginBottom: 8 }, subtitle: { color: chalk.muted, fontSize: 15, fontStyle: 'italic' },
  backHeading: { minHeight: 65, paddingHorizontal: 20, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }, backButton: { position: 'relative', width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }, backText: { color: chalk.paper, fontSize: 25 }, backTitle: { flex: 1 },
  paperNote: { overflow: 'visible', minHeight: 140, padding: 18 }, progress: { position: 'relative', height: 8, borderRadius: 5, overflow: 'hidden', marginTop: 8 }, progressFill: { height: '100%', borderRadius: 5 },
  outlineButton: { position: 'relative', borderRadius: 20, minHeight: 60, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 9 }, outlineTitle: { fontSize: 18, fontWeight: '800', fontStyle: 'italic', textAlign: 'center', flexShrink: 1 }, outlineTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, flexShrink: 1, maxWidth: '100%' }, outlineSubtitle: { color: chalk.muted, fontSize: 13, marginTop: 4, textAlign: 'center' },
  checkRow: { position: 'relative', minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 14 }, checkRule: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 1 }, checkbox: { position: 'relative', width: 30, height: 30, borderRadius: 6, alignItems: 'center', justifyContent: 'center' }, checkboxSelected: {}, checkmark: { color: chalk.mint, fontSize: 22, fontWeight: '800' }, checkCopy: { flex: 1 }, checkTitle: { color: chalk.paper, fontSize: 18, fontWeight: '700', fontStyle: 'italic' }, checkSubtitle: { color: chalk.muted, fontSize: 13, marginTop: 2, fontStyle: 'italic' },
});
