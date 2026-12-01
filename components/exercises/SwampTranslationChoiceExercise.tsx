import React from 'react';
import { SwampThemeTableTranslationChoiceExercise } from './themes/swamp';
import { ThemeProvider } from './themeContract';
import { swampTheme } from './themes/swamp';

export function SwampTranslationChoiceExercise() {
  return (
    <ThemeProvider theme={swampTheme}>
      <SwampThemeTableTranslationChoiceExercise />
    </ThemeProvider>
  );
}
