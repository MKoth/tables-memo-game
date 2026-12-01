import React, { useMemo } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Canvas, matchFont } from '@shopify/react-native-skia';
import { useExerciseClockQuantized } from '../../../../core';
import { useExerciseLayout } from '../../../../core';
import { SwampLetterBubble, type SwampLetterBubbleStatus } from './SwampLetterBubble';
import { useSwampThemeAssetsContext } from '../../core/providers/SwampThemeAssetsProvider';
import {
  computeLetterLayout,
  TRANSFORMATION_VARIANT_ROW_Y_RATIO,
} from '../../../../core/layout/exerciseLayout';
import { BUBBLE_IDLE_CLOCK_FPS } from '../../roamer/bubbles/bubbleAnimPresets';
import type { VariantPickerItem } from '../../../../wordTransformation/domain/coreTypes';

export type { VariantPickerItem } from '../../../../wordTransformation/domain/coreTypes';

function statusFor(
  item: VariantPickerItem,
  wrongItemId: string | null,
  poppedItemIds: ReadonlySet<string> | undefined,
): SwampLetterBubbleStatus {
  if (item.popping || poppedItemIds?.has(item.id)) {
    return 'popped';
  }
  if (wrongItemId === item.id) {
    return 'wrong';
  }
  return 'idle';
}

export type SwampTransformationVariantPickerSourceLayout = {
  centerX: number;
  centerY: number;
  diameter: number;
};

export type SwampTransformationVariantPickerProps = {
  items: VariantPickerItem[];
  wrongItemId?: string | null;
  hiddenItemIds?: ReadonlySet<string>;
  poppedItemIds?: ReadonlySet<string>;
  interactive?: boolean;
  onSelect: (item: VariantPickerItem, source: SwampTransformationVariantPickerSourceLayout) => void;
  playPop?: () => void;
};

export function SwampTransformationVariantPicker({
  items,
  wrongItemId = null,
  hiddenItemIds,
  poppedItemIds,
  interactive = true,
  onSelect,
  playPop,
}: SwampTransformationVariantPickerProps) {
  const { roamerRect } = useExerciseLayout();
  const { images } = useSwampThemeAssetsContext();
  const bubbleImages = useMemo(() => Object.values(images.bubbles), [images.bubbles]);
  const clock = useExerciseClockQuantized(BUBBLE_IDLE_CLOCK_FPS);

  const layout = useMemo(
    () => computeLetterLayout(roamerRect, items.length, TRANSFORMATION_VARIANT_ROW_Y_RATIO),
    [items.length, roamerRect],
  );

  const fontFamily = Platform.select({ ios: 'Helvetica', default: 'sans-serif' });
  const maxLabelLength = useMemo(
    () => items.reduce((max, item) => Math.max(max, item.label.length), 1),
    [items],
  );
  const font = useMemo(
    () =>
      matchFont({
        fontFamily,
        fontSize: Math.max(
          14,
          (layout.diameter * 0.5) / Math.max(1, maxLabelLength * 0.52),
        ),
        fontWeight: '700',
      }),
    [fontFamily, layout.diameter, maxLabelLength],
  );

  if (items.length === 0) {
    return null;
  }

  return (
    <>
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        {items.map((item, i) => {
          if (hiddenItemIds?.has(item.id)) {
            return null;
          }
          return (
            <SwampLetterBubble
              key={item.id}
              char={item.label}
              centerX={layout.centers[i] ?? 0}
              centerY={layout.rowY}
              diameter={layout.diameter}
              status={statusFor(item, wrongItemId ?? null, poppedItemIds)}
              popDelayMs={item.popDelayMs}
              onPopSound={item.popDelayMs != null ? playPop : undefined}
              image={bubbleImages[i % bubbleImages.length]!}
              font={font}
              clock={clock}
            />
          );
        })}
      </Canvas>
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        {items.map((item, i) => {
          if (hiddenItemIds?.has(item.id) || item.popping || poppedItemIds?.has(item.id)) {
            return null;
          }
          const cx = layout.centers[i] ?? 0;
          return (
            <Pressable
              key={item.id}
              disabled={!interactive}
              onPress={() =>
                onSelect(item, {
                  centerX: cx,
                  centerY: layout.rowY,
                  diameter: layout.diameter,
                })
              }
              accessibilityRole="button"
              accessibilityLabel={`Insert ${item.label}`}
              style={[
                styles.hit,
                {
                  left: cx - layout.diameter * 0.5,
                  top: layout.rowY - layout.diameter * 0.5,
                  width: layout.diameter,
                  height: layout.diameter,
                },
              ]}
            />
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  hit: {
    position: 'absolute',
    borderRadius: 999,
  },
});
