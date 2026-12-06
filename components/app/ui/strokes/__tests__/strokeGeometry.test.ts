import { makeHandDrawnStrokePath } from '../strokeGeometry';

const baseStroke = {
  width: 240,
  height: 64,
  strokeWidth: 2,
  radius: 16,
  shape: 'roundedRect' as const,
  style: 'chalkClean' as const,
  seed: 1234,
};

describe('makeHandDrawnStrokePath', () => {
  it('returns stable geometry for identical inputs', () => {
    expect(makeHandDrawnStrokePath(baseStroke)).toBe(makeHandDrawnStrokePath(baseStroke));
  });

  it('keeps element geometry stable for a given seed and varies between seeds', () => {
    const first = makeHandDrawnStrokePath(baseStroke);
    const second = makeHandDrawnStrokePath({ ...baseStroke, seed: 4321 });
    expect(first).not.toBe(second);
  });

  it('creates separately tuned clean and sketch geometry', () => {
    const clean = makeHandDrawnStrokePath(baseStroke);
    const sketch = makeHandDrawnStrokePath({ ...baseStroke, style: 'chalkSketch' });
    expect(clean).not.toBe(sketch);
  });

  it('creates an irregular open path for line strokes', () => {
    const line = makeHandDrawnStrokePath({ ...baseStroke, shape: 'line', height: 4, radius: 0 });
    expect(line.startsWith('M')).toBe(true);
    expect(line.endsWith('Z')).toBe(true);
  });
});
