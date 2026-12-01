import { computeLetterLayout } from '../../../../../core/layout/exerciseLayout';

export function computeMergeOrbDiameter(
  wordLength: number,
  zoneWidth: number,
  zoneHeight: number,
): number {
  const letterLayout = computeLetterLayout(
    { x: 0, y: 0, w: zoneWidth, h: zoneHeight },
    wordLength,
  );
  const gap = letterLayout.diameter * 0.26;
  const naturalWidth =
    wordLength > 0
      ? wordLength * letterLayout.diameter + (wordLength - 1) * gap
      : letterLayout.diameter * 1.4;
  return Math.min(naturalWidth, zoneWidth * 0.45, zoneHeight * 0.65, 90 * 2.0);
}
