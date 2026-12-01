import React, { type RefObject } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSwampThemeAssetsContext } from '../core/providers/SwampThemeAssetsProvider';
import { useExerciseClock, useExerciseLayout } from '../../../core';
import { SwampThemeSceneryBackground } from './SwampThemeSceneryBackground';
import { useDropParticles, type SwampDropParticles } from './useDropParticles';
import { DropLayer } from './DropLayer';
import type { GoldfishRoamerController } from '../roamer/GoldfishRoamerLayer';

function SwampThemeSceneryLayerComponent({
  algaeLayerGeneration,
  particles,
  goldfishWords,
  goldfishInteractive,
  goldfishControllerRef,
  goldfishBubbleCaptureEnabled,
  goldfishSwimRect,
  evenDistribution,
}: {
  algaeLayerGeneration?: number;
  particles: SwampDropParticles;
  goldfishWords?: string[];
  goldfishInteractive?: boolean;
  goldfishControllerRef?: RefObject<GoldfishRoamerController | null>;
  goldfishBubbleCaptureEnabled?: boolean;
  goldfishSwimRect?: import('../../../core/layout/computeExerciseLayout').ZoneRect;
  evenDistribution?: boolean;
}) {
  const { width, height } = useWindowDimensions();
  const { images } = useSwampThemeAssetsContext();
  const clock = useExerciseClock();
  const { orientation } = useExerciseLayout();

  if (width === 0 || height === 0) {
    return null;
  }

  return (
    <>
      <View style={styles.container} pointerEvents="box-none">
        <SwampThemeSceneryBackground
          seafloorImage={images.seafloor}
          stoneImages={images.stones}
          algaeImages={images.algae}
          goldfishImage={images.goldfish}
          goldfishBlankMask={images.goldfishBlankMask}
          algaeBubbleImage={images.algaeBubble}
          goldfishWords={goldfishWords}
          goldfishInteractive={goldfishInteractive}
          goldfishControllerRef={goldfishControllerRef}
          goldfishBubbleCaptureEnabled={goldfishBubbleCaptureEnabled}
          goldfishSwimRect={goldfishSwimRect}
          width={width}
          height={height}
          clock={clock}
          particles={particles}
          algaeLayerGeneration={algaeLayerGeneration}
          isLandscape={orientation !== 'portrait'}
          evenDistribution={evenDistribution}
        />
      </View>
      <View style={styles.dropOverlay} pointerEvents="none">
        <DropLayer
          dropImages={Object.values(images.drops)}
          width={width}
          height={height}
          clock={clock}
          dropFlat={particles.dropFlat}
        />
      </View>
    </>
  );
}

function SwampThemeSceneryComponent() {
  const { width, height } = useWindowDimensions();
  const clock = useExerciseClock();
  const particles = useDropParticles({
    screenBounds: { width, height },
    clock,
  });

  return <SwampThemeSceneryLayerComponent particles={particles} />;
}

export const SwampThemeSceneryLayer = React.memo(
  SwampThemeSceneryLayerComponent,
);
export const SwampThemeScenery = React.memo(SwampThemeSceneryComponent);

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    overflow: 'hidden',
    zIndex: 0,
  },
  dropOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    zIndex: 6,
  },
});
