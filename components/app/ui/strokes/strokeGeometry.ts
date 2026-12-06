import { chalkStrokePresets, type ChalkStrokeStyle } from './strokePresets';

type Point = { x: number; y: number };
type Shape = 'line' | 'roundedRect';

type StrokeGeometryOptions = {
  width: number;
  height: number;
  strokeWidth: number;
  radius: number;
  style: ChalkStrokeStyle;
  seed: number;
  shape: Shape;
};

const geometryCache = new Map<string, string>();

function seededRandom(seed: number) {
  let state = Math.abs(Math.trunc(seed)) % 2147483647;
  if (state === 0) state = 1;
  return () => {
    state = state * 16807 % 2147483647;
    return (state - 1) / 2147483646;
  };
}

function cacheKey(options: StrokeGeometryOptions): string {
  const { width, height, strokeWidth, radius, style, seed, shape } = options;
  return [width.toFixed(2), height.toFixed(2), strokeWidth, radius, style, seed, shape].join(':');
}

function pointsToPath(points: Point[], close = true): string {
  if (points.length < 2) return '';
  const initial = `M${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  const segments = points.slice(1).map(point => `L${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(' ');
  return `${initial} ${segments}${close ? ' Z' : ''}`;
}

function sampleSegment(start: Point, end: Point, count: number, displacement: (index: number, progress: number) => number): Point[] {
  return Array.from({ length: count + 1 }, (_, index) => {
    const progress = index / count;
    const amount = index === 0 || index === count ? 0 : displacement(index, progress);
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const distance = Math.hypot(dx, dy) || 1;
    return {
      x: start.x + dx * progress - dy / distance * amount,
      y: start.y + dy * progress + dx / distance * amount,
    };
  });
}

function sampleCorner(center: Point, radius: number, startAngle: number, endAngle: number, deviation: number, random: () => number): Point[] {
  const count = 6;
  return Array.from({ length: count + 1 }, (_, index) => {
    const progress = index / count;
    const angle = startAngle + (endAngle - startAngle) * progress;
    const edgeNoise = index === 0 || index === count ? 0 : (random() * 2 - 1) * deviation * 0.24;
    const localRadius = Math.max(0, radius + edgeNoise);
    return { x: center.x + Math.cos(angle) * localRadius, y: center.y + Math.sin(angle) * localRadius };
  });
}

function joinSegments(segments: Point[][]): Point[] {
  return segments.flatMap((segment, index) => index === 0 ? segment : segment.slice(1));
}

function makeRoundedRectCenterline(options: StrokeGeometryOptions): Point[] {
  const { width, height, radius, strokeWidth, style } = options;
  const preset = chalkStrokePresets[style];
  const random = seededRandom(options.seed);
  const scale = Math.min(1, Math.min(width, height) / 90);
  const deviation = preset.geometryDeviation * scale;
  const inset = strokeWidth / 2 + deviation;
  const left = inset;
  const top = inset;
  const right = width - inset;
  const bottom = height - inset;
  const maxRadius = Math.max(0, Math.min(right - left, bottom - top) / 2);
  const baseRadius = Math.max(0, Math.min(radius - strokeWidth / 2, maxRadius));
  const cornerRadius = () => Math.max(0, Math.min(maxRadius, baseRadius + (random() * 2 - 1) * preset.cornerVariation * scale));
  const topLeft = cornerRadius();
  const topRight = cornerRadius();
  const bottomRight = cornerRadius();
  const bottomLeft = cornerRadius();
  const sampleCount = Math.max(preset.irregularityFrequency, Math.ceil(Math.max(width, height) / 28));
  const jitter = () => (random() * 2 - 1) * deviation;
  const topEdge = sampleSegment({ x: left + topLeft, y: top }, { x: right - topRight, y: top }, sampleCount, jitter);
  const topRightCorner = sampleCorner({ x: right - topRight, y: top + topRight }, topRight, -Math.PI / 2, 0, deviation, random);
  const rightEdge = sampleSegment({ x: right, y: top + topRight }, { x: right, y: bottom - bottomRight }, sampleCount, jitter);
  const bottomRightCorner = sampleCorner({ x: right - bottomRight, y: bottom - bottomRight }, bottomRight, 0, Math.PI / 2, deviation, random);
  const bottomEdge = sampleSegment({ x: right - bottomRight, y: bottom }, { x: left + bottomLeft, y: bottom }, sampleCount, jitter);
  const bottomLeftCorner = sampleCorner({ x: left + bottomLeft, y: bottom - bottomLeft }, bottomLeft, Math.PI / 2, Math.PI, deviation, random);
  const leftEdge = sampleSegment({ x: left, y: bottom - bottomLeft }, { x: left, y: top + topLeft }, sampleCount, jitter);
  const topLeftCorner = sampleCorner({ x: left + topLeft, y: top + topLeft }, topLeft, Math.PI, Math.PI * 1.5, deviation, random);
  return joinSegments([topEdge, topRightCorner, rightEdge, bottomRightCorner, bottomEdge, bottomLeftCorner, leftEdge, topLeftCorner]).slice(0, -1);
}

function makeLineCenterline(options: StrokeGeometryOptions): Point[] {
  const { width, height, strokeWidth, style, seed } = options;
  const preset = chalkStrokePresets[style];
  const random = seededRandom(seed);
  const horizontal = width >= height;
  const extent = horizontal ? width : height;
  const crossExtent = horizontal ? height : width;
  const margin = Math.min(crossExtent / 2, strokeWidth / 2 + preset.geometryDeviation * 0.3);
  const count = Math.max(preset.irregularityFrequency + 2, Math.ceil(extent / 18));
  const deviation = Math.min(preset.geometryDeviation, Math.max(0, (crossExtent - strokeWidth) / 2));
  return Array.from({ length: count + 1 }, (_, index) => {
    const progress = index / count;
    const taper = Math.sin(Math.PI * progress);
    const wave = Math.sin(progress * Math.PI * 2.2 + seed % 7) * deviation * 0.32;
    const jitter = (random() * 2 - 1) * deviation * 0.45 * taper;
    const cross = crossExtent / 2 + wave + jitter;
    const along = margin + (extent - margin * 2) * progress;
    return horizontal ? { x: along, y: cross } : { x: cross, y: along };
  });
}

function buildClosedStroke(points: Point[], strokeWidth: number, widthVariation: number, random: () => number): string {
  const outer: Point[] = [];
  const inner: Point[] = [];
  points.forEach((point, index) => {
    const previous = points[(index - 1 + points.length) % points.length];
    const next = points[(index + 1) % points.length];
    const dx = next.x - previous.x;
    const dy = next.y - previous.y;
    const length = Math.hypot(dx, dy) || 1;
    const normal = { x: -dy / length, y: dx / length };
    const halfWidth = strokeWidth / 2 * (1 + (random() * 2 - 1) * widthVariation);
    outer.push({ x: point.x - normal.x * halfWidth, y: point.y - normal.y * halfWidth });
    inner.push({ x: point.x + normal.x * halfWidth, y: point.y + normal.y * halfWidth });
  });
  return `${pointsToPath(outer)} ${pointsToPath(inner.reverse())}`;
}

function buildOpenStroke(points: Point[], strokeWidth: number, widthVariation: number, random: () => number): string {
  const upper: Point[] = [];
  const lower: Point[] = [];
  points.forEach((point, index) => {
    const previous = points[Math.max(0, index - 1)];
    const next = points[Math.min(points.length - 1, index + 1)];
    const dx = next.x - previous.x;
    const dy = next.y - previous.y;
    const length = Math.hypot(dx, dy) || 1;
    const normal = { x: -dy / length, y: dx / length };
    const halfWidth = strokeWidth / 2 * (1 + (random() * 2 - 1) * widthVariation);
    upper.push({ x: point.x + normal.x * halfWidth, y: point.y + normal.y * halfWidth });
    lower.push({ x: point.x - normal.x * halfWidth, y: point.y - normal.y * halfWidth });
  });
  const end = points[points.length - 1];
  const start = points[0];
  const endTangent = Math.atan2(end.y - points[points.length - 2].y, end.x - points[points.length - 2].x);
  const startTangent = Math.atan2(points[1].y - start.y, points[1].x - start.x);
  const capCount = 5;
  const endCap = Array.from({ length: capCount + 1 }, (_, index) => {
    const angle = endTangent + Math.PI / 2 - Math.PI * index / capCount;
    const radius = strokeWidth / 2 * (1 + (random() * 2 - 1) * widthVariation);
    return { x: end.x + Math.cos(angle) * radius, y: end.y + Math.sin(angle) * radius };
  });
  const startCap = Array.from({ length: capCount + 1 }, (_, index) => {
    const angle = startTangent - Math.PI / 2 - Math.PI * index / capCount;
    const radius = strokeWidth / 2 * (1 + (random() * 2 - 1) * widthVariation);
    return { x: start.x + Math.cos(angle) * radius, y: start.y + Math.sin(angle) * radius };
  });
  return pointsToPath([...upper, ...endCap.slice(1), ...lower.reverse().slice(1), ...startCap.slice(1)]);
}

function generatePath(options: StrokeGeometryOptions): string {
  if (options.width <= 0 || options.height <= 0 || options.strokeWidth <= 0) return '';
  const preset = chalkStrokePresets[options.style];
  const random = seededRandom(options.seed + 13579);
  if (options.shape === 'line') {
    return buildOpenStroke(makeLineCenterline(options), options.strokeWidth, preset.strokeWidthVariation, random);
  }
  return buildClosedStroke(makeRoundedRectCenterline(options), options.strokeWidth, preset.strokeWidthVariation, random);
}

export function makeHandDrawnStrokePath(options: StrokeGeometryOptions): string {
  const key = cacheKey(options);
  const cached = geometryCache.get(key);
  if (cached != null) return cached;
  const path = generatePath(options);
  if (geometryCache.size > 128) geometryCache.delete(geometryCache.keys().next().value as string);
  geometryCache.set(key, path);
  return path;
}

export function hashStrokeSeed(value: string): number {
  let hash = 5381;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 33 + value.charCodeAt(index)) % 2147483647;
  }
  return hash;
}
