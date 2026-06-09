import {
  oklchToHex,
  hexToOklch,
  contrastRatio,
  accessibleForeground,
} from '../../design-system-v2/tokens/colorScience';

describe('Design System Tokens — Color Science', () => {
  describe('oklchToHex & hexToOklch', () => {
    it('should convert oklch to hex and back', () => {
      // White in OKLCH: L=1, C=0, H=0
      const whiteHex = oklchToHex({ l: 1, c: 0, h: 0 });
      expect(whiteHex.toLowerCase()).toBe('#ffffff');

      // Black in OKLCH: L=0, C=0, H=0
      const blackHex = oklchToHex({ l: 0, c: 0, h: 0 });
      expect(blackHex.toLowerCase()).toBe('#000000');
    });

    it('should parse hex to oklch', () => {
      const oklch = hexToOklch('#ffffff');
      expect(oklch.l).toBeCloseTo(1, 1);
      expect(oklch.c).toBeCloseTo(0, 1);
    });
  });

  describe('contrastRatio & accessibleForeground', () => {
    it('should calculate contrast ratio correctly', () => {
      // White vs Black should be 21
      const ratio = contrastRatio(hexToOklch('#ffffff'), hexToOklch('#000000'));
      expect(ratio).toBeCloseTo(21, 0);

      // White vs White should be 1
      const ratioSelf = contrastRatio(hexToOklch('#ffffff'), hexToOklch('#ffffff'));
      expect(ratioSelf).toBeCloseTo(1, 0);
    });

    it('should return accessible foreground color', () => {
      // For white background, foreground should be dark
      const fgForWhite = accessibleForeground(hexToOklch('#ffffff'));
      expect(fgForWhite.l).toBeCloseTo(0.15, 1);

      // For black background, foreground should be light
      const fgForBlack = accessibleForeground(hexToOklch('#000000'));
      expect(fgForBlack.l).toBeCloseTo(0.95, 1);
    });
  });
});
