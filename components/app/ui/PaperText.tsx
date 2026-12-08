import { createContext, memo, useContext, useEffect, useMemo, useState, type PropsWithChildren, type ReactNode } from 'react';
import { Canvas, matchFont, Text as SkiaText } from '@shopify/react-native-skia';
import { Platform, StyleSheet, Text as NativeText, View, type TextProps, type TextStyle } from 'react-native';
import { ChalkFontContext } from './ChalkFontProvider';
import { paperFonts, paperTextSizeIncrease, pickPaperInkColor, type PaperInkColor } from './paperTheme';
import { resolveSystemFontFamily } from './fontFamily';
import { AssetGateVisibilityContext } from './AssetGateContext';

export type PaperFont = (typeof paperFonts)[keyof typeof paperFonts];

type TextLine = { text: string; x: number; y: number; height: number };
type PaperTextProps = TextProps & { font?: PaperFont; inkColor?: PaperInkColor; onSkiaMeasure?: (width: number) => void };
const PaperInkContext = createContext<PaperInkColor | null>(null);

export function PaperInkProvider({ children, color }: PropsWithChildren<{ color?: PaperInkColor }>) {
  const [inkColor] = useState(() => color ?? pickPaperInkColor());
  return <PaperInkContext.Provider value={inkColor}>{children}</PaperInkContext.Provider>;
}
type SkiaFontWeight = 'normal' | 'bold' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900';

const paperFontCache = new Map<string, ReturnType<typeof matchFont>>();

const layoutStyleKeys = new Set([
  'alignSelf', 'aspectRatio', 'bottom', 'display', 'flex', 'flexBasis', 'flexGrow', 'flexShrink',
  'height', 'left', 'margin', 'marginBottom', 'marginEnd', 'marginHorizontal', 'marginLeft',
  'marginRight', 'marginStart', 'marginTop', 'marginVertical', 'maxHeight', 'maxWidth', 'minHeight',
  'minWidth', 'padding', 'paddingBottom', 'paddingEnd', 'paddingHorizontal', 'paddingLeft',
  'paddingRight', 'paddingStart', 'paddingTop', 'paddingVertical', 'position', 'right', 'top',
  'width', 'zIndex',
]);

function flattenText(children: ReactNode): string {
  if (typeof children === 'string' || typeof children === 'number') return String(children);
  if (Array.isArray(children)) return children.map(flattenText).join('');
  return '';
}

function resolveWeight(weight: TextStyle['fontWeight'], font: PaperFont): SkiaFontWeight {
  if (font === paperFonts.readable || weight == null) return 'normal';
  if (typeof weight === 'number') return String(weight) as SkiaFontWeight;
  const namedWeights: Record<string, SkiaFontWeight> = {
    ultralight: '200', thin: '100', light: '300', regular: '400', medium: '500',
    semibold: '600', heavy: '800', black: '900',
  };
  return namedWeights[weight] ?? weight as SkiaFontWeight;
}

export const PaperText = memo(function PaperTextInner({ children, style, onTextLayout, onSkiaMeasure, font = paperFonts.shortNote, inkColor, ...props }: PaperTextProps) {
  const [lines, setLines] = useState<TextLine[]>([]);
  const [measuredText, setMeasuredText] = useState('');
  const paperInk = useContext(PaperInkContext);
  const [instanceInk] = useState(() => inkColor ?? paperInk ?? pickPaperInkColor());
  const fontManager = useContext(ChalkFontContext);
  const assetGateVisible = useContext(AssetGateVisibilityContext);
  const textStyle = StyleSheet.flatten(style) as TextStyle | undefined;
  const fontSize = (typeof textStyle?.fontSize === 'number' ? textStyle.fontSize : 16) + paperTextSizeIncrease;
  const fontWeight = resolveWeight(textStyle?.fontWeight, font);
  const fontFamily = fontManager ? font : resolveSystemFontFamily(Platform.OS);
  const matchedFont = useMemo(() => {
    const key = `${fontFamily}:${fontSize}:${fontWeight}:${fontManager ? 'custom' : 'system'}`;
    const cached = paperFontCache.get(key);
    if (cached) return cached;
    const next = matchFont({ fontFamily, fontSize, fontStyle: 'normal', fontWeight }, fontManager ?? undefined);
    paperFontCache.set(key, next);
    return next;
  }, [fontFamily, fontManager, fontSize, fontWeight]);
  const nativeStyle = textStyle ? Object.fromEntries(Object.entries(textStyle).filter(([key]) => !layoutStyleKeys.has(key))) : undefined;
  const nativeLineHeight = Math.max(typeof textStyle?.lineHeight === 'number' ? textStyle.lineHeight : 0, fontSize * 1.2);
  const text = flattenText(children);
  const skiaTextReady = Boolean(fontManager && text.length > 0 && measuredText === text && lines.length > 0);
  const measuredTextStyle = [nativeStyle, { fontSize, lineHeight: nativeLineHeight }, skiaTextReady && styles.hiddenText];
  const skiaTextWidth = useMemo(() => matchedFont.measureText(text).width, [matchedFont, text]);

  useEffect(() => {
    onSkiaMeasure?.(skiaTextWidth);
  }, [onSkiaMeasure, skiaTextWidth]);

  const singleLineDirect = props.numberOfLines === 1
    && fontManager != null
    && text.length > 0
    && !text.includes('\n')
    && textStyle?.textAlign !== 'center';
  if (singleLineDirect) {
    const baselineShift = (nativeLineHeight - fontSize * 1.2) / 2;
    return <View style={[styles.wrapper, style, { width: skiaTextWidth, height: nativeLineHeight }]}>
      <NativeText
        {...props}
        style={[measuredTextStyle, styles.offscreen]}
        onTextLayout={event => {
          onTextLayout?.(event);
        }}>
        {children}
      </NativeText>
      <Canvas key={`paper-text-direct-${assetGateVisible}`} style={StyleSheet.absoluteFill} pointerEvents="none">
        <SkiaText x={0} y={baselineShift + fontSize * 0.78} text={text} font={matchedFont} color={instanceInk} />
      </Canvas>
    </View>;
  }

  return <View style={[styles.wrapper, style]}>
    <NativeText
      {...props}
      style={fontManager ? measuredTextStyle : style}
      onTextLayout={event => {
        setLines(event.nativeEvent.lines.map(line => ({ text: line.text, x: line.x, y: line.y, height: line.height })));
        setMeasuredText(text);
        onTextLayout?.(event);
      }}>
      {children}
    </NativeText>
    {skiaTextReady ? <Canvas key={`paper-text-${assetGateVisible}`} style={StyleSheet.absoluteFill} pointerEvents="none">
      {lines.map((line, index) => {
        const lineHeight = Math.max(line.height, nativeLineHeight);
        const firstLineY = lines[0]?.y ?? line.y;
        const lineTop = firstLineY + Math.max(line.y - firstLineY, index * lineHeight);
        return <SkiaText key={`${index}:${line.text}`} x={line.x} y={lineTop + fontSize * 0.78} text={line.text} font={matchedFont} color={instanceInk} />;
      })}
    </Canvas> : null}
  </View>;
});

const styles = StyleSheet.create({
  wrapper: { position: 'relative' },
  hiddenText: { color: 'transparent', alignSelf: 'stretch' },
  offscreen: { position: 'absolute', opacity: 0 },
});
