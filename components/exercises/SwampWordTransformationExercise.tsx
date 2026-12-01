import React from 'react';
import { SwampThemeTableWordTransformationExercise } from './themes/swamp';
import { ThemeProvider } from './themeContract';
import { swampTheme } from './themes/swamp';

export function SwampWordTransformationExercise() {
  return (
    <ThemeProvider theme={swampTheme}>
      <SwampThemeTableWordTransformationExercise />
    </ThemeProvider>
  );
}
