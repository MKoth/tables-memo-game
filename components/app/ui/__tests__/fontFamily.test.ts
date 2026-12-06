import { resolveChalkFontFamily, resolveSystemFontFamily } from '../fontFamily';

describe('resolveChalkFontFamily', () => {
  it('uses Kalam when no chalk font is specified', () => {
    expect(resolveChalkFontFamily(undefined)).toBe('Kalam');
  });

  it('uses a concrete iOS system font while Kalam loads', () => {
    expect(resolveSystemFontFamily('ios')).toBe('Helvetica');
  });

  it('preserves a requested font family', () => {
    expect(resolveChalkFontFamily('Avenir')).toBe('Avenir');
  });
});
