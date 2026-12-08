import { useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, Fill, ImageShader } from '@shopify/react-native-skia';
import { ActivityIndicator, Image, ImageBackground, StyleSheet, View, type ImageBackgroundProps, type ImageProps } from 'react-native';
import { ChalkFontContext } from './ChalkFontProvider';
import { getBlackboardTexture, subscribeBlackboardTexture } from './blackboardTexture';
import { AssetGateContext, AssetGateVisibilityContext, type GateTracker } from './AssetGateContext';
import { ChalkText } from './ChalkText';
import { chalk } from './theme';

const QUIESCENCE_TIME = 300;
const readyGateKeys = new Set<string>();

export function ChalkImage(props: ImageProps) {
  const gate = useContext(AssetGateContext);
  const source = props.source as number;
  const key = `${useId()}:${source}`;
  useLayoutEffect(() => {
    gate?.register(key);
  }, [gate, key]);
  return <Image fadeDuration={0} {...props} onLoadEnd={() => {
    gate?.report(key);
    props.onLoadEnd?.();
  }} />;
}

export function ChalkImageBackground({ children, ...props }: ImageBackgroundProps) {
  const gate = useContext(AssetGateContext);
  const source = props.source as number;
  const key = `${useId()}:${source}`;
  useLayoutEffect(() => {
    gate?.register(key);
  }, [gate, key]);
  return <ImageBackground fadeDuration={0} {...props} onLoadEnd={() => {
    gate?.report(key);
    props.onLoadEnd?.();
  }}>{children}</ImageBackground>;
}

export function AssetGate({ children, label = 'Loading…', cacheKey, showLoader = true, maskContent = false, fill = true }: {
  children: ReactNode;
  label?: string;
  cacheKey?: string;
  showLoader?: boolean;
  maskContent?: boolean;
  fill?: boolean;
}) {
  const fontManager = useContext(ChalkFontContext);
  const fontReady = useRef(false);
  const textureReady = useRef(getBlackboardTexture() != null);
  const [texture, setTexture] = useState(getBlackboardTexture);
  const [revealed, setRevealed] = useState(() => cacheKey != null && readyGateKeys.has(cacheKey));
  const revealedRef = useRef(cacheKey != null && readyGateKeys.has(cacheKey));
  const cacheKeyRef = useRef(cacheKey);
  cacheKeyRef.current = cacheKey;
  const registered = useRef(new Set<string>());
  const loaded = useRef(new Set<string>());
  const quiescence = useRef<ReturnType<typeof setTimeout> | null>(null);
  const registrationsSettled = useRef(false);

  fontReady.current = fontManager != null;

  const tryReveal = useCallback(() => {
    if (revealedRef.current) return;
    if (!fontReady.current) return;
    if (!textureReady.current) return;
    if (registered.current.size === 0) return;
    if (!registrationsSettled.current) return;
    for (const source of registered.current) {
      if (!loaded.current.has(source)) return;
    }
    revealedRef.current = true;
    if (cacheKeyRef.current) readyGateKeys.add(cacheKeyRef.current);
    setRevealed(true);
  }, []);

  const tracker = useMemo<GateTracker>(() => ({
    register: (key: string) => {
      if (revealedRef.current) return;
      if (registered.current.has(key)) return;
      registered.current.add(key);
      registrationsSettled.current = false;
      if (quiescence.current) clearTimeout(quiescence.current);
      quiescence.current = setTimeout(() => {
        registrationsSettled.current = true;
        tryReveal();
      }, QUIESCENCE_TIME);
    },
    report: (key: string) => {
      loaded.current.add(key);
      tryReveal();
    },
  }), [tryReveal]);

  useEffect(() => {
    tryReveal();
    const notifyTexture = () => {
      textureReady.current = true;
      setTexture(getBlackboardTexture());
      tryReveal();
    };
    const unsubscribe = subscribeBlackboardTexture(notifyTexture);
    if (getBlackboardTexture()) {
      textureReady.current = true;
      setTexture(getBlackboardTexture());
      tryReveal();
    }
    return () => {
      unsubscribe();
      if (quiescence.current) clearTimeout(quiescence.current);
    };
  }, [tryReveal]);

  useEffect(tryReveal);
  return <View style={fill ? styles.fill : styles.inlineGate}>
    <View style={[fill && styles.fill, maskContent && !revealed && styles.invisible]} pointerEvents={revealed ? 'auto' : 'none'}>
      <AssetGateVisibilityContext.Provider value={revealed}>
        <AssetGateContext.Provider value={tracker}>{children}</AssetGateContext.Provider>
      </AssetGateVisibilityContext.Provider>
    </View>
    {showLoader && !revealed ? <View style={[styles.overlay, !maskContent && !texture && styles.overlayFallback]}>
      {!maskContent && texture ? <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        <Fill><ImageShader image={texture} tx="repeat" ty="repeat" /></Fill>
      </Canvas> : null}
      <ActivityIndicator size="large" color={chalk.yellow} />
      <ChalkText style={styles.label}>{label}</ChalkText>
    </View> : null}
  </View>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  inlineGate: { position: 'relative' },
  invisible: { opacity: 0 },
  overlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: 'transparent', zIndex: 1000, elevation: 1000 },
  overlayFallback: { backgroundColor: chalk.background },
  label: { color: chalk.muted, fontSize: 16, fontStyle: 'italic' },
});
