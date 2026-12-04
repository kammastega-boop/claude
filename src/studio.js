import * as THREE from 'three';

export function createStudioFloor() {
  // Grid and glow must be opaque: three.js omits transparent objects from
  // its transmission buffer. Baking them into the floor lets the jelly refract both.
  const material = new THREE.MeshBasicMaterial({ color: '#f5eee3', toneMapped: false });
  material.onBeforeCompile = shader => {
    shader.uniforms.gridInk = { value: new THREE.Color('#b8a18a') };
    shader.uniforms.contactInk = { value: new THREE.Color('#6c4931') };
    shader.uniforms.glowInk = { value: new THREE.Color('#f08c38') };
    shader.vertexShader = 'varying vec3 studioPosition;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <worldpos_vertex>',
      '#include <worldpos_vertex>\nstudioPosition = (modelMatrix * vec4(position, 1.0)).xyz;');
    shader.fragmentShader = 'varying vec3 studioPosition;\nuniform vec3 gridInk;\nuniform vec3 glowInk;\nuniform vec3 contactInk;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec2 ground = studioPosition.xz;
      float glow = exp(-dot((ground - vec2(1.2, -0.8)) / vec2(8., 5.5), (ground - vec2(1.2, -0.8)) / vec2(8., 5.5)) * 1.8);
      diffuseColor.rgb = mix(diffuseColor.rgb, glowInk, glow * 0.55);
      vec2 cells = abs(fract(ground - 0.5) - 0.5);
      vec2 aa = max(fwidth(ground), vec2(0.0001));
      vec2 lines = 1.0 - smoothstep(vec2(0.018) - aa, vec2(0.018) + aa, cells);
      float grid = max(lines.x, lines.y);
      float contact = 0.;
      for (int i = 0; i < 4; i++) {
        float footX = i == 0 ? -3.75 : i == 1 ? -2.08 : i == 2 ? 2.08 : 3.75;
        vec2 footDistance = vec2((ground.x - footX) / 0.48, (abs(ground.y) - 1.95) / 0.75);
        contact += exp(-dot(footDistance, footDistance) * 1.7);
      }
      diffuseColor.rgb = mix(diffuseColor.rgb, contactInk, min(contact, 1.) * 0.28);
      float fade = 1.0 - smoothstep(20., 65., length(ground));
      diffuseColor.rgb = mix(diffuseColor.rgb, gridInk, grid * fade * 0.46);
    `);
  };
  material.customProgramCacheKey = () => 'opaque-studio-v1';
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), material);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.025;
  return floor;
}
