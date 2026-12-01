import React from 'react';
import {
  Atlas,
  Circle,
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
import { TINT_FLASH_MS } from '../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/config/flowerTableLayerConfig';
import {
  computeRoseFlashUniforms,
  ROSE_FLASH_CREST_BOOST,
  ROSE_FLASH_PRESETS,
} from '../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/presets/roseFlashPresets';
import { SWAMP_LILY_SKSL } from '../shaders/swampLily.sksl';
import type { SwampThemeImages } from '../core/assets/swampThemeAssets';
import type { SwampDropParticles } from '../scenery/useDropParticles';
import {
  computeLilyOscillation,
  computeLilyTapWobble,
} from './lilyOscillation';
const LILY_HUES = [
  [1, 0.42, 0.66],
  [0.38, 0.62, 1],
  [1, 0.78, 0.2],
  [0.68, 0.4, 0.96],
] as const;

const CLOSED_PETAL_THICKNESS = 0.68;
const OPEN_PETAL_THICKNESS = 1.45;
const CLOSED_FLOWER_SCALE = 0.6;
const OPEN_FLOWER_SCALE = 0.58;
const CLOSED_CENTER_SCALE = 0.5;
const OPEN_CENTER_SCALE = 0.6;
const CENTER_BULGE_MAX = 0.8;
const LEAF_SIZE_SCALE_MIN = 0.88;
const LEAF_SIZE_SCALE_MAX = 1.68;
const LEAF_SWAY_AMPLITUDE_SCALE = 0.5;
const OUTER_RING_SHADOW_OFFSET_X = 3;
const OUTER_RING_SHADOW_OFFSET_Y = -6;
const OUTER_RING_SHADOW_OPACITY = 0.24;
const LEAF_SHADOW_OFFSET_X = 1;
const LEAF_SHADOW_OFFSET_Y_SCALE = 0.3;
const LEAF_SHADOW_RADIUS_SCALE = 0.6;
const LEAF_SHADOW_COLOR = 'rgba(0, 0, 0, 0.18)';
const LEAF_DROP_COUNT_MIN = 4;
const LEAF_DROP_COUNT_MAX = 5;
const LEAF_DROP_OPACITY_MIN = 0.38;
const LEAF_DROP_OPACITY_MAX = 0.54;
const LEAF_DROP_SIZE_MIN_SCALE = 0.035;
const LEAF_DROP_SIZE_MAX_SCALE = 0.16;
const FLOWER_DROP_COUNT_MIN = 0;
const FLOWER_DROP_COUNT_MAX = 2;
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

/** Bright rosy click-flash shade (replaces the garden's blue primary flash). */
const LILY_FLASH_ROSY = [1.5, 0.5, 0.95] as const;
const LILY_FLASH_ROSY_CREST = [
  Math.min(1.6, LILY_FLASH_ROSY[0] * ROSE_FLASH_CREST_BOOST),
  Math.min(1.6, LILY_FLASH_ROSY[1] * ROSE_FLASH_CREST_BOOST),
  Math.min(1.6, LILY_FLASH_ROSY[2] * ROSE_FLASH_CREST_BOOST),
] as const;

const SPRITE_SAMPLING = {
  filter: FilterMode.Linear,
  mipmap: MipmapMode.Linear,
} as const;

const OUTER_RING_SHADOW_COLOR_MATRIX = [
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0,
];

type LilyDrop = {
  variantIndex: number;
  x: number;
  y: number;
  size: number;
  rotation: number;
  opacity: number;
};

const compiledLilyEffect = Skia.RuntimeEffect.Make(SWAMP_LILY_SKSL);

if (compiledLilyEffect == null) {
  throw new Error('Failed to compile swamp lily shader');
}

const lilyEffect = compiledLilyEffect;

export type CellLilyProps = CellRoseBudProps & {
  lilyImages: SwampThemeImages['lilies'];
  dropImages: SwampThemeImages['drops'];
  dropParticles: SwampDropParticles;
  layer?: 'leaf' | 'flower';
  spin?: import('react-native-reanimated').SharedValue<number[]>;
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
      tint[0] * brightness,
      0,
      0,
      0,
      0,
      0,
      tint[1] * brightness,
      0,
      0,
      0,
      0,
      0,
      tint[2] * brightness,
      0,
      0,
      0,
      0,
      0,
      1,
      0,
    ],
    sizeScale:
      LEAF_SIZE_SCALE_MIN +
      sizeFraction * (LEAF_SIZE_SCALE_MAX - LEAF_SIZE_SCALE_MIN),
  };
}

function getLeafDrops(
  index: number,
  leafSize: number,
  dropImages: readonly SkImage[],
) {
  const count =
    LEAF_DROP_COUNT_MIN +
    Math.floor(
      getStableRandom(index, 151) *
        (LEAF_DROP_COUNT_MAX - LEAF_DROP_COUNT_MIN + 1),
    );
  const phase = getStableRandom(index, 149) * Math.PI * 2;
  return Array.from({ length: count }, (_, dropIndex) => {
    const salt = 200 + dropIndex * 13;
    const angle = phase + dropIndex * 2.39996;
    const radius = 0.22 + Math.sqrt((dropIndex + 0.5) / count) * 0.2;
    const sizeScale =
      LEAF_DROP_SIZE_MIN_SCALE +
      getStableRandom(index, salt + 2) *
        (LEAF_DROP_SIZE_MAX_SCALE - LEAF_DROP_SIZE_MIN_SCALE);
    const size = leafSize * sizeScale;
    const imageIndex = Math.floor(
      getStableRandom(index, salt + 3) * dropImages.length,
    );

    return {
      x: Math.cos(angle) * radius * leafSize,
      y: Math.sin(angle) * radius * leafSize,
      size,
      rotation: getRandomAngle(index, salt + 4),
      variantIndex: imageIndex,
      opacity:
        LEAF_DROP_OPACITY_MIN +
        getStableRandom(index, salt + 5) *
          (LEAF_DROP_OPACITY_MAX - LEAF_DROP_OPACITY_MIN),
    };
  });
}

function getFlowerDrops(
  index: number,
  bellSize: number,
  dropImages: readonly SkImage[],
  surfaceIndex: number,
) {
  const surfaceSalt = 301 + surfaceIndex * 19;
  const count =
    FLOWER_DROP_COUNT_MIN +
    Math.floor(
      getStableRandom(index, surfaceSalt) *
        (FLOWER_DROP_COUNT_MAX - FLOWER_DROP_COUNT_MIN + 1),
    );
  const isCenter = surfaceIndex === 3;
  return Array.from({ length: count }, (_, dropIndex) => {
    const salt = surfaceSalt + 10 + dropIndex * 7;
    const angle = getStableRandom(index, salt) * Math.PI * 2;
    const radius = isCenter
      ? getStableRandom(index, salt + 1) * 0.13
      : 0.23 + getStableRandom(index, salt + 1) * 0.2;
    const size = bellSize * (0.045 + getStableRandom(index, salt + 2) * 0.04);
    const imageIndex = Math.floor(
      getStableRandom(index, salt + 3) * dropImages.length,
    );

    return {
      variantIndex: imageIndex,
      x: Math.cos(angle) * radius * bellSize,
      y: Math.sin(angle) * radius * bellSize,
      size,
      rotation: getRandomAngle(index, salt + 4),
      opacity:
        LEAF_DROP_OPACITY_MIN +
        getStableRandom(index, salt + 5) *
          (LEAF_DROP_OPACITY_MAX - LEAF_DROP_OPACITY_MIN),
    };
  });
}

function createDropAtlasBatches(
  drops: readonly LilyDrop[],
  dropImages: readonly SkImage[],
) {
  return dropImages.flatMap((image, variantIndex) => {
    const variantDrops = drops.filter(
      drop => drop.variantIndex === variantIndex,
    );
    if (variantDrops.length === 0) {
      return [];
    }

    const imageWidth = image.width();
    const imageHeight = image.height();
    return [
      {
        key: `drop-atlas-${variantIndex}`,
        image,
        sprites: variantDrops.map(() =>
          Skia.XYWHRect(0, 0, imageWidth, imageHeight),
        ),
        transforms: variantDrops.map(drop => {
          const scale = drop.size / imageWidth;
          const cosine = Math.cos(drop.rotation) * scale;
          const sine = Math.sin(drop.rotation) * scale;
          return Skia.RSXform(
            cosine,
            sine,
            drop.x - (cosine * imageWidth - sine * imageHeight) / 2,
            drop.y - (sine * imageWidth + cosine * imageHeight) / 2,
          );
        }),
        colors: variantDrops.map(drop =>
          Skia.Color(`rgba(255, 255, 255, ${drop.opacity})`),
        ),
      },
    ];
  });
}

function DropAtlasBatch({
  batch,
}: {
  batch: ReturnType<typeof createDropAtlasBatches>[number];
}) {
  return (
    <Atlas
      image={batch.image}
      sprites={batch.sprites}
      transforms={batch.transforms}
      colors={batch.colors}
      colorBlendMode="modulate"
      sampling={SPRITE_SAMPLING}
    />
  );
}

function useLilyOscillation({
  config,
  layoutX,
  layoutY,
  clock,
  dropParticles,
  interactionActive,
  tintFlashUntil,
}: Pick<
  CellLilyProps,
  | 'config'
  | 'layoutX'
  | 'layoutY'
  | 'clock'
  | 'dropParticles'
  | 'interactionActive'
  | 'tintFlashUntil'
>) {
  const index = config.index;
  return useDerivedValue(() => {
    const sway = computeLilyOscillation(
      layoutX.value[index] ?? 0,
      layoutY.value[index] ?? 0,
      dropParticles.waveCenters.value,
      dropParticles.waveRadii.value,
      dropParticles.waveStrengths.value,
      dropParticles.waveCount.value,
      dropParticles.waveDecay,
      (interactionActive?.value ?? 0) > 0,
      clock.value / 1000,
    );
    const tap = computeLilyTapWobble(
      clock.value,
      tintFlashUntil.value[index] ?? 0,
      TINT_FLASH_MS,
    );
    return {
      directionX: sway.directionX,
      directionY: sway.directionY,
      offsetX: sway.offsetX + tap.offsetX,
      offsetY: sway.offsetY + tap.offsetY,
    };
  });
}

export function CellLilyLeafShadow({
  config,
  layoutX,
  layoutY,
  clock,
  lilyImages,
  dropParticles,
  interactionActive,
  tintFlashUntil,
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
  const lilyOscillation = useLilyOscillation({
    config,
    layoutX,
    layoutY,
    clock,
    dropParticles,
    interactionActive,
    tintFlashUntil,
  });
  const cx = useDerivedValue(
    () =>
      (layoutX.value[index] ?? 0) +
      lilyOscillation.value.offsetX * LEAF_SWAY_AMPLITUDE_SCALE +
      LEAF_SHADOW_OFFSET_X,
  );
  const cy = useDerivedValue(
    () =>
      (layoutY.value[index] ?? 0) +
      lilyOscillation.value.offsetY * LEAF_SWAY_AMPLITUDE_SCALE +
      leafSize * LEAF_SHADOW_OFFSET_Y_SCALE,
  );

  return (
    <Circle
      cx={cx}
      cy={cy}
      r={leafSize * LEAF_SHADOW_RADIUS_SCALE}
      color={LEAF_SHADOW_COLOR}
    />
  );
}

function CellLilyLeaf({
  config,
  layoutX,
  layoutY,
  layoutScale,
  layoutScaleMin,
  layoutScaleMax,
  clock,
  lilyImages,
  dropImages,
  dropParticles,
  interactionActive,
  tintFlashUntil,
  openness: opennessProp,
  spin: spinProp,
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
  const leafDrops = getLeafDrops(index, leafSize, Object.values(dropImages));
  const leafBaseRotation = getRandomAngle(index, 1031);
  const leafZoomRotation = getRandomSignedAngle(
    index,
    1237,
    LEAF_ZOOM_ROTATION_MIN_DEGREES,
    LEAF_ZOOM_ROTATION_MAX_DEGREES,
  );
  const shadowRingRotationRate = getRandomSignedRotation(
    index,
    677,
    MAX_RING_ROTATION_RATES[2],
  );
  const lilyOscillation = useLilyOscillation({
    config,
    layoutX,
    layoutY,
    clock,
    dropParticles,
    interactionActive,
    tintFlashUntil,
  });

  const leafTransform = useDerivedValue(() => {
    const scale = layoutScale.value[index] ?? 1;
    const min = layoutScaleMin.value[index] ?? 0;
    const max = layoutScaleMax.value[index] ?? min;
    const range = max - min;
    const derived =
      range > 1e-6 ? Math.max(0, Math.min(1, (scale - min) / range)) : 0;
    const openness =
      opennessProp != null
        ? Math.max(0, Math.min(1, opennessProp.value[index] ?? 1))
        : derived;
    const spin = spinProp?.value[index] ?? 0;
    return [
      {
        translateX:
          (layoutX.value[index] ?? 0) +
          lilyOscillation.value.offsetX * LEAF_SWAY_AMPLITUDE_SCALE,
      },
      {
        translateY:
          (layoutY.value[index] ?? 0) +
          lilyOscillation.value.offsetY * LEAF_SWAY_AMPLITUDE_SCALE,
      },
      { rotate: leafBaseRotation + openness * leafZoomRotation + spin },
    ];
  });
  const outerRingShadowTransform = useDerivedValue(() => {
    const scale = layoutScale.value[index] ?? 1;
    const min = layoutScaleMin.value[index] ?? 0;
    const max = layoutScaleMax.value[index] ?? min;
    const range = max - min;
    const derived =
      range > 1e-6 ? Math.max(0, Math.min(1, (scale - min) / range)) : 0;
    const openness =
      opennessProp != null
        ? Math.max(0, Math.min(1, opennessProp.value[index] ?? 1))
        : derived;
    const spin = spinProp?.value[index] ?? 0;
    const flowerScale =
      CLOSED_FLOWER_SCALE +
      openness * (OPEN_FLOWER_SCALE - CLOSED_FLOWER_SCALE);
    const ringRotation = openness * shadowRingRotationRate + spin;

    return [
      {
        translateX:
          (layoutX.value[index] ?? 0) +
          lilyOscillation.value.offsetX +
          OUTER_RING_SHADOW_OFFSET_X,
      },
      {
        translateY:
          (layoutY.value[index] ?? 0) +
          lilyOscillation.value.offsetY +
          OUTER_RING_SHADOW_OFFSET_Y,
      },
      { rotate: ringRotation },
      { scale: scale * (flowerScale / 0.7) },
    ];
  });

  return (
    <>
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
        {createDropAtlasBatches(leafDrops, Object.values(dropImages)).map(
          batch => (
            <DropAtlasBatch key={batch.key} batch={batch} />
          ),
        )}
      </Group>
      <Group
        opacity={OUTER_RING_SHADOW_OPACITY}
        transform={outerRingShadowTransform}
      >
        <Image
          image={lilyImages.ring3}
          x={-config.bellSize / 2}
          y={-config.bellSize / 2}
          width={config.bellSize}
          height={config.bellSize}
          fit="contain"
        >
          <ColorMatrix matrix={OUTER_RING_SHADOW_COLOR_MATRIX} />
        </Image>
      </Group>
    </>
  );
}

function CellLilyFlower({
  config,
  highlightTint,
  layoutX,
  layoutY,
  layoutScale,
  layoutScaleMin,
  layoutScaleMax,
  clock,
  tintFlashPreset,
  tintFlashUntil,
  lilyImages,
  dropImages,
  dropParticles,
  interactionActive,
  openness: opennessProp,
  spin: spinProp,
}: CellLilyProps) {
  const index = config.index;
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

  const lilyOscillation = useLilyOscillation({
    config,
    layoutX,
    layoutY,
    clock,
    dropParticles,
    interactionActive,
    tintFlashUntil,
  });

  const uniforms = useDerivedValue(() => {
    const scale = layoutScale.value[index] ?? 1;
    const centerX = layoutX.value[index] ?? 0;
    const centerY = layoutY.value[index] ?? 0;
    const size = config.bellSize * scale;
    const min = layoutScaleMin.value[index] ?? 0;
    const max = layoutScaleMax.value[index] ?? min;
    const range = max - min;
    const derived =
      range > 1e-6 ? Math.max(0, Math.min(1, (scale - min) / range)) : 0;
    const openness =
      opennessProp != null
        ? Math.max(0, Math.min(1, opennessProp.value[index] ?? 1))
        : derived;
    const spin = spinProp?.value[index] ?? 0;
    const preset = tintFlashPreset.value[index] ?? -1;
    const clickFlash = computeRoseFlashUniforms(
      clock.value,
      tintFlashUntil.value[index] ?? 0,
      preset,
      TINT_FLASH_MS,
    );
    const flash =
      clickFlash.flashActive === 1 && preset === ROSE_FLASH_PRESETS.primary
        ? {
            ...clickFlash,
            flashColor: LILY_FLASH_ROSY,
            flashCrestColor: LILY_FLASH_ROSY_CREST,
          }
        : clickFlash;

    return {
      x: centerX - size / 2 + lilyOscillation.value.offsetX,
      y: centerY - size / 2 + lilyOscillation.value.offsetY,
      size,
      flowerScale:
        CLOSED_FLOWER_SCALE +
        openness * (OPEN_FLOWER_SCALE - CLOSED_FLOWER_SCALE),
      petalThickness:
        CLOSED_PETAL_THICKNESS +
        openness * (OPEN_PETAL_THICKNESS - CLOSED_PETAL_THICKNESS),
      ringRotation1: openness * ringRotationRates[0] + spin,
      ringRotation2: openness * ringRotationRates[1] + spin,
      ringRotation3: openness * ringRotationRates[2] + spin,
      centerScale:
        CLOSED_CENTER_SCALE +
        openness * (OPEN_CENTER_SCALE - CLOSED_CENTER_SCALE),
      centerBulge: (1 - openness) * CENTER_BULGE_MAX,
      centerRotation: openness * centerRotationRate + spin,
      flowerTint: hue,
      flashActive: flash.flashActive,
      flashColor: flash.flashColor,
      flashCrestColor: flash.flashCrestColor,
      flashWave: flash.flashWave,
      flashBaseStrength: flash.flashBaseStrength,
      flashWaveStrength: flash.flashWaveStrength,
      flashWaveRadiusPeriods: flash.flashWaveRadiusPeriods,
      flashBrightnessBoost: flash.flashBrightnessBoost,
    };
  });

  const ring1DropTransform = useDerivedValue(() => {
    const { x: left, y: top, size, ringRotation1 } = uniforms.value;
    return [
      { translateX: left + size / 2 },
      { translateY: top + size / 2 },
      { rotate: ringRotation1 },
      { scale: size / config.bellSize },
    ];
  });
  const ring2DropTransform = useDerivedValue(() => {
    const { x: left, y: top, size, ringRotation2 } = uniforms.value;
    return [
      { translateX: left + size / 2 },
      { translateY: top + size / 2 },
      { rotate: ringRotation2 },
      { scale: size / config.bellSize },
    ];
  });
  const ring3DropTransform = useDerivedValue(() => {
    const { x: left, y: top, size, ringRotation3 } = uniforms.value;
    return [
      { translateX: left + size / 2 },
      { translateY: top + size / 2 },
      { rotate: ringRotation3 },
      { scale: size / config.bellSize },
    ];
  });
  const centerDropTransform = useDerivedValue(() => {
    const {
      x: left,
      y: top,
      size,
      centerRotation,
      centerScale,
    } = uniforms.value;
    return [
      { translateX: left + size / 2 },
      { translateY: top + size / 2 },
      { rotate: centerRotation },
      { scale: (size / config.bellSize) * (centerScale / CLOSED_CENTER_SCALE) },
    ];
  });

  const x = useDerivedValue(() => uniforms.value.x);
  const y = useDerivedValue(() => uniforms.value.y);
  const size = useDerivedValue(() => uniforms.value.size);

  const flowerDropSurfaces = [
    {
      drops: getFlowerDrops(
        index,
        config.bellSize,
        Object.values(dropImages),
        0,
      ),
      transform: ring1DropTransform,
    },
    {
      drops: getFlowerDrops(
        index,
        config.bellSize,
        Object.values(dropImages),
        1,
      ),
      transform: ring2DropTransform,
    },
    {
      drops: getFlowerDrops(
        index,
        config.bellSize,
        Object.values(dropImages),
        2,
      ),
      transform: ring3DropTransform,
    },
    {
      drops: getFlowerDrops(
        index,
        config.bellSize,
        Object.values(dropImages),
        3,
      ),
      transform: centerDropTransform,
    },
  ];

  return (
    <>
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
      {flowerDropSurfaces.map(({ drops, transform }, surfaceIndex) => (
        <Group
          key={`flower-drop-surface-${surfaceIndex}`}
          transform={transform}
        >
          {createDropAtlasBatches(drops, Object.values(dropImages)).map(
            batch => (
              <DropAtlasBatch
                key={`surface-${surfaceIndex}-${batch.key}`}
                batch={batch}
              />
            ),
          )}
        </Group>
      ))}
    </>
  );
}

export function CellLily(props: CellLilyProps) {
  return props.layer === 'leaf' ? (
    <CellLilyLeaf {...props} />
  ) : (
    <CellLilyFlower {...props} />
  );
}
