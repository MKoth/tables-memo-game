export const SWAMP_LILY_SKSL = `
uniform float x;
uniform float y;
uniform float size;
uniform float flowerScale;
uniform float petalThickness;
uniform float ringRotation1;
uniform float ringRotation2;
uniform float ringRotation3;
uniform float centerScale;
uniform float centerBulge;
uniform float centerRotation;
uniform float3 flowerTint;
uniform float flashActive;
uniform float3 flashColor;
uniform float3 flashCrestColor;
uniform float flashWave;
uniform float flashBaseStrength;
uniform float flashWaveStrength;
uniform float flashWaveRadiusPeriods;
uniform float flashBrightnessBoost;
uniform shader ringTexture1;
uniform shader ringTexture2;
uniform shader ringTexture3;
uniform shader centerTexture;

half4 tintFlower(half4 color) {
  return half4(color.rgb * half3(flowerTint), color.a);
}

half4 over(half4 under, half4 overColor) {
  return overColor + under * (1.0 - overColor.a);
}

half4 sampleFlower1(float2 fragCoord, float scale) {
  float2 uv = (fragCoord - float2(x, y)) / size;
  float2 centeredUv = uv - 0.5;
  float radialWeight = smoothstep(0.0, 0.5, length(centeredUv));
  float animatedScale = mix(1.0, flowerScale / 0.7, radialWeight);
  float2 delta = centeredUv / (scale * animatedScale);
  float cosine = cos(ringRotation1);
  float sine = sin(ringRotation1);
  delta = float2(delta.x * cosine - delta.y * sine, delta.x * sine + delta.y * cosine);
  float radius = length(delta);
  float effectiveThickness = mix(1.0, petalThickness, radialWeight);
  float sourceRadius = 0.45 + (radius - 0.45) / effectiveThickness;
  float2 direction = radius > 0.0001 ? delta / radius : float2(0.0);
  float2 sourceUv = 0.5 + direction * sourceRadius;
  if (sourceUv.x < 0.0 || sourceUv.x > 1.0 || sourceUv.y < 0.0 || sourceUv.y > 1.0) {
    return half4(0.0);
  }
  float2 sampleCoord = float2(x, y) + sourceUv * size;
  return tintFlower(ringTexture1.eval(sampleCoord));
}

half4 sampleFlower2(float2 fragCoord, float scale) {
  float2 uv = (fragCoord - float2(x, y)) / size;
  float2 centeredUv = uv - 0.5;
  float radialWeight = smoothstep(0.0, 0.5, length(centeredUv));
  float animatedScale = mix(1.0, flowerScale / 0.7, radialWeight);
  float2 delta = centeredUv / (scale * animatedScale);
  float cosine = cos(ringRotation2);
  float sine = sin(ringRotation2);
  delta = float2(delta.x * cosine - delta.y * sine, delta.x * sine + delta.y * cosine);
  float radius = length(delta);
  float effectiveThickness = mix(1.0, petalThickness, radialWeight);
  float sourceRadius = 0.45 + (radius - 0.45) / effectiveThickness;
  float2 direction = radius > 0.0001 ? delta / radius : float2(0.0);
  float2 sourceUv = 0.5 + direction * sourceRadius;
  if (sourceUv.x < 0.0 || sourceUv.x > 1.0 || sourceUv.y < 0.0 || sourceUv.y > 1.0) {
    return half4(0.0);
  }
  float2 sampleCoord = float2(x, y) + sourceUv * size;
  return tintFlower(ringTexture2.eval(sampleCoord));
}

half4 sampleFlower3(float2 fragCoord, float scale) {
  float2 uv = (fragCoord - float2(x, y)) / size;
  float2 centeredUv = uv - 0.5;
  float radialWeight = smoothstep(0.0, 0.5, length(centeredUv));
  float animatedScale = mix(1.0, flowerScale / 0.7, radialWeight);
  float2 delta = centeredUv / (scale * animatedScale);
  float cosine = cos(ringRotation3);
  float sine = sin(ringRotation3);
  delta = float2(delta.x * cosine - delta.y * sine, delta.x * sine + delta.y * cosine);
  float radius = length(delta);
  float effectiveThickness = mix(1.0, petalThickness, radialWeight);
  float sourceRadius = 0.45 + (radius - 0.45) / effectiveThickness;
  float2 direction = radius > 0.0001 ? delta / radius : float2(0.0);
  float2 sourceUv = 0.5 + direction * sourceRadius;
  if (sourceUv.x < 0.0 || sourceUv.x > 1.0 || sourceUv.y < 0.0 || sourceUv.y > 1.0) {
    return half4(0.0);
  }
  float2 sampleCoord = float2(x, y) + sourceUv * size;
  return tintFlower(ringTexture3.eval(sampleCoord));
}

half4 sampleCenter(float2 fragCoord) {
  float2 uv = (fragCoord - float2(x, y)) / size;
  float2 delta = uv - 0.5;
  float cosine = cos(centerRotation);
  float sine = sin(centerRotation);
  delta = float2(delta.x * cosine - delta.y * sine, delta.x * sine + delta.y * cosine);
  delta /= centerScale;
  float radius = length(delta);
  float normalizedRadius = clamp(radius / 0.5, 0.0, 1.0);
  float puffScale = normalizedRadius > 0.0001 ? pow(normalizedRadius, centerBulge) : 0.0;
  float2 direction = radius > 0.0001 ? delta / radius : float2(0.0);
  float2 centeredUv = 0.5 + direction * radius * puffScale;
  if (centeredUv.x < 0.0 || centeredUv.x > 1.0 || centeredUv.y < 0.0 || centeredUv.y > 1.0) {
    return half4(0.0);
  }
  float2 sampleCoord = float2(x, y) + centeredUv * size;
  return tintFlower(centerTexture.eval(sampleCoord));
}

half4 main(float2 fragCoord) {
  half4 color = half4(0.0);
  color = over(color, sampleFlower1(fragCoord, 0.78));
  color = over(color, sampleFlower2(fragCoord, 0.9));
  color = over(color, sampleFlower3(fragCoord, 1.0));
  color = over(color, sampleCenter(fragCoord));

  if (flashActive > 0.5) {
    float2 lilyCenter = float2(x, y) + float2(size, size) * 0.5;
    float lilyHalf = size * 0.5;
    float r = lilyHalf > 0.0 ? length(fragCoord - lilyCenter) / lilyHalf : 0.0;
    half lum = max(max(color.r, color.g), color.b);
    half3 baseShade = half3(flashColor) * lum * flashBrightnessBoost;
    color.rgb = mix(color.rgb, baseShade, half(flashBaseStrength));
    float rNorm = min(r, 1.0);
    float wave = 0.5 + 0.5 * cos(6.2831853 * (flashWave - rNorm * flashWaveRadiusPeriods));
    half3 crest = half3(flashCrestColor) * lum * flashBrightnessBoost;
    color.rgb = mix(color.rgb, crest, half(wave * flashWaveStrength));
  }
  return color;
}
`;
