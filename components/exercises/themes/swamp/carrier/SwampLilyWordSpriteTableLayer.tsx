import React from 'react';
import type { ThemeWordSpriteTableLayerProps } from '../../../themeContract';
import { useExerciseRuntime } from '../../../core';
import { FlowerGardenWordSpriteTableLayerInner } from '../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/FlowerGardenWordSpriteTableLayerInner';
import { DEFAULT_TRANSLATION_DISPLAY_MS } from '../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/config/flowerTableLayerConfig';
import type { FlowerWordSpriteTableLayerController } from '../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/types';
import { CellLily, CellLilyLeafShadow } from './CellLily';
import { useSwampThemeAssetsContext } from '../core/providers/SwampThemeAssetsProvider';
import type { SwampDropParticles } from '../scenery/useDropParticles';

type SwampLilyWordSpriteTableLayerProps = ThemeWordSpriteTableLayerProps & {
  dropParticles: SwampDropParticles;
};

export function SwampLilyWordSpriteTableLayer({
  table,
  onWordSpriteSound,
  interactive = true,
  translationDisplayMs = DEFAULT_TRANSLATION_DISPLAY_MS,
  highlightedCellIndex = -1,
  extraRevealedBodyIndices,
  controllerRef,
  dropParticles,
}: SwampLilyWordSpriteTableLayerProps) {
  const { images } = useSwampThemeAssetsContext();
  const { captureBridge, onWordSpriteMatchSuccess } = useExerciseRuntime();
  const lilyImages = images.lilies;
  const dropImages = images.drops;
  const ringImages = [
    lilyImages.ring1,
    lilyImages.ring2,
    lilyImages.ring3,
    lilyImages.ring3,
  ];

  return (
    <FlowerGardenWordSpriteTableLayerInner
      table={table}
      roseBudImage={lilyImages.center}
      roseCenterImage={lilyImages.center}
      ringImages={ringImages}
      capturedWord={captureBridge?.capturedWord ?? null}
      orbPhase={captureBridge?.orbPhase}
      onMatchSuccess={onWordSpriteMatchSuccess}
      onWordSpriteSound={onWordSpriteSound}
      interactive={interactive}
      translationDisplayMs={translationDisplayMs}
      highlightedCellIndex={highlightedCellIndex}
      extraRevealedBodyIndices={extraRevealedBodyIndices}
      controllerRef={
        controllerRef as
          | React.RefObject<FlowerWordSpriteTableLayerController | null>
          | undefined
      }
      renderCellShadow={props => (
        <CellLilyLeafShadow
          {...props}
          lilyImages={lilyImages}
          dropImages={dropImages}
          dropParticles={dropParticles}
        />
      )}
      renderCellBackground={props => (
        <CellLily
          {...props}
          lilyImages={lilyImages}
          dropImages={dropImages}
          dropParticles={dropParticles}
          layer="leaf"
        />
      )}
      renderCell={props => (
        <CellLily
          {...props}
          lilyImages={lilyImages}
          dropImages={dropImages}
          dropParticles={dropParticles}
          layer="flower"
        />
      )}
    />
  );
}
