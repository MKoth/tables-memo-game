import { ComponentType } from 'react';
import { TableExercise } from '../../exercises/TableExercise';
import { TableSentenceTransformationExercise } from '../../exercises/TableSentenceTransformationExercise';
import { TableVariantSelectionExercise } from '../../exercises/TableVariantSelectionExercise';
import { TableWordTransformationExercise } from '../../exercises/TableWordTransformationExercise';
import { TableWordLearningTranslationChoiceExercise } from '../../exercises/TableWordLearningTranslationChoiceExercise';
import { TableWordLearningTranslationSpellingExercise } from '../../exercises/TableWordLearningTranslationSpellingExercise';
import { TableWordLearningTranslationMatchExercise } from '../../exercises/TableWordLearningTranslationMatchExercise';
import { FlowerGardenTableExercise } from '../../exercises/FlowerGardenTableExercise';
import { FlowerGardenWordTransformationExercise } from '../../exercises/FlowerGardenWordTransformationExercise';
import { FlowerGardenSentenceTransformationExercise } from '../../exercises/FlowerGardenSentenceTransformationExercise';
import { FlowerGardenVariantSelectionExercise } from '../../exercises/FlowerGardenVariantSelectionExercise';
import { FlowerGardenTranslationChoiceExercise } from '../../exercises/FlowerGardenTranslationChoiceExercise';
import { FlowerGardenTranslationSpellingExercise } from '../../exercises/FlowerGardenTranslationSpellingExercise';
import { FlowerGardenTranslationMatchExercise } from '../../exercises/FlowerGardenTranslationMatchExercise';
import { SwampTableExercise } from '../../exercises/SwampTableExercise';
import { SwampWordTransformationExercise } from '../../exercises/SwampWordTransformationExercise';
import { SwampSentenceTransformationExercise } from '../../exercises/SwampSentenceTransformationExercise';
import { SwampVariantSelectionExercise } from '../../exercises/SwampVariantSelectionExercise';
import { SwampTranslationChoiceExercise } from '../../exercises/SwampTranslationChoiceExercise';
import { SwampTranslationSpellingExercise } from '../../exercises/SwampTranslationSpellingExercise';
import { SwampTranslationMatchExercise } from '../../exercises/SwampTranslationMatchExercise';

export type ExerciseKey =
  | 'table' | 'wordTransformation' | 'sentenceTransformation' | 'variantSelection'
  | 'translationChoice' | 'translationSpelling' | 'translationMatch'
  | 'flowerGardenTable' | 'flowerGardenWordTransformation' | 'flowerGardenSentenceTransformation'
  | 'flowerGardenVariantSelection' | 'flowerGardenTranslationChoice' | 'flowerGardenTranslationSpelling'
  | 'flowerGardenTranslationMatch' | 'swampTable' | 'swampWordTransformation'
  | 'swampSentenceTransformation' | 'swampVariantSelection' | 'swampTranslationChoice'
  | 'swampTranslationSpelling' | 'swampTranslationMatch';

export const exerciseComponents: Record<ExerciseKey, ComponentType> = {
  table: TableExercise, wordTransformation: TableWordTransformationExercise,
  sentenceTransformation: TableSentenceTransformationExercise, variantSelection: TableVariantSelectionExercise,
  translationChoice: TableWordLearningTranslationChoiceExercise, translationSpelling: TableWordLearningTranslationSpellingExercise,
  translationMatch: TableWordLearningTranslationMatchExercise, flowerGardenTable: FlowerGardenTableExercise,
  flowerGardenWordTransformation: FlowerGardenWordTransformationExercise,
  flowerGardenSentenceTransformation: FlowerGardenSentenceTransformationExercise,
  flowerGardenVariantSelection: FlowerGardenVariantSelectionExercise,
  flowerGardenTranslationChoice: FlowerGardenTranslationChoiceExercise,
  flowerGardenTranslationSpelling: FlowerGardenTranslationSpellingExercise,
  flowerGardenTranslationMatch: FlowerGardenTranslationMatchExercise, swampTable: SwampTableExercise,
  swampWordTransformation: SwampWordTransformationExercise, swampSentenceTransformation: SwampSentenceTransformationExercise,
  swampVariantSelection: SwampVariantSelectionExercise, swampTranslationChoice: SwampTranslationChoiceExercise,
  swampTranslationSpelling: SwampTranslationSpellingExercise, swampTranslationMatch: SwampTranslationMatchExercise,
};

export const defaultExerciseKeys: ExerciseKey[] = ['table', 'wordTransformation', 'sentenceTransformation', 'variantSelection', 'translationChoice', 'translationSpelling', 'translationMatch'];
