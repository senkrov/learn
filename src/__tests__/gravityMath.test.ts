import { describe, expect, it } from 'vitest';
import {
  DROP_OBJECTS,
  G,
  fallStateAt,
  impactSpeed,
  mpsToMph,
  timeToFall,
  vacuumDistance,
  vacuumSpeed,
} from '../lessons/gravity-and-falling/gravityMath';

describe('gravityMath', () => {
  it('computes clean vacuum mental-math speeds and distances', () => {
    expect(vacuumSpeed(0)).toBe(0);
    expect(vacuumSpeed(1)).toBe(10);
    expect(vacuumSpeed(2)).toBe(20);
    expect(vacuumSpeed(3)).toBe(30);

    expect(vacuumDistance(1)).toBe(5);
    expect(vacuumDistance(2)).toBe(20);
    expect(vacuumDistance(3)).toBe(45);
  });

  it('drops heavy and light objects identically in a vacuum', () => {
    const tSteel = timeToFall(45, false, DROP_OBJECTS.steel.terminalSpeed);
    const tFeather = timeToFall(45, false, DROP_OBJECTS.feather.terminalSpeed);
    expect(tSteel).toBeCloseTo(3, 6);
    expect(tFeather).toBeCloseTo(3, 6);
    expect(impactSpeed(45, false, DROP_OBJECTS.steel.terminalSpeed)).toBeCloseTo(30, 5);
    expect(impactSpeed(45, false, DROP_OBJECTS.feather.terminalSpeed)).toBeCloseTo(30, 5);
  });

  it('caps speed at terminal speed when air is on', () => {
    const featherAt5s = fallStateAt(80, 5, true, DROP_OBJECTS.feather.terminalSpeed);
    expect(featherAt5s.speed).toBeLessThanOrEqual(DROP_OBJECTS.feather.terminalSpeed + 1e-6);
    expect(featherAt5s.speed).toBeGreaterThan(DROP_OBJECTS.feather.terminalSpeed * 0.99);
    expect(featherAt5s.dragRatio).toBeGreaterThan(0.98);

    const chuteImpact = impactSpeed(80, true, DROP_OBJECTS.parachute.terminalSpeed);
    expect(chuteImpact).toBeCloseTo(DROP_OBJECTS.parachute.terminalSpeed, 2);
  });

  it('handles large drops without numerical overflow', () => {
    const t = timeToFall(200, true, DROP_OBJECTS.feather.terminalSpeed);
    expect(Number.isFinite(t)).toBe(true);
    expect(t).toBeGreaterThan(100);
    const s = fallStateAt(200, t, true, DROP_OBJECTS.feather.terminalSpeed);
    expect(s.landed).toBe(true);
    expect(s.heightLeft).toBeCloseTo(0, 4);
  });

  it('converts m/s to mph accurately', () => {
    expect(mpsToMph(10)).toBeCloseTo(22.37, 1);
    expect(G).toBe(10);
  });
});

