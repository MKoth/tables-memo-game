import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChalkImage } from '../ui/AssetGate';
import { ChalkOutline } from '../ui/ChalkOutline';
import { ChalkText } from '../ui/ChalkText';
import { OutlineButton } from '../ui/ChalkUI';
import { HandDrawnStroke } from '../ui/strokes/HandDrawnStroke';
import { chalk } from '../ui/theme';
import { lessonStickerGroups } from './LessonsScreen';

export function OfflineScreen({ onBack }: { onBack: () => void }) {
  const [wifiOnly, setWifiOnly] = useState(true);
  const currentStickers = lessonStickerGroups.progress.slice(0, 5);
  const finishedStickers = lessonStickerGroups.learned.slice(0, 3);
  return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.page}>
    <View style={styles.headerRow}>
      <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={onBack} style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
        <ChalkOutline color={chalk.paper} radius={22} strokeWidth={1.5} />
        <Text style={styles.backText}>←</Text>
      </Pressable>
      <View style={styles.headerTitleWrap}>
        <ChalkText style={styles.title}>Offline</ChalkText>
        <HandDrawnStroke color={chalk.yellow} strokeWidth={3} shape="line" styleType="chalkSketch" seed="offline-heading-rule" style={styles.rule} />
      </View>
    </View>
    <View style={styles.deviceRow}>
      <ChalkText style={styles.deviceLabel}>On this device now: </ChalkText>
      <ChalkText style={styles.deviceValue}>84 MB</ChalkText>
    </View>
    <View style={styles.card}>
      <ChalkOutline color={chalk.line} radius={16} strokeWidth={1.5} />
      <View style={styles.cardHead}>
        <ChalkText style={styles.cardTitle}>Download current lessons</ChalkText>
        <View style={styles.stickerRow}>
          {currentStickers.map((source, index) => <ChalkImage key={index} source={source} resizeMode="contain" style={styles.sticker} />)}
        </View>
      </View>
      <View style={styles.statRow}>
        <View style={styles.statBox}><ChalkText style={styles.statValue}>5</ChalkText><ChalkText style={styles.statLabel}>lessons</ChalkText></View>
        <View style={styles.statBox}><ChalkText style={styles.statValue}>640</ChalkText><ChalkText style={styles.statLabel}>words</ChalkText></View>
        <View style={styles.statBox}><ChalkText style={styles.statValue}>118 MB</ChalkText><ChalkText style={styles.statLabel}>to download</ChalkText></View>
      </View>
      <OutlineButton title="Download" color={chalk.mint} onPress={() => {}} />
      <ChalkText style={styles.hint}>New words you add later sync when you’re back online.</ChalkText>
    </View>
    <View style={styles.card}>
      <ChalkOutline color={chalk.line} radius={16} strokeWidth={1.5} />
      <View style={styles.cardHead}>
        <ChalkText style={styles.cardTitle}>Free up finished lessons</ChalkText>
        <View style={styles.stickerRow}>
          {finishedStickers.map((source, index) => <ChalkImage key={index} source={source} resizeMode="contain" style={styles.sticker} />)}
        </View>
      </View>
      <View style={styles.statRow}>
        <View style={styles.statBox}><ChalkText style={styles.statValue}>4</ChalkText><ChalkText style={styles.statLabel}>lessons</ChalkText></View>
        <View style={styles.statBox}><ChalkText style={styles.statValue}>1,240</ChalkText><ChalkText style={styles.statLabel}>words</ChalkText></View>
        <View style={styles.statBox}><ChalkText style={styles.statValue}>96 MB</ChalkText><ChalkText style={styles.statLabel}>can be freed</ChalkText></View>
      </View>
      <OutlineButton title="Free up 96 MB" color={chalk.coral} onPress={() => {}} />
      <ChalkText style={styles.hint}>Your progress stays. You can download them again any time.</ChalkText>
    </View>
    <View style={styles.card}>
      <ChalkOutline color={chalk.line} radius={16} strokeWidth={1.5} />
      <View style={styles.toggleRow}>
        <ChalkText style={styles.toggleLabel}>Download on Wi-Fi only</ChalkText>
        <Pressable accessibilityRole="switch" accessibilityState={{ checked: wifiOnly }} onPress={() => setWifiOnly(value => !value)} style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}>
          <ChalkOutline color={wifiOnly ? chalk.mint : chalk.muted} radius={15} strokeWidth={1.5} />
          <View style={[styles.knob, wifiOnly ? styles.knobOn : styles.knobOff]} />
        </Pressable>
      </View>
    </View>
  </ScrollView>;
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 30 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backButton: { position: 'relative', width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  backText: { color: chalk.paper, fontSize: 25 },
  headerTitleWrap: { flex: 1 },
  title: { color: chalk.yellow, fontSize: 36, fontWeight: '800', fontStyle: 'italic' },
  rule: { width: 122, height: 4, marginTop: 2 },
  deviceRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 8, marginBottom: 12 },
  deviceLabel: { color: chalk.muted, fontSize: 15, fontStyle: 'italic' },
  deviceValue: { color: chalk.paper, fontSize: 17, fontWeight: '800', fontStyle: 'italic' },
  card: { position: 'relative', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, marginBottom: 14, gap: 12 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardTitle: { color: chalk.paper, fontSize: 20, fontWeight: '800', fontStyle: 'italic', flex: 1 },
  stickerRow: { flexDirection: 'row', gap: 2 },
  sticker: { width: 30, height: 30 },
  statRow: { flexDirection: 'row', gap: 8 },
  statBox: { flex: 1, borderWidth: 1.5, borderStyle: 'dashed', borderColor: chalk.line, borderRadius: 12, paddingVertical: 10, alignItems: 'center' },
  statValue: { color: chalk.paper, fontSize: 20, fontWeight: '800', fontStyle: 'italic' },
  statLabel: { color: chalk.muted, fontSize: 12, fontStyle: 'italic', marginTop: 2 },
  hint: { color: chalk.muted, fontSize: 13, fontStyle: 'italic' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  toggleLabel: { color: chalk.paper, fontSize: 18, fontStyle: 'italic', flex: 1 },
  toggle: { position: 'relative', width: 52, height: 30, borderRadius: 15, justifyContent: 'center', paddingHorizontal: 4 },
  knob: { width: 20, height: 20, borderRadius: 10 },
  knobOn: { backgroundColor: chalk.mint, alignSelf: 'flex-end' },
  knobOff: { backgroundColor: '#6b7477', alignSelf: 'flex-start' },
  pressed: { opacity: 0.6 },
});
