import React from 'react';
import type { ThemeWordSpriteTableLayerProps } from '../../../themeContract';
import { useExerciseRuntime } from '../../../core';
import { FlowerGardenWordSpriteTableLayerInner } from '../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/FlowerGardenWordSpriteTableLayerInner';
import { DEFAULT_TRANSLATION_DISPLAY_MS } from '../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/config/flowerTableLayerConfig';
import type { FlowerWordSpriteTableLayerController } from '../../flower-garden/carrier/FlowerGardenWordSpriteTableLayer/types';
import { CellLily } from './CellLily';
import { useSwampThemeAssetsContext } from '../core/providers/SwampThemeAssetsProvider';

export function SwampLilyWordSpriteTableLayer({
  table,
  onWordSpriteSound,
  interactive = true,
  translationDisplayMs = DEFAULT_TRANSLATION_DISPLAY_MS,
  highlightedCellIndex = -1,
  extraRevealedBodyIndices,
  controllerRef,
}: ThemeWordSpriteTableLayerProps) {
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
      renderCellBackground={props => (
        <CellLily
          {...props}
          lilyImages={lilyImages}
          dropImages={dropImages}
          layer="leaf"
        />
      )}
      renderCell={props => (
        <CellLily
          {...props}
          lilyImages={lilyImages}
          dropImages={dropImages}
          layer="flower"
        />
      )}
    />
  );
}
