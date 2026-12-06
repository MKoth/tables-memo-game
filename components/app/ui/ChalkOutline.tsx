import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { HandDrawnStroke } from './strokes/HandDrawnStroke';
import type { ChalkStrokeStyle } from './strokes/strokePresets';

type ChalkOutlineProps = {
  color: string;
  radius: number;
  strokeWidth: number;
  opacity?: number;
  styleType?: ChalkStrokeStyle;
  seed?: string | number;
};

export function ChalkOutline({ color, radius, strokeWidth, opacity = 1, styleType = 'chalkClean', seed }: ChalkOutlineProps) {
  return <HandDrawnStroke
    style={StyleSheet.absoluteFill as StyleProp<ViewStyle>}
    shape="roundedRect"
    color={color}
    radius={radius}
    strokeWidth={strokeWidth}
    opacity={opacity}
    styleType={styleType}
    seed={seed}
  />;
}
