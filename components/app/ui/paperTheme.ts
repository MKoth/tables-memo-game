export const paperFonts = {
  shortNote: 'Caveat',
  readable: 'Patrick Hand',
} as const;

export const paperTextSizeIncrease = 4;

export const paperInk = {
  midnightBlue: '#243B63',
  royalBlue: '#31558A',
  blueBlack: '#252F40',
  deepViolet: '#49345F',
  plumInk: '#58364D',
  forestGreen: '#344D3D',
  darkBrown: '#514034',
  softBlack: '#292A2C',
} as const;

export const paperInkColors = Object.values(paperInk) as (typeof paperInk)[keyof typeof paperInk][];

export type PaperInkColor = (typeof paperInkColors)[number];

export function pickPaperInkColor(): PaperInkColor {
  return paperInkColors[Math.floor(Math.random() * paperInkColors.length)];
}
