import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Canvas, Fill, type SkImage } from '@shopify/react-native-skia';
import type { SharedValue } from 'react-native-reanimated';
import type { SwampThemeImages } from '../core/assets/swampThemeAssets';
import { SwampThemeFloorCanvas } from './seafloor/SwampThemeFloorCanvas';
import { useScatterConfigs } from './scatter/useScatterConfigs';
import { AlgaeScatterLayer, StoneScatterLayer } from './shaderInstances';
import {
  ALGAE_SCATTER_PARAMS,
  ALGAE_DISTRIBUTION,
  ALGAE_X_DISTRIBUTION,
  STONE_SCATTER_PARAMS,
  STONE_DISTRIBUTION,
  STONE_X_DISTRIBUTION,
} from './params';
import type { useDropParticles } from './useDropParticles';
import { GoldfishRoamerLayer, type GoldfishRoamerController } from '../roamer/GoldfishRoamerLayer';
import type { RefObject } from 'react';

const LOADING_DIM_OVERLAY = 'rgba(20, 30, 15, 0.28)';

type SwampThemeSceneryBackgroundProps = {
  seafloorImage: SkImage;
  stoneImages: SwampThemeImages['stones'] | null;
  algaeImages: SwampThemeImages['algae'] | null;
  goldfishImage?: SkImage;
  goldfishBlankMask?: SkImage;
  algaeBubbleImage?: SkImage;
  goldfishWords?: string[];
  goldfishInteractive?: boolean;
  goldfishControllerRef?: RefObject<GoldfishRoamerController | null>;
  goldfishBubbleCaptureEnabled?: boolean;
  goldfishSwimRect?: import('../../../core/layout/computeExerciseLayout').ZoneRect;
  width: number;
  height: number;
  clock: SharedValue<number>;
  particles: ReturnType<typeof useDropParticles>;
  dimOverlay?: boolean;
  algaeLayerGeneration?: number;
  /** Landscape: distribute decor left-to-right instead of top-to-bottom. */
  isLandscape?: boolean;
  /** When true, spread stones/algae evenly over the full screen. */
  evenDistribution?: boolean;
};

function SwampDecorScatter({
  stoneImages,
  algaeImages,
  goldfishImage,
  goldfishBlankMask,
  algaeBubbleImage,
  goldfishWords,
  goldfishInteractive,
  goldfishControllerRef,
  goldfishBubbleCaptureEnabled,
  goldfishSwimRect,
  width,
  height,
  clock,
  waveCenters,
  waveRadii,
  waveStrengths,
  waveWidths,
  waveCount,
  waveDecay,
  showStones,
  showAlgae,
  algaeLayerGeneration,
  isLandscape,
  evenDistribution,
}: {
  stoneImages: SwampThemeImages['stones'];
  algaeImages: SwampThemeImages['algae'];
  goldfishImage?: SkImage;
  goldfishBlankMask?: SkImage;
  algaeBubbleImage?: SkImage;
  goldfishWords?: string[];
  goldfishInteractive?: boolean;
  goldfishControllerRef?: RefObject<GoldfishRoamerController | null>;
  goldfishBubbleCaptureEnabled?: boolean;
  goldfishSwimRect?: import('../../../core/layout/computeExerciseLayout').ZoneRect;
  width: number;
  height: number;
  clock: SharedValue<number>;
  waveCenters: SharedValue<number[]>;
  waveRadii: SharedValue<number[]>;
  waveStrengths: SharedValue<number[]>;
  waveWidths: SharedValue<number[]>;
  waveCount: SharedValue<number>;
  waveDecay: number;
  showStones: boolean;
  showAlgae: boolean;
  algaeLayerGeneration?: number;
  /** Landscape: distribute decor left-to-right instead of top-to-bottom. */
  isLandscape?: boolean;
  /** When true, spread stones/algae evenly over the full screen. */
  evenDistribution?: boolean;
}) {
  const stoneVariants = Object.keys(stoneImages).length;
  const algaeVariants = Object.keys(algaeImages).length;

  const stoneConfigs = useScatterConfigs({
    ...STONE_SCATTER_PARAMS,
    yBands: evenDistribution ? undefined : isLandscape ? undefined : STONE_DISTRIBUTION,
    xBands: evenDistribution ? undefined : isLandscape ? STONE_X_DISTRIBUTION : undefined,
    variantCount: stoneVariants,
    seed: 'swamp-stones-v1',
  });

  const algaeConfigs = useScatterConfigs({
    ...ALGAE_SCATTER_PARAMS,
    yBands: evenDistribution ? undefined : isLandscape ? undefined : ALGAE_DISTRIBUTION,
    xBands: evenDistribution ? undefined : isLandscape ? ALGAE_X_DISTRIBUTION : undefined,
    variantCount: algaeVariants,
    seed: 'swamp-algae-v1',
  });

  const stoneImagesArray = Object.values(stoneImages);
  const algaeImagesArray = Object.values(algaeImages);

  return (
    <>
      {showStones && (
        <StoneScatterLayer
          configs={stoneConfigs}
          images={stoneImagesArray}
          screenWidth={width}
          screenHeight={height}
        />
      )}
      {goldfishImage != null &&
        goldfishBlankMask != null &&
        algaeBubbleImage != null &&
        goldfishWords != null &&
        goldfishWords.length > 0 && (
          <GoldfishRoamerLayer
            image={goldfishImage}
            blankMask={goldfishBlankMask}
            bubbleImage={algaeBubbleImage}
            words={goldfishWords}
            interactive={goldfishInteractive}
            bubbleCaptureEnabled={goldfishBubbleCaptureEnabled ?? true}
            controllerRef={goldfishControllerRef}
            swimRectOverride={goldfishSwimRect}
          />
        )}
      {showAlgae && (
        <AlgaeScatterLayer
          key={algaeLayerGeneration}
          configs={algaeConfigs}
          images={algaeImagesArray}
          screenWidth={width}
          screenHeight={height}
          clock={clock}
          waveCenters={waveCenters}
          waveRadii={waveRadii}
          waveStrengths={waveStrengths}
          waveWidths={waveWidths}
          waveCount={waveCount}
          waveDecay={waveDecay}
        />
      )}
    </>
  );
}

export function SwampThemeSceneryBackground({
  seafloorImage,
  stoneImages,
  algaeImages,
  goldfishImage,
  goldfishBlankMask,
  algaeBubbleImage,
  goldfishWords,
  goldfishInteractive,
  goldfishControllerRef,
  goldfishBubbleCaptureEnabled,
  goldfishSwimRect,
  width,
  height,
  clock,
  particles,
  dimOverlay = false,
  algaeLayerGeneration,
  isLandscape = false,
  evenDistribution = false,
}: SwampThemeSceneryBackgroundProps) {
  const showStones = stoneImages != null;
  const showAlgae = algaeImages != null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <SwampThemeFloorCanvas
        image={seafloorImage}
        width={width}
        height={height}
        clock={clock}
        waveCenters={particles.waveCenters}
        waveRadii={particles.waveRadii}
        waveStrengths={particles.waveStrengths}
        waveWidths={particles.waveWidths}
        waveCount={particles.waveCount}
        waveDecay={particles.waveDecay}
      />
      {(showStones || showAlgae) &&
        stoneImages != null &&
        algaeImages != null && (
          <SwampDecorScatter
            stoneImages={stoneImages}
            algaeImages={algaeImages}
            goldfishImage={goldfishImage}
            goldfishBlankMask={goldfishBlankMask}
            algaeBubbleImage={algaeBubbleImage}
            goldfishWords={goldfishWords}
            goldfishInteractive={goldfishInteractive}
            goldfishControllerRef={goldfishControllerRef}
            goldfishBubbleCaptureEnabled={goldfishBubbleCaptureEnabled}
            goldfishSwimRect={goldfishSwimRect}
            width={width}
            height={height}
            clock={clock}
            waveCenters={particles.waveCenters}
            waveRadii={particles.waveRadii}
            waveStrengths={particles.waveStrengths}
            waveWidths={particles.waveWidths}
            waveCount={particles.waveCount}
            waveDecay={particles.waveDecay}
            showStones={showStones}
            showAlgae={showAlgae}
            algaeLayerGeneration={algaeLayerGeneration}
            isLandscape={isLandscape}
            evenDistribution={evenDistribution}
          />
        )}
      {dimOverlay && (
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
          <Fill color={LOADING_DIM_OVERLAY} />
        </Canvas>
      )}
    </View>
  );
}
