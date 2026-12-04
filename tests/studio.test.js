import { it, expect } from 'vitest';
import { createStudioFloor } from '../src/studio.js';
it('bakes the grid and glow into one opaque, fog-aware floor for transmission', () => {
  const floor = createStudioFloor();
  expect(floor.material.transparent).toBe(false);
  expect(floor.material.fog).toBe(true);
  const shader = { uniforms: {}, vertexShader: '#include <worldpos_vertex>', fragmentShader: '#include <color_fragment>\n#include <fog_fragment>' };
  floor.material.onBeforeCompile(shader);
  expect(shader.vertexShader).toContain('studioPosition =');
  expect(shader.fragmentShader).toContain('fwidth(ground)');
  expect(shader.fragmentShader).toContain('glowInk');
  expect(shader.fragmentShader).toContain('#include <fog_fragment>');
});
