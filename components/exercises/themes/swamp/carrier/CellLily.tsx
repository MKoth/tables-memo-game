import React from 'react';
import {
  ColorMatrix,
  FilterMode,
  Group,
  Image,
  ImageShader,
  MipmapMode,
  Rect,
  Shader,
  Skia,
  type SkImage,
} from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';
import type { CellRoseBudProps } from '../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/components/CellRoseBud';
import { SWAMP_LILY_SKSL } from '../shaders/swampLily.sksl';
import type { SwampThemeImages } from '../core/assets/swampThemeAssets';

const LILY_HUES = [
  [1, 0.42, 0.66],
  [0.38, 0.62, 1],
  [1, 0.78, 0.2],
  [0.68, 0.4, 0.96],
] as const;

const CLOSED_PETAL_THICKNESS = 0.68;
const OPEN_PETAL_THICKNESS = 1.45;
const CLOSED_FLOWER_SCALE = 0.42;
const OPEN_FLOWER_SCALE = 0.58;
const CLOSED_CENTER_SCALE = 0.5;
const OPEN_CENTER_SCALE = 0.6;
const CENTER_BULGE_MAX = 0.8;
const LEAF_SIZE_SCALE_MIN = 0.88;
const LEAF_SIZE_SCALE_MAX = 1.68;
const LEAF_ZOOM_ROTATION_MIN_DEGREES = 15;
const LEAF_ZOOM_ROTATION_MAX_DEGREES = 75;
const MAX_RING_ROTATION_RATES = [1.5, 1.3, 0.9] as const;
const MAX_CENTER_ROTATION_RATE = 0.28;
const SWAMP_LEAF_TINTS = [
  [0.91, 0.79, 0.32],
  [0.89, 0.78, 0.31],
  [0.93, 0.81, 0.34],
  [0.9, 0.77, 0.3],
  [0.92, 0.8, 0.33],
] as const;

const SPRITE_SAMPLING = {
  filter: FilterMode.Linear,
  mipmap: MipmapMode.Linear,
} as const;

const compiledLilyEffect = Skia.RuntimeEffect.Make(SWAMP_LILY_SKSL);

if (compiledLilyEffect == null) {
  throw new Error('Failed to compile swamp lily shader');
}

const lilyEffect = compiledLilyEffect;

export type CellLilyProps = CellRoseBudProps & {
  lilyImages: SwampThemeImages['lilies'];
  layer?: 'leaf' | 'flower';
};

function hashIndex(index: number, salt: number) {
  return Math.abs(Math.imul(index + salt, 0x45d9f3b));
}

function getStableRandom(index: number, salt: number) {
  return (hashIndex(index, salt) % 10000) / 9999;
}

function getRandomSignedRotation(index: number, salt: number, maxRate: number) {
  const direction = getStableRandom(index, salt) < 0.5 ? -1 : 1;
  const speed = 0.35 + getStableRandom(index, salt + 101) * 0.65;
  return direction * speed * maxRate;
}

function getRandomAngle(index: number, salt: number) {
  return getStableRandom(index, salt) * Math.PI * 2;
}

function getRandomSignedAngle(
  index: number,
  salt: number,
  minDegrees: number,
  maxDegrees: number,
) {
  const direction = getStableRandom(index, salt) < 0.5 ? -1 : 1;
  const fraction = getStableRandom(index, salt + 101);
  const degrees = minDegrees + fraction * (maxDegrees - minDegrees);
  return (direction * degrees * Math.PI) / 180;
}

function getLeafAssignment(index: number, leaves: readonly SkImage[]) {
  const variantIndex = Math.floor(getStableRandom(index, 11) * leaves.length);
  const sizeFraction = getStableRandom(index, 37);
  const tintIndex = Math.floor(
    getStableRandom(index, 53) * SWAMP_LEAF_TINTS.length,
  );
  const tint = SWAMP_LEAF_TINTS[tintIndex]!;
  const brightness = 1.2 + getStableRandom(index, 71) * 0.1;
  return {
    image: leaves[variantIndex] ?? leaves[0]!,
    colorMatrix: [
      tint[0] * brightness, 0, 0, 0, 0,
      0, tint[1] * brightness, 0, 0, 0,
      0, 0, tint[2] * brightness, 0, 0,
      0, 0, 0, 1, 0,
    ],
    sizeScale:
      LEAF_SIZE_SCALE_MIN +
      sizeFraction * (LEAF_SIZE_SCALE_MAX - LEAF_SIZE_SCALE_MIN),
  };
}

export function CellLily({
  config,
  highlightTint,
  layoutX,
  layoutY,
  layoutScale,
  layoutScaleMin,
  layoutScaleMax,
  lilyImages,
  layer = 'flower',
}: CellLilyProps) {
  const index = config.index;
  const leaves = [
    lilyImages.leaf1,
    lilyImages.leaf2,
    lilyImages.leaf3,
    lilyImages.leaf4,
    lilyImages.leaf5,
  ];
  const leaf = getLeafAssignment(index, leaves);
  const leafSize = config.bellSize * leaf.sizeScale;
  const leafBaseRotation = getRandomAngle(index, 1031);
  const leafZoomRotation = getRandomSignedAngle(
    index,
    1237,
    LEAF_ZOOM_ROTATION_MIN_DEGREES,
    LEAF_ZOOM_ROTATION_MAX_DEGREES,
  );
  const ringRotationRates = [
    getRandomSignedRotation(index, 211, MAX_RING_ROTATION_RATES[0]),
    getRandomSignedRotation(index, 433, MAX_RING_ROTATION_RATES[1]),
    getRandomSignedRotation(index, 677, MAX_RING_ROTATION_RATES[2]),
  ] as const;
  const centerRotationRate = getRandomSignedRotation(
    index,
    887,
    MAX_CENTER_ROTATION_RATE,
  );
  const hue =
    highlightTint ?? LILY_HUES[Math.abs(index * 17 + 3) % LILY_HUES.length]!;

  const uniforms = useDerivedValue(() => {
    const scale = layoutScale.value[index] ?? 1;
    const centerX = layoutX.value[index] ?? 0;
    const centerY = layoutY.value[index] ?? 0;
    const size = config.bellSize * scale;
    const min = layoutScaleMin.value[index] ?? 0;
    const max = layoutScaleMax.value[index] ?? min;
    const range = max - min;
    const openness =
      range > 1e-6 ? Math.max(0, Math.min(1, (scale - min) / range)) : 0;

    return {
      x: centerX - size / 2,
      y: centerY - size / 2,
      size,
      flowerScale:
        CLOSED_FLOWER_SCALE +
        openness * (OPEN_FLOWER_SCALE - CLOSED_FLOWER_SCALE),
      petalThickness:
        CLOSED_PETAL_THICKNESS +
        openness * (OPEN_PETAL_THICKNESS - CLOSED_PETAL_THICKNESS),
      ringRotation1: openness * ringRotationRates[0],
      ringRotation2: openness * ringRotationRates[1],
      ringRotation3: openness * ringRotationRates[2],
      centerScale:
        CLOSED_CENTER_SCALE +
        openness * (OPEN_CENTER_SCALE - CLOSED_CENTER_SCALE),
      centerBulge: (1 - openness) * CENTER_BULGE_MAX,
      centerRotation: openness * centerRotationRate,
      flowerTint: hue,
    };
  });

  const x = useDerivedValue(() => uniforms.value.x);
  const y = useDerivedValue(() => uniforms.value.y);
  const size = useDerivedValue(() => uniforms.value.size);
  const leafTransform = useDerivedValue(() => {
    const scale = layoutScale.value[index] ?? 1;
    const min = layoutScaleMin.value[index] ?? 0;
    const max = layoutScaleMax.value[index] ?? min;
    const range = max - min;
    const openness =
      range > 1e-6 ? Math.max(0, Math.min(1, (scale - min) / range)) : 0;
    return [
      { translateX: layoutX.value[index] ?? 0 },
      { translateY: layoutY.value[index] ?? 0 },
      { rotate: leafBaseRotation + openness * leafZoomRotation },
    ];
  });

  if (layer === 'leaf') {
    return (
      <Group transform={leafTransform}>
        <Image
          image={leaf.image}
          x={-leafSize / 2}
          y={-leafSize / 2}
          width={leafSize}
          height={leafSize}
          fit="contain"
        >
          <ColorMatrix matrix={leaf.colorMatrix} />
        </Image>
      </Group>
    );
  }

  return (
    <Rect x={x} y={y} width={size} height={size}>
      <Shader source={lilyEffect} uniforms={uniforms}>
        <ImageShader
          image={lilyImages.ring1}
          x={x}
          y={y}
          width={size}
          height={size}
          fit="fill"
          tx="clamp"
          ty="clamp"
          sampling={SPRITE_SAMPLING}
        />
        <ImageShader
          image={lilyImages.ring2}
          x={x}
          y={y}
          width={size}
          height={size}
          fit="fill"
          tx="clamp"
          ty="clamp"
          sampling={SPRITE_SAMPLING}
        />
        <ImageShader
          image={lilyImages.ring3}
          x={x}
          y={y}
          width={size}
          height={size}
          fit="fill"
          tx="clamp"
          ty="clamp"
          sampling={SPRITE_SAMPLING}
        />
        <ImageShader
          image={lilyImages.center}
          x={x}
          y={y}
          width={size}
          height={size}
          fit="fill"
          tx="clamp"
          ty="clamp"
          sampling={SPRITE_SAMPLING}
        />
      </Shader>
    </Rect>
  );
}
