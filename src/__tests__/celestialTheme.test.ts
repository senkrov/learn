import { describe, expect, it } from 'vitest';
import {
  getLunarAtlas,
  renderLunarPixels,
} from '../components/ui/lunarSphere';
import {
  computeSurfaceDarknessFromMoon,
  formatRgbaToken,
  interpolateRgba,
  parseColorToken,
  sampleThemeToken,
} from '../engine/themeTransition';

describe('Single-button solar-eclipse theme transition & 3D lunar optics', () => {
  it('reconstructs exact light and dark CSS tokens at endpoints t = 0 and t = 1', () => {
    expect(sampleThemeToken('--bg', 0)).toBe('#FAF8F4');
    expect(sampleThemeToken('--bg', 1)).toBe('#121210');
    expect(sampleThemeToken('--fg', 0)).toBe('#181715');
    expect(sampleThemeToken('--fg', 1)).toBe('#ECEAE4');
    expect(sampleThemeToken('--accent-physics', 0)).toBe('#4F46E5');
    expect(sampleThemeToken('--accent-physics', 1)).toBe('#818CF8');
    expect(sampleThemeToken('--accent-math', 0)).toBe('#B45309');
    expect(sampleThemeToken('--accent-math', 1)).toBe('#F59E0B');
  });

  it('interpolates neutral surface tokens smoothly without out-of-range channels', () => {
    const light = parseColorToken('#FAF8F4');
    const dark = parseColorToken('#121210');
    const mid = interpolateRgba(light, dark, 0.5);

    expect(mid.r).toBeCloseTo((light.r + dark.r) * 0.5, 2);
    expect(mid.g).toBeCloseTo((light.g + dark.g) * 0.5, 2);
    expect(mid.b).toBeCloseTo((light.b + dark.b) * 0.5, 2);
    expect(formatRgbaToken(parseColorToken('rgba(24, 23, 21, 0.09)'))).toBe(
      'rgba(24, 23, 21, 0.09)'
    );
  });

  it('maps moon progress monotonically to surface darkness with steeper occultation near totality', () => {
    expect(computeSurfaceDarknessFromMoon(0)).toBe(0);
    expect(computeSurfaceDarknessFromMoon(1)).toBe(1);

    const earlyDrop = computeSurfaceDarknessFromMoon(0.25) - computeSurfaceDarknessFromMoon(0);
    const lateDrop = computeSurfaceDarknessFromMoon(0.85) - computeSurfaceDarknessFromMoon(0.6);
    expect(lateDrop).toBeGreaterThan(earlyDrop * 1.8);

    let prev = 0;
    for (let i = 1; i <= 40; i += 1) {
      const cur = computeSurfaceDarknessFromMoon(i / 40);
      expect(cur).toBeGreaterThanOrEqual(prev);
      prev = cur;
    }
  });

  it('shades 3D cratered lunar sphere with bright right-hemisphere sunlight and dark earthshine at totality', () => {
    const atlas = getLunarAtlas();
    expect(atlas.albedo.length).toBeGreaterThan(1000);

    const size = 40;
    const daylightBuf = new Uint8ClampedArray(size * size * 4);
    const totalityBuf = new Uint8ClampedArray(size * size * 4);

    renderLunarPixels(daylightBuf, size, 0, 0, 0);
    renderLunarPixels(totalityBuf, size, 1, 0, 0);

    const lumAt = (buf: Uint8ClampedArray, x: number, y: number) => {
      const idx = (y * size + x) * 4;
      return 0.299 * buf[idx] + 0.587 * buf[idx + 1] + 0.114 * buf[idx + 2];
    };

    expect(daylightBuf[3]).toBe(0);
    expect(daylightBuf[(20 * size + 20) * 4 + 3]).toBe(255);

    const dayLeft = lumAt(daylightBuf, 8, 20);
    const dayRight = lumAt(daylightBuf, 31, 20);
    expect(dayLeft).toBeLessThan(36);
    expect(dayRight).toBeGreaterThan(dayLeft + 75);

    const totalityCenter = lumAt(totalityBuf, 20, 20);
    expect(totalityCenter).toBeLessThan(32);
    expect(totalityCenter).toBeGreaterThan(3);
  });
});
