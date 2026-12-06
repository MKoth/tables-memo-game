export function resolveChalkFontFamily(fontFamily: string | undefined): string {
  return fontFamily ?? 'Kalam';
}

export function resolveSystemFontFamily(platform: string): string {
  return platform === 'ios' ? 'Helvetica' : 'Roboto';
}
