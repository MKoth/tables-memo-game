import { paperFonts, paperInk, paperInkColors, paperTextSizeIncrease, pickPaperInkColor } from '../paperTheme';

describe('paper ink palette', () => {
  it('contains the configured dark ink colors', () => {
    expect(paperInkColors).toEqual(Object.values(paperInk));
    expect(paperInk).toEqual({
      midnightBlue: '#243B63',
      royalBlue: '#31558A',
      blueBlack: '#252F40',
      deepViolet: '#49345F',
      plumInk: '#58364D',
      forestGreen: '#344D3D',
      darkBrown: '#514034',
      softBlack: '#292A2C',
    });
    expect(paperInkColors).toHaveLength(8);
  });

  it('randomly selects a color from the palette', () => {
    const random = jest.spyOn(Math, 'random').mockReturnValue(0.5);
    expect(pickPaperInkColor()).toBe('#58364D');
    random.mockRestore();
  });
});

describe('paper fonts', () => {
  it('uses Caveat for short notes and Patrick Hand for longer copy', () => {
    expect(paperFonts).toEqual({ shortNote: 'Caveat', readable: 'Patrick Hand' });
  });

  it('increases all paper text by four points', () => {
    expect(paperTextSizeIncrease).toBe(4);
  });
});
