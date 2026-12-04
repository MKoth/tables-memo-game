import type { PropsWithChildren } from 'react';
import { Image, ImageSourcePropType, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { chalk } from './theme';

export function PageFrame({ children, scroll = true }: PropsWithChildren<{ scroll?: boolean }>) {
  return scroll ? <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>{children}</ScrollView> : <View style={styles.content}>{children}</View>;
}

export function PageHeading({ title, subtitle, compact = false }: { title: string; subtitle?: string; compact?: boolean }) {
  return <View style={[styles.heading, compact && styles.headingCompact]}><Text style={[styles.title, compact && styles.titleCompact]}>{title}</Text><View style={[styles.rule, compact && styles.ruleCompact]} />{subtitle ? <Text style={[styles.subtitle, compact && styles.subtitleCompact]}>{subtitle}</Text> : null}</View>;
}

export function BackHeading({ title, count, onBack }: { title: string; count?: string; onBack: () => void }) {
  return <View style={styles.backHeading}>
    <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={onBack} style={styles.backButton}><Text style={styles.backText}>←</Text></Pressable>
    <View style={styles.backTitle}><Text style={styles.title}>{title}</Text><View style={styles.rule} /></View>
    {count ? <Text style={styles.subtitle}>{count}</Text> : null}
  </View>;
}

export function PaperNote({ source, children, style }: PropsWithChildren<{ source: ImageSourcePropType; style?: object }>) {
  return <View style={[styles.paperNote, style]}><Image source={source} resizeMode="stretch" style={StyleSheet.absoluteFill} />{children}</View>;
}

export function ProgressBar({ value, color = chalk.yellow }: { value: number; color?: string }) {
  return <View style={styles.progress}><View style={[styles.progressFill, { width: `${Math.min(100, Math.max(0, value))}%`, backgroundColor: color }]} /></View>;
}

export function OutlineButton({ title, onPress, color = chalk.yellow, subtitle }: { title: string; onPress: () => void; color?: string; subtitle?: string }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={[styles.outlineButton, { borderColor: color }]}>
    <Text style={[styles.outlineTitle, { color }]}>{title}</Text>{subtitle ? <Text style={styles.outlineSubtitle}>{subtitle}</Text> : null}
  </Pressable>;
}

export function CheckRow({ title, subtitle, selected, onPress }: { title: string; subtitle?: string; selected: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: selected }} onPress={onPress} style={styles.checkRow}>
    <View style={[styles.checkbox, selected && styles.checkboxSelected]}><Text style={styles.checkmark}>{selected ? '✓' : ''}</Text></View>
    <View style={styles.checkCopy}><Text style={styles.checkTitle}>{title}</Text>{subtitle ? <Text style={styles.checkSubtitle}>{subtitle}</Text> : null}</View>
  </Pressable>;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 34 },
  heading: { marginHorizontal: 4, marginBottom: 25 }, title: { color: chalk.yellow, fontSize: 36, fontWeight: '800', fontStyle: 'italic' },
  headingCompact: { marginBottom: 8 }, titleCompact: { fontSize: 30 }, ruleCompact: { height: 3, width: 104, marginBottom: 5 }, subtitleCompact: { fontSize: 13 },
  rule: { width: 122, height: 4, backgroundColor: chalk.yellow, marginTop: 2, marginBottom: 8 }, subtitle: { color: chalk.muted, fontSize: 15, fontStyle: 'italic' },
  backHeading: { minHeight: 65, paddingHorizontal: 20, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }, backButton: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: chalk.muted, alignItems: 'center', justifyContent: 'center' }, backText: { color: chalk.paper, fontSize: 25 }, backTitle: { flex: 1 },
  paperNote: { overflow: 'visible', minHeight: 140, padding: 18 }, progress: { height: 8, borderRadius: 5, borderColor: '#928970', borderWidth: 1, borderStyle: 'dashed', overflow: 'hidden', marginTop: 8 }, progressFill: { height: '100%', borderRadius: 5 },
  outlineButton: { borderWidth: 2, borderRadius: 20, minHeight: 60, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 9 }, outlineTitle: { fontSize: 18, fontWeight: '800', fontStyle: 'italic', textAlign: 'center' }, outlineSubtitle: { color: chalk.muted, fontSize: 13, marginTop: 4, textAlign: 'center' },
  checkRow: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 14, borderBottomWidth: 1, borderColor: '#50585b' }, checkbox: { width: 30, height: 30, borderWidth: 2, borderColor: chalk.muted, borderRadius: 6, alignItems: 'center', justifyContent: 'center' }, checkboxSelected: { borderColor: chalk.mint }, checkmark: { color: chalk.mint, fontSize: 22, fontWeight: '800' }, checkCopy: { flex: 1 }, checkTitle: { color: chalk.paper, fontSize: 18, fontWeight: '700', fontStyle: 'italic' }, checkSubtitle: { color: chalk.muted, fontSize: 13, marginTop: 2, fontStyle: 'italic' },
});
