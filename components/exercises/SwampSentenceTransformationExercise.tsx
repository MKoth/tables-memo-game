import React from 'react';
import { SwampThemeTableSentenceTransformationExercise } from './themes/swamp';
import { ThemeProvider } from './themeContract';
import { swampTheme } from './themes/swamp';

export function SwampSentenceTransformationExercise() {
  return (
    <ThemeProvider theme={swampTheme}>
      <SwampThemeTableSentenceTransformationExercise />
    </ThemeProvider>
  );
}
