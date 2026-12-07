import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { HandDrawnStroke } from './strokes/HandDrawnStroke';

export function PaperOutline({ color, radius, strokeWidth, opacity = 1, seed }: {
  color: string;
  radius: number;
  strokeWidth: number;
  opacity?: number;
  seed?: string | number;
}) {
  return <HandDrawnStroke
    style={StyleSheet.absoluteFill as StyleProp<ViewStyle>}
    shape="roundedRect"
    color={color}
    radius={radius}
    strokeWidth={strokeWidth}
    opacity={opacity}
    material="paperInk"
    styleType="chalkSketch"
    seed={seed}
  />;
}
