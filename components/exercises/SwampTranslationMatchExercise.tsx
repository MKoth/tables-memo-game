import React from 'react';
import { SwampThemeTableTranslationMatchExercise } from './themes/swamp';
import { ThemeProvider } from './themeContract';
import { swampTheme } from './themes/swamp';

export function SwampTranslationMatchExercise() {
  return (
    <ThemeProvider theme={swampTheme}>
      <SwampThemeTableTranslationMatchExercise />
    </ThemeProvider>
  );
}
