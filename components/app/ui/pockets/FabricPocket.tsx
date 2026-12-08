import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { ChalkImage } from '../AssetGate';
import { chalkCatAssets } from '../assets';

type Slice = { x: number; width: number };
type PanelConfiguration = {
  source: number;
  sourceWidth: number;
  sourceHeight: number;
  left: Slice;
  center: Slice;
  right: Slice;
};
type FrontConfiguration = Pick<PanelConfiguration, 'source' | 'sourceWidth' | 'sourceHeight'>;
type PocketVariation = 'green' | 'yellow';

const POCKET_CONFIG: Record<PocketVariation, { back: PanelConfiguration; front: FrontConfiguration }> = {
  green: {
    back: {
      source: chalkCatAssets.greenPocketBack,
      sourceWidth: 650,
      sourceHeight: 345,
      left: { x: 0, width: 90 },
      center: { x: 90, width: 470 },
      right: { x: 560, width: 90 },
    },
    front: {
      source: chalkCatAssets.greenPocketFront,
      sourceWidth: 631,
      sourceHeight: 302,
    },
  },
  yellow: {
    back: {
      source: chalkCatAssets.yellowPocketBack,
      sourceWidth: 655,
      sourceHeight: 352,
      left: { x: 0, width: 95 },
      center: { x: 95, width: 465 },
      right: { x: 560, width: 95 },
    },
    front: {
      source: chalkCatAssets.yellowPocketFront,
      sourceWidth: 630,
      sourceHeight: 306,
    },
  },
};

const BASE_RENDER_SCALE = 0.32;
const BACK_FRONT_OVERLAP = 0.58;

export function FabricPocket({ variation, width, centerRepetitions, tileScale = BASE_RENDER_SCALE, children }: PropsWithChildren<{
  variation: PocketVariation;
  width: number;
  centerRepetitions?: { back?: number };
  tileScale?: number;
}>) {
  const config = POCKET_CONFIG[variation];
  const backRepetitions = centerRepetitions?.back ?? getCenterRepetitions(config.back, width, tileScale);
  const backScale = width / getSourceWidth(config.back, backRepetitions);
  const backHeight = config.back.sourceHeight * backScale;
  const frontHeight = config.front.sourceHeight * backScale;
  const frontTop = backHeight * BACK_FRONT_OVERLAP;
  const totalHeight = Math.max(backHeight, frontTop + frontHeight);

  return <View style={{ width, height: totalHeight }}>
    <Panel config={config.back} repetitions={backRepetitions} scale={backScale} shadow style={{ top: 4, left: -3, zIndex: 0 }} />
    <Panel config={config.back} repetitions={backRepetitions} scale={backScale} style={{ top: 0, zIndex: 1 }} />
    <View style={[styles.contentLayer, { top: backHeight * 0.16, height: frontTop, zIndex: 2 }]}>{children}</View>
    <ChalkImage source={config.front.source} resizeMode="stretch" style={{ position: 'absolute', top: frontTop, left: 0, width, height: frontHeight, zIndex: 3 }} />
  </View>;
}

export function getFabricPocketBackHeight(variation: PocketVariation, width: number, tileScale = BASE_RENDER_SCALE) {
  const config = POCKET_CONFIG[variation].back;
  const repetitions = getCenterRepetitions(config, width, tileScale);
  return config.sourceHeight * (width / getSourceWidth(config, repetitions));
}

function Panel({ config, repetitions, scale, style, shadow = false }: {
  config: PanelConfiguration;
  repetitions: number;
  scale: number;
  style: object;
  shadow?: boolean;
}) {
  const renderedWidth = getSourceWidth(config, repetitions) * scale;
  const renderedHeight = config.sourceHeight * scale;
  const slices = [
    { key: 'left', crop: config.left, x: 0 },
    ...Array.from({ length: repetitions }, (_, index) => ({
      key: `center-${index}`,
      crop: config.center,
      x: config.left.width + config.center.width * index,
    })),
    { key: 'right', crop: config.right, x: config.left.width + config.center.width * repetitions },
  ];

  return <View pointerEvents="none" style={[styles.panel, style, { width: renderedWidth, height: renderedHeight }]}>
    {slices.map(({ key, crop, x }) => <View key={key} style={{ position: 'absolute', left: x * scale, top: 0, width: crop.width * scale, height: renderedHeight, overflow: 'hidden' }}>
      <ChalkImage source={config.source} resizeMode="stretch" style={[styles.panelImage, { left: -crop.x * scale, width: config.sourceWidth * scale, height: renderedHeight }, shadow && styles.backShadowImage]} />
    </View>)}
  </View>;
}

function getSourceWidth(config: PanelConfiguration, repetitions: number) {
  return config.left.width + config.center.width * repetitions + config.right.width;
}

function getCenterRepetitions(config: PanelConfiguration, width: number, scale = BASE_RENDER_SCALE) {
  const targetAtScale = width / scale;
  return Math.max(1, Math.round((targetAtScale - config.left.width - config.right.width) / config.center.width));
}

const styles = StyleSheet.create({
  panel: { position: 'absolute', left: 0 },
  panelImage: { position: 'absolute', top: 0 },
  backShadowImage: { tintColor: '#000000', opacity: 0.22 },
  contentLayer: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
});
