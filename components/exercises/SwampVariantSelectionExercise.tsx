import React from 'react';
import { SwampThemeTableVariantSelectionExercise } from './themes/swamp';
import { ThemeProvider } from './themeContract';
import { swampTheme } from './themes/swamp';

export function SwampVariantSelectionExercise() {
  return (
    <ThemeProvider theme={swampTheme}>
      <SwampThemeTableVariantSelectionExercise />
    </ThemeProvider>
  );
}
