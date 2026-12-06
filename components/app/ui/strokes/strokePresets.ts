export type ChalkStrokeStyle = 'chalkClean' | 'chalkSketch';

export type ChalkStrokePreset = {
  geometryDeviation: number;
  strokeWidthVariation: number;
  cornerVariation: number;
  opacityVariation: number;
  irregularityFrequency: number;
  grainIntensity: number;
  grainScale: number;
  roughness: number;
  edgeIrregularity: number;
  rightWash: number;
  endWash: number;
};

export const chalkStrokePresets: Record<ChalkStrokeStyle, ChalkStrokePreset> = {
  chalkClean: {
    geometryDeviation: 1.1,
    strokeWidthVariation: 0.08,
    cornerVariation: 2,
    opacityVariation: 0.05,
    irregularityFrequency: 5,
    grainIntensity: 0.35,
    grainScale: 0.42,
    roughness: 0.36,
    edgeIrregularity: 0.12,
    rightWash: 0.2,
    endWash: 0.24,
  },
  chalkSketch: {
    geometryDeviation: 2.6,
    strokeWidthVariation: 0.24,
    cornerVariation: 4,
    opacityVariation: 0.14,
    irregularityFrequency: 12,
    grainIntensity: 0.7,
    grainScale: 0.42,
    roughness: 0.62,
    edgeIrregularity: 0.3,
    rightWash: 0.34,
    endWash: 0.4,
  },
};
