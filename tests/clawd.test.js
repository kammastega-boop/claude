import { it, expect } from 'vitest';
import { SHAPE, createClawd } from '../src/clawd.js';
it('has one body, two arms, eight legs, and two vertical eyes', () => {
  for (const [kind, count] of [['body', 1], ['arm', 2], ['leg', 8], ['eye', 2]])
    expect(SHAPE.filter(p => p.kind === kind)).toHaveLength(count);
  const body = SHAPE.find(p => p.kind === 'body');
  SHAPE.filter(p => p.kind === 'eye').forEach(p => {
    expect(p.size[1]).toBeGreaterThan(p.size[0]);
    expect(p.at[1]).toBeGreaterThan(body.at[1]);
  });
});
it('stands at y=0 with a symmetric silhouette and paired legs', () => {
  expect(Math.min(...SHAPE.map(p => p.at[1] - p.size[1] / 2))).toBe(0);
  SHAPE.forEach(p => expect(SHAPE.some(q => q.kind === p.kind &&
    q.at[0] === -p.at[0] && q.at[1] === p.at[1] && q.at[2] === p.at[2])).toBe(true));
  const legs = SHAPE.filter(p => p.kind === 'leg');
  const xs = [...new Set(legs.map(p => p.at[0]))].sort((a, b) => a - b);
  expect(xs).toHaveLength(4);
  expect(xs[2] - xs[1] - 0.83).toBeGreaterThan(xs[1] - xs[0] - 0.83);
  expect(new Set(legs.map(p => p.at[2])).size).toBe(2);
});
it('merges all jelly boxes into one mesh whose rounded feet touch the floor', () => {
  const { body } = createClawd(); body.geometry.computeBoundingBox();
  expect(body.geometry.boundingBox.min.y).toBeCloseTo(0, 5);
  expect(body.material.transmission).toBe(1);
});
it('keeps shader preprocessor directives on their own lines', () => {
  const { body } = createClawd();
  const shader = { uniforms: {}, vertexShader: '#define STANDARD\n#include <beginnormal_vertex>\n#include <begin_vertex>' };
  body.material.onBeforeCompile(shader);
  expect(shader.vertexShader).toContain('\n#define STANDARD');
  expect(shader.vertexShader).toContain('jellyWarp(position)');
  expect(shader.uniforms.jelly).toBeDefined();
});
