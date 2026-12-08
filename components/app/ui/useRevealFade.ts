import { useLayoutEffect } from 'react';
import { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

export function useRevealFade(visible: boolean, trigger: number, delay = 0, duration = 220) {
  const opacity = useSharedValue(0);

  useLayoutEffect(() => {
    opacity.value = 0;
    if (visible) opacity.value = withDelay(delay, withTiming(1, { duration }));
  }, [delay, duration, opacity, trigger, visible]);

  return useAnimatedStyle(() => ({ opacity: opacity.value }));
}
