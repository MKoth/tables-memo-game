import { createContext, type PropsWithChildren } from 'react';
import { useFonts } from '@shopify/react-native-skia';
import { paperFonts } from './paperTheme';

const ChalkFontContext = createContext<ReturnType<typeof useFonts>>(null);

const chalkFonts = {
  Kalam: [
    require('../../../assets/fonts/Kalam/Kalam-Regular.ttf'),
    require('../../../assets/fonts/Kalam/Kalam-Bold.ttf'),
  ],
  [paperFonts.shortNote]: [require('../../../assets/fonts/Caveat/Caveat[wght].ttf')],
  [paperFonts.readable]: [require('../../../assets/fonts/PatrickHand/PatrickHand-Regular.ttf')],
};

export function ChalkFontProvider({ children }: PropsWithChildren) {
  const fontManager = useFonts(chalkFonts);
  return <ChalkFontContext.Provider value={fontManager}>{children}</ChalkFontContext.Provider>;
}

export { ChalkFontContext };
