import React, { useMemo, type ReactNode } from 'react';
import type { InsertPreviewLayout } from '../../../../core/layout/exerciseLayout';
import type { InsertAnimationState, LetterOrbModel } from '../../../../wordTransformation/domain';
import { SwampTransformationInsertFlight } from './SwampTransformationInsertFlight';
import {
  SwampTransformationVariantPicker,
  type SwampTransformationVariantPickerProps,
  type VariantPickerItem,
  type SwampTransformationVariantPickerSourceLayout,
} from './SwampTransformationVariantPicker';
import { SwampTransformationWordBubbles } from './SwampTransformationWordBubbles';

function insertPreviewFromAnimation(
  insertAnimation: InsertAnimationState | null,
): InsertPreviewLayout | undefined {
  if (insertAnimation == null || insertAnimation.phase === 'dismiss') {
    return undefined;
  }

  return {
    insertIndex: insertAnimation.insertIndex,
    insertLength: insertAnimation.insertLength,
    targetLetterCount: insertAnimation.nextWord.length,
  };
}

export type SwampTransformationBubbleLayerProps = {
  wordBubblesVisible?: boolean;
  betweenWordBubblesAndInsertFlight?: ReactNode;
  letters: LetterOrbModel[];
  lettersInteractive: boolean;
  insertAnimation: InsertAnimationState | null;
  variantPickerVisible: boolean;
  variantPickerInteractive: boolean;
  variantPickerItems: VariantPickerItem[];
  wrongItemId?: SwampTransformationVariantPickerProps['wrongItemId'];
  pickerHiddenItemIds?: SwampTransformationVariantPickerProps['hiddenItemIds'];
  poppedPickerItemIds?: SwampTransformationVariantPickerProps['poppedItemIds'];
  onLetterPress: (position: number) => void;
  onVariantSelect: (
    item: VariantPickerItem,
    source: SwampTransformationVariantPickerSourceLayout,
  ) => void;
  playPop?: () => void;
  playInflate?: () => void;
};

export function SwampTransformationBubbleLayer({
  wordBubblesVisible = true,
  betweenWordBubblesAndInsertFlight,
  letters,
  lettersInteractive,
  insertAnimation,
  variantPickerVisible,
  variantPickerInteractive,
  variantPickerItems,
  wrongItemId,
  pickerHiddenItemIds,
  poppedPickerItemIds,
  onLetterPress,
  onVariantSelect,
  playPop,
  playInflate,
}: SwampTransformationBubbleLayerProps) {
  const insertPreview = useMemo(
    () => insertPreviewFromAnimation(insertAnimation),
    [insertAnimation],
  );

  return (
    <>
      {wordBubblesVisible && (
        <SwampTransformationWordBubbles
          letters={letters}
          interactive={lettersInteractive}
          insertPreview={insertPreview}
          onLetterPress={onLetterPress}
          playPop={playPop}
          playInflate={playInflate}
        />
      )}
      {betweenWordBubblesAndInsertFlight}
      <SwampTransformationInsertFlight flight={insertAnimation} />
      {variantPickerVisible && (
        <SwampTransformationVariantPicker
          items={variantPickerItems}
          wrongItemId={wrongItemId}
          hiddenItemIds={pickerHiddenItemIds}
          poppedItemIds={poppedPickerItemIds}
          interactive={variantPickerInteractive}
          onSelect={onVariantSelect}
          playPop={playPop}
        />
      )}
    </>
  );
}
