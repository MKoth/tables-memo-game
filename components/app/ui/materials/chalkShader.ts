import { Skia } from '@shopify/react-native-skia';

export const chalkEffect = Skia.RuntimeEffect.Make(`
uniform float4 chalkColor;
uniform float opacity;
uniform float grainIntensity;
uniform float grainScale;
uniform float roughness;
uniform float variation;

float hash(float2 point) {
  return fract(sin(dot(point, float2(127.1, 311.7))) * 43758.5453);
}

float noise(float2 point) {
  float2 cell = floor(point);
  float2 fraction = fract(point);
  fraction = fraction * fraction * (3.0 - 2.0 * fraction);
  float lower = mix(hash(cell), hash(cell + float2(1.0, 0.0)), fraction.x);
  float upper = mix(hash(cell + float2(0.0, 1.0)), hash(cell + float2(1.0, 1.0)), fraction.x);
  return mix(lower, upper, fraction.y);
}

half4 main(float2 point) {
  float fine = noise(point * grainScale);
  float medium = noise(point * grainScale * 0.28);
  float coarse = noise(point * grainScale * 0.07);
  float grain = (fine * 0.55 + medium * 0.3 + coarse * 0.15) - 0.5;
  float brightness = clamp(0.95 + grain * roughness + (fine - 0.5) * grainIntensity * 0.28, 0.4, 1.4);
  float coverage = clamp(0.76 + grain * grainIntensity + (coarse - 0.5) * variation, 0.2, 1.0);
  float alpha = opacity * coverage;
  return half4(chalkColor.rgb * brightness, chalkColor.a * alpha);
}`);

export const paperInkEffect = Skia.RuntimeEffect.Make(`
uniform float4 chalkColor;
uniform float opacity;
uniform float grainIntensity;
uniform float grainScale;
uniform float roughness;
uniform float variation;

float hash(float2 point) {
  return fract(sin(dot(point, float2(127.1, 311.7))) * 43758.5453);
}

float noise(float2 point) {
  float2 cell = floor(point);
  float2 fraction = fract(point);
  fraction = fraction * fraction * (3.0 - 2.0 * fraction);
  float lower = mix(hash(cell), hash(cell + float2(1.0, 0.0)), fraction.x);
  float upper = mix(hash(cell + float2(0.0, 1.0)), hash(cell + float2(1.0, 1.0)), fraction.x);
  return mix(lower, upper, fraction.y);
}

half4 main(float2 point) {
  float texture = noise(point * grainScale);
  float pigment = (texture - 0.5) * (grainIntensity * 0.025 + variation * 0.04);
  float inkCoverage = clamp(0.97 + pigment, 0.94, 1.0);
  float inkTone = clamp(1.0 + pigment * roughness, 0.96, 1.04);
  return half4(chalkColor.rgb * inkTone, chalkColor.a * opacity * inkCoverage);
}`);

export const chalkStrokeEffect = Skia.RuntimeEffect.Make(`
uniform float4 chalkColor;
uniform float opacity;
uniform float grainIntensity;
uniform float grainScale;
uniform float roughness;
uniform float edgeIrregularity;
uniform float opacityVariation;
uniform float2 size;
uniform float2 washAxis;
uniform float rightWash;
uniform float endWash;

float hash(float2 point) {
  return fract(sin(dot(point, float2(127.1, 311.7))) * 43758.5453);
}

float noise(float2 point) {
  float2 cell = floor(point);
  float2 fraction = fract(point);
  fraction = fraction * fraction * (3.0 - 2.0 * fraction);
  float lower = mix(hash(cell), hash(cell + float2(1.0, 0.0)), fraction.x);
  float upper = mix(hash(cell + float2(0.0, 1.0)), hash(cell + float2(1.0, 1.0)), fraction.x);
  return mix(lower, upper, fraction.y);
}

half4 main(float2 point) {
  float fine = noise(point * grainScale);
  float broad = noise(point * grainScale * 0.18);
  float grain = (fine - 0.5) * grainIntensity;
  float pigment = (broad - 0.5) * (opacityVariation + edgeIrregularity * 0.15);
  float extent = max(dot(size, abs(washAxis)), 1.0);
  float along = clamp(dot(point, washAxis) / extent, 0.0, 1.0);
  float rightFade = smoothstep(0.48, 1.0, along) * rightWash;
  float endFade = smoothstep(0.84, 1.0, along) * endWash;
  float wash = 1.0 - clamp(max(rightFade, endFade), 0.0, 0.72);
  float coverage = clamp((0.91 + grain + pigment) * wash, 0.22, 1.0);
  float brightness = clamp(0.96 + grain * roughness, 0.65, 1.2);
  return half4(chalkColor.rgb * brightness, chalkColor.a * opacity * coverage);
}`);

export const paperInkStrokeEffect = Skia.RuntimeEffect.Make(`
uniform float4 chalkColor;
uniform float opacity;
uniform float grainIntensity;
uniform float grainScale;
uniform float roughness;
uniform float edgeIrregularity;
uniform float opacityVariation;
uniform float2 size;
uniform float2 washAxis;
uniform float rightWash;
uniform float endWash;

float hash(float2 point) {
  return fract(sin(dot(point, float2(127.1, 311.7))) * 43758.5453);
}

float noise(float2 point) {
  float2 cell = floor(point);
  float2 fraction = fract(point);
  fraction = fraction * fraction * (3.0 - 2.0 * fraction);
  float lower = mix(hash(cell), hash(cell + float2(1.0, 0.0)), fraction.x);
  float upper = mix(hash(cell + float2(0.0, 1.0)), hash(cell + float2(1.0, 1.0)), fraction.x);
  return mix(lower, upper, fraction.y);
}

half4 main(float2 point) {
  float fine = noise(point * grainScale);
  float broad = noise(point * grainScale * 0.18);
  float pigmentVariation = (broad - 0.5) * opacityVariation * 0.35;
  float grain = (fine - 0.5) * grainIntensity * 0.08;
  float inkCoverage = clamp(0.96 + pigmentVariation + grain, 0.82, 1.0);
  float inkTone = clamp(0.99 + grain * roughness, 0.9, 1.05);
  return half4(chalkColor.rgb * inkTone, chalkColor.a * opacity * inkCoverage);
}`);

export function chalkColorUniform(color: string): number[] {
  const hex = color.replace('#', '');
  const normalized = hex.length === 3 ? hex.split('').map(char => char + char).join('') : hex;
  return [0, 2, 4].map(index => Number.parseInt(normalized.slice(index, index + 2), 16) / 255).concat(1);
}
