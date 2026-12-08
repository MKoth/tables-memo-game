import { memo, useContext, useMemo, useState, type ReactNode } from 'react';
import { Canvas, matchFont, Shader, Text as SkiaText } from '@shopify/react-native-skia';
import { Platform, StyleSheet, Text as NativeText, View, type TextProps, type TextStyle } from 'react-native';
import { chalkColorUniform, chalkEffect } from './materials/chalkShader';
import { resolveChalkFontFamily, resolveSystemFontFamily } from './fontFamily';
import { ChalkFontContext } from './ChalkFontProvider';
import { AssetGateVisibilityContext } from './AssetGateContext';

type TextLine = { text: string; x: number; y: number; height: number };
const fontCache = new Map<string, ReturnType<typeof matchFont>>();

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

type SkiaFontWeight = 'normal' | 'bold' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900';

function renderWeight(weight: TextStyle['fontWeight']): SkiaFontWeight {
  if (typeof weight === 'number') return String(weight) as SkiaFontWeight;
  const namedWeights: Record<string, SkiaFontWeight> = {
    ultralight: '200', thin: '100', light: '300', regular: '400', medium: '500',
    semibold: '600', heavy: '800', black: '900',
  };
  return (namedWeights[weight ?? ''] ?? weight ?? 'normal') as SkiaFontWeight;
}

export const ChalkText = memo(function ChalkTextInner({ children, style, onTextLayout, ...props }: TextProps) {
  const [lines, setLines] = useState<TextLine[]>([]);
  const [measuredText, setMeasuredText] = useState('');
  const fontManager = useContext(ChalkFontContext);
  const assetGateVisible = useContext(AssetGateVisibilityContext);
  const textStyle = StyleSheet.flatten(style) as TextStyle | undefined;
  const color = typeof textStyle?.color === 'string' ? textStyle.color : '#f4f1e8';
  const fontSize = typeof textStyle?.fontSize === 'number' ? textStyle.fontSize : 14;
  const fontFamily = resolveChalkFontFamily(textStyle?.fontFamily);
  const font = useMemo(() => {
    const fontStyle = textStyle?.fontStyle ?? 'normal';
    const fontWeight = renderWeight(textStyle?.fontWeight);
    const resolvedFamily = fontFamily === 'Kalam' && !fontManager
      ? resolveSystemFontFamily(Platform.OS)
      : fontFamily;
    const key = `${resolvedFamily}:${fontSize}:${fontStyle}:${fontWeight}`;
    const cachedFont = fontCache.get(key);
    if (cachedFont) return cachedFont;
    const matchedFont = matchFont(
      { fontFamily: resolvedFamily, fontSize, fontStyle, fontWeight },
      fontFamily === 'Kalam' ? fontManager ?? undefined : undefined,
    );
    fontCache.set(key, matchedFont);
    return matchedFont;
  }, [fontFamily, fontManager, fontSize, textStyle?.fontStyle, textStyle?.fontWeight]);
  const plainText = flattenText(children);
  const nativeStyle = textStyle ? Object.fromEntries(Object.entries(textStyle).filter(([key]) => !layoutStyleKeys.has(key))) : undefined;
  const effect = chalkEffect;
  const skiaTextReady = Boolean(effect && fontManager && plainText.length > 0 && measuredText === plainText && lines.length > 0);

  return <View style={[styles.wrapper, style]}>
    <NativeText
      {...props}
      style={[nativeStyle, !skiaTextReady && { color }, skiaTextReady && styles.layoutText]}
      onTextLayout={event => {
        setLines(event.nativeEvent.lines.map(line => ({ text: line.text, x: line.x, y: line.y, height: line.height })));
        setMeasuredText(plainText);
        onTextLayout?.(event);
      }}>
      {children}
    </NativeText>
    {skiaTextReady ? <Canvas key={`chalk-text-${assetGateVisible}`} style={StyleSheet.absoluteFill} pointerEvents="none">
      {lines.map((line, index) => <SkiaText key={`${index}:${line.text}`} x={line.x} y={line.y + line.height * 0.82} text={line.text} font={font}>
        <Shader source={effect!} uniforms={{
          chalkColor: chalkColorUniform(color),
          opacity: 1,
          grainIntensity: 1.15,
          grainScale: 0.42,
          roughness: 0.55,
          variation: 0.4,
        }} />
      </SkiaText>)}
    </Canvas> : null}
  </View>;
});

const styles = StyleSheet.create({
  wrapper: { position: 'relative' },
  layoutText: { color: 'transparent', alignSelf: 'stretch' },
});
