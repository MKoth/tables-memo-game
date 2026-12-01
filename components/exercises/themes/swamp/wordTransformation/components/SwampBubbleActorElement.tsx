import React, { memo, useMemo } from 'react';
import { Glyphs, Group, type SkImage } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { BubbleInstance } from '../../roamer/bubbles/BubbleInstance';
import type { BubbleAnimState } from '../../roamer/bubbles/bubbleAnimTypes';
import {
  SWAMP_LABEL_FILL_COLOR,
  SWAMP_LABEL_REF_DIAMETER,
  SWAMP_LABEL_STROKE_COLOR,
  SWAMP_LABEL_STROKE_WIDTH,
  SWAMP_LABEL_WRONG_COLOR,
  swampLabelFontFor,
  swampLabelGlyphsFor,
} from '../swampBubbleLabel';

export type SwampBubbleActorElementProps = {
  slot: number;
  poses: SharedValue<BubbleAnimState[]>;
  label: string;
  image: SkImage;
  clock: SharedValue<number>;
};

export const SwampBubbleActorElement = memo(function SwampBubbleActorElementComponent({
  slot,
  poses,
  label,
  image,
  clock,
}: SwampBubbleActorElementProps) {
  const pose = useDerivedValue(() => poses.value[slot]!, [poses, slot]);

  const font = useMemo(() => swampLabelFontFor(label.length), [label.length]);
  const glyphs = useMemo(() => swampLabelGlyphsFor(label, font), [font, label]);

  const labelTransform = useDerivedValue(() => {
    const { centerX: cx, centerY: cy, diameter: d } = pose.value;
    const scale = d > 0 ? d / SWAMP_LABEL_REF_DIAMETER : 1;
    return [
      { translateX: cx },
      { translateY: cy },
      { scale },
      { translateX: -SWAMP_LABEL_REF_DIAMETER * 0.5 },
      { translateY: -SWAMP_LABEL_REF_DIAMETER * 0.5 },
    ];
  });

  const labelOpacity = useDerivedValue(() => pose.value.labelOpacity);

  const labelColor = useDerivedValue(() => {
    const { tintStrength, tintR } = pose.value;
    return tintStrength > 0.7 && tintR > 0.9 ? SWAMP_LABEL_WRONG_COLOR : SWAMP_LABEL_FILL_COLOR;
  });

  if (label === '') {
    return null;
  }

  return (
    <>
      <BubbleInstance image={image} anim={pose} clock={clock} />
      <Group transform={labelTransform} opacity={labelOpacity}>
        <Group
          style="stroke"
          strokeWidth={SWAMP_LABEL_STROKE_WIDTH}
          strokeJoin="round"
          strokeCap="round"
          color={SWAMP_LABEL_STROKE_COLOR}>
          <Glyphs font={font} glyphs={glyphs} />
        </Group>
        <Glyphs font={font} glyphs={glyphs} color={labelColor} />
      </Group>
    </>
  );
});
