import type { SkImage } from '@shopify/react-native-skia';

let cached: SkImage | null = null;
const listeners = new Set<() => void>();

export function getBlackboardTexture(): SkImage | null {
  return cached;
}

export function setBlackboardTexture(image: SkImage) {
  if (cached) return;
  cached = image;
  listeners.forEach(notify => notify());
}

export function subscribeBlackboardTexture(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}
