import React from 'react';
import { SwampThemeTableTranslationSpellingExercise } from './themes/swamp';
import { ThemeProvider } from './themeContract';
import { swampTheme } from './themes/swamp';

export function SwampTranslationSpellingExercise() {
  return (
    <ThemeProvider theme={swampTheme}>
      <SwampThemeTableTranslationSpellingExercise />
    </ThemeProvider>
  );
}
