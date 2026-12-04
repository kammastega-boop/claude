import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const SHAPE = [
  { kind: 'body', size: [10, 6.7, 5.5], at: [0, 5.02, 0] },
  ...[-1, 1].map(sign => ({ kind: 'arm', size: [1.95, 1.67, 2.2], at: [sign * 5.5, 4.1, 0] })),
  ...[-1.95, 1.95].flatMap(z => [-3.75, -2.08, 2.08, 3.75].map(x =>
    ({ kind: 'leg', size: [0.83, 1.96, 1.2], at: [x, 0.98, z] }))),
  ...[-2.9, 2.9].map(x => ({ kind: 'eye', size: [0.83, 1.67, 0.35], at: [x, 6.1, 2.68] })),
];

const deformation = `
uniform vec4 jelly;
vec3 jellyWarp(vec3 p) {
  float w = max(0.0, p.y / 8.37);
  float sy = clamp(1.0 + jelly.z, 0.55, 1.6);
  float horizontal = mix(1.0, inversesqrt(sy), w);
  float angle = jelly.w * w;
  p.xz = mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * p.xz;
  p.xz *= horizontal;
  p.xz += jelly.xy * w * w;
  p.y *= sy;
  return p;
}`;
export function createClawd() {
  const group = new THREE.Group();
  const uniform = { value: new THREE.Vector4() };
  function jellyMaterial(material) {
    material.onBeforeCompile = shader => {
      shader.uniforms.jelly = uniform;
      shader.vertexShader = deformation + '\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>',
        'vec3 transformed = jellyWarp(position);');
      // Transform normals with a local Jacobian, so highlights follow the wobble.
      shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', `
        vec3 n = normalize(normal);
        vec3 tangent = normalize(cross(n, abs(n.y) < 0.99 ? vec3(0.,1.,0.) : vec3(1.,0.,0.)));
        vec3 bitangent = cross(n, tangent);
        vec3 p0 = jellyWarp(position);
        vec3 objectNormal = normalize(cross(jellyWarp(position + tangent * 0.01) - p0,
          jellyWarp(position + bitangent * 0.01) - p0));
      `);
    };
    material.customProgramCacheKey = () => 'jelly-v1';
    return material;
  }
  function box(part, radius) {
    const geo = new RoundedBoxGeometry(...part.size, 5, radius);
    geo.translate(...part.at);
    return geo;
  }
  const bodyGeo = mergeGeometries(SHAPE.filter(p => p.kind !== 'eye').map(p =>
    box(p, p.kind === 'body' ? 0.38 : 0.22)));
  const body = new THREE.Mesh(bodyGeo, jellyMaterial(new THREE.MeshPhysicalMaterial({
    color: '#f6b08c', metalness: 0, roughness: 0.22, transmission: 1, thickness: 5.5,
    ior: 1.4, attenuationColor: '#ce6542', attenuationDistance: 6.5,
    clearcoat: 1, clearcoatRoughness: 0.13, envMapIntensity: 1.2,
  })));
  group.add(body);
  const eyes = new THREE.Mesh(mergeGeometries(SHAPE.filter(p => p.kind === 'eye').map(p => box(p, 0.09))),
    jellyMaterial(new THREE.MeshPhysicalMaterial({ color: '#25150f', roughness: 0.17, clearcoat: 1 })));
  group.add(eyes);
  const bubbleGeos = Array.from({ length: 20 }, (_, i) => {
    const geo = new THREE.SphereGeometry(0.045 + (i % 4) * 0.025, 10, 8);
    geo.translate(Math.sin(i * 12.3) * 4.2, 2.3 + ((i * 1.71) % 5.3), Math.cos(i * 4.7) * 2);
    return geo;
  });
  group.add(new THREE.Mesh(mergeGeometries(bubbleGeos), jellyMaterial(new THREE.MeshPhysicalMaterial({
    color: '#ffe8cb', roughness: 0.15, metalness: 0.12, clearcoat: 1,
  }))));
  return { group, body, uniform };
}
