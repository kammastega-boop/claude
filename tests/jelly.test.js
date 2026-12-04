import { describe, it, expect } from 'vitest';
import { Spring, volumeScale, deformPoint, createJelly } from '../src/jelly.js';
describe('jelly physics', () => {
  it('settles at its target', () => {
    const s = new Spring(); s.target = 2;
    for (let i = 0; i < 1200; i++) s.step(1 / 120);
    expect(s.value).toBeCloseTo(2, 5);
  });
  it('overshoots then decays', () => {
    const s = new Spring(); s.target = 1;
    let peak = 0;
    for (let i = 0; i < 120; i++) peak = Math.max(peak, s.step(1 / 120));
    expect(peak).toBeGreaterThan(1.2);
    for (let i = 0; i < 1000; i++) s.step(1 / 120);
    expect(Math.abs(s.value - 1)).toBeLessThan(0.001);
  });
  it('stays finite across huge or invalid time steps', () => {
    const s = new Spring(); s.impulse(40);
    for (const dt of [1e9, Infinity, NaN, -1, 1e10]) {
      s.step(dt); expect(Number.isFinite(s.value)).toBe(true);
      expect(Math.abs(s.value)).toBeLessThan(10);
    }
  });
  it('preserves the squash/stretch volume scale', () => {
    for (const value of [-2, -0.3, 0, 0.4, 4]) {
      const s = volumeScale(value); expect(s.x * s.y * s.z).toBeCloseTo(1, 10);
    }
  });
  it('keeps the feet fixed under lean and twist, and on the ground under squash', () => {
    expect(deformPoint([3, 0, 2], { leanX: 3, leanZ: 2, twist: 1 })).toEqual([3, 0, 2]);
    expect(deformPoint([3, 0, 2], { squash: -0.2 })[1]).toBe(0);
  });
  it('preserves volume in the applied squash deformation', () => {
    const h = 0.001, p = [1, 4, 1], state = { squash: -0.3 };
    const origin = deformPoint(p, state);
    const axes = p.map((_, i) => {
      const q = [...p]; q[i] += h;
      return deformPoint(q, state).map((v, j) => (v - origin[j]) / h);
    });
    expect(axes[0][0] * axes[1][1] * axes[2][2]).toBeCloseTo(1, 6);
  });
  it('pokes, pulls and releases every spring', () => {
    const jelly = createJelly(); jelly.poke(); jelly.step(0.05);
    expect(jelly.springs.leanX.value).not.toBe(0);
    jelly.springs.leanX.target = 2; jelly.release();
    expect(Object.values(jelly.springs).every(s => s.target === 0)).toBe(true);
  });
});
