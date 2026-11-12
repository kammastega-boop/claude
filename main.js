import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
camera.position.set(0, 1.6, 7);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 1, 0);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 4;
controls.maxDistance = 12;
controls.maxPolarAngle = Math.PI * 0.49;

const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(3, 6, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.radius = 6;
scene.add(sun, new THREE.HemisphereLight(0xfff1e6, 0xd9a58a, 0.8));

// Floor: a soft disc that only shows the shadow.
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(6, 64),
  new THREE.ShadowMaterial({ opacity: 0.18 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// ---------- Mascot ----------
const mascot = new THREE.Group();      // position (jumps)
const squash = new THREE.Group();      // squash & stretch, pivot at the bottom
mascot.add(squash);
scene.add(mascot);

const uniforms = {
  uTime: { value: 0 },
  uHit: { value: new THREE.Vector3(0, 0, 1) },
  uHitTime: { value: -10 },
};

const bodyMat = new THREE.MeshPhysicalMaterial({
  color: 0xff8a5c,
  roughness: 0.15,
  transmission: 0.55,
  thickness: 1.2,
  ior: 1.35,
  clearcoat: 1,
  clearcoatRoughness: 0.1,
  attenuationColor: new THREE.Color(0xe0502a),
  attenuationDistance: 1.2,
  sheen: 0.4,
  sheenColor: new THREE.Color(0xffd0b8),
});

// Inject a wobbly displacement: idle noise + ripple travelling from the poke point.
bodyMat.onBeforeCompile = (shader) => {
  Object.assign(shader.uniforms, uniforms);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>
      uniform float uTime; uniform vec3 uHit; uniform float uHitTime;
      float wobble(vec3 p) {
        return sin(p.x * 3.1 + uTime * 2.3) * sin(p.y * 2.7 + uTime * 1.9) * sin(p.z * 3.3 + uTime * 2.1);
      }`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 dir = normalize((position - vec3(0.0, 0.95, 0.0)) / vec3(1.1, 0.95, 1.0));
      float d = 0.045 * wobble(dir);
      float age = uTime - uHitTime;
      float dist = acos(clamp(dot(dir, normalize(uHit)), -1.0, 1.0));
      d += -0.22 * exp(-age * 2.5) * exp(-dist * dist * 3.0) * cos(age * 14.0 - dist * 6.0);
      transformed += objectNormal * d;`);
};

// Body is a slightly flattened sphere with its bottom at y = 0.
const bodyGeo = new THREE.SphereGeometry(1, 128, 96);
bodyGeo.scale(1.1, 0.95, 1);
bodyGeo.translate(0, 0.95, 0);
const body = new THREE.Mesh(bodyGeo, bodyMat);
body.castShadow = true;
squash.add(body);

// Eyes + blush
const face = new THREE.Group();
face.position.set(0, 1.05, 0);
squash.add(face);

const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
const black = new THREE.MeshStandardMaterial({ color: 0x2a140c, roughness: 0.2 });
const pupils = [];
const eyes = [];
for (const side of [-1, 1]) {
  const eye = new THREE.Group();
  eye.position.set(side * 0.33, 0.12, 0.86);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 24), white);
  ball.scale.z = 0.6;
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.09, 24, 16), black);
  pupil.position.z = 0.08;
  const glint = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 8), white);
  glint.position.set(0.03, 0.04, 0.08);
  pupil.add(glint);
  eye.add(ball, pupil);
  face.add(eye);
  eyes.push(eye);
  pupils.push(pupil);

  const blush = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 24),
    new THREE.MeshBasicMaterial({ color: 0xff5f5f, transparent: true, opacity: 0.35 })
  );
  blush.position.set(side * 0.58, -0.12, 0.8);
  blush.lookAt(side * 1.5, -0.2, 3);
  face.add(blush);
}

// Smile
const smile = new THREE.Mesh(
  new THREE.TorusGeometry(0.12, 0.022, 8, 24, Math.PI),
  black
);
smile.rotation.z = Math.PI;
smile.position.set(0, -0.1, 0.93);
face.add(smile);

// ---------- Floating bubbles for depth ----------
const bubbleMat = new THREE.MeshPhysicalMaterial({
  color: 0xffc2a6, roughness: 0.1, transmission: 0.8, thickness: 0.4, clearcoat: 1,
});
const bubbles = [];
for (let i = 0; i < 28; i++) {
  const r = 0.06 + Math.random() * 0.18;
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), bubbleMat);
  const a = Math.random() * Math.PI * 2;
  const rad = 2.5 + Math.random() * 4;
  m.userData = { a, rad, y: 0.3 + Math.random() * 4, speed: 0.05 + Math.random() * 0.15, phase: Math.random() * 10 };
  scene.add(m);
  bubbles.push(m);
}

// ---------- Physics: springs for squash/stretch & jumping ----------
const state = {
  s: 1, sv: 0,        // vertical scale & velocity (horizontal is volume-preserving)
  y: 0, vy: 0,        // jump height
  tilt: new THREE.Vector2(), tiltV: new THREE.Vector2(),
};

const pointer = new THREE.Vector2(0, 0);
const raycaster = new THREE.Raycaster();
const hint = document.getElementById('hint');
const words = ['буль!', 'хи-хи', 'ой!', 'плюх', 'ещё!', 'щекотно'];

addEventListener('pointermove', (e) => {
  pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
});

let downAt = null;
canvas.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', (e) => {
  // Ignore drags (orbit control) — only treat short taps as pokes.
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObject(body)[0];
  if (!hit) return;

  const local = body.worldToLocal(hit.point.clone());
  local.y -= 0.95;
  local.x /= 1.1; local.y /= 0.95;
  uniforms.uHit.value.copy(local);
  uniforms.uHitTime.value = uniforms.uTime.value;

  state.sv -= 2.5;
  const n = hit.face.normal;
  state.tiltV.x += -n.z * 2;
  state.tiltV.y += n.x * 2;

  hint.textContent = words[(Math.random() * words.length) | 0];
  hint.style.left = e.clientX + 'px';
  hint.style.top = e.clientY + 'px';
  hint.classList.add('show');
  requestAnimationFrame(() => requestAnimationFrame(() => hint.classList.remove('show')));
});

canvas.addEventListener('dblclick', () => {
  if (state.y < 0.01) { state.sv -= 4; setTimeout(() => { state.vy = 6.5; state.sv += 5; }, 120); }
});

// ---------- Loop ----------
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

const clock = new THREE.Clock();
let blinkAt = 2;

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 1 / 30);
  const t = (uniforms.uTime.value += dt);

  // Jump with gravity; squash on landing.
  state.vy -= 18 * dt;
  state.y += state.vy * dt;
  if (state.y <= 0) {
    if (state.vy < -2) state.sv -= Math.abs(state.vy) * 0.6;
    state.y = 0; state.vy = 0;
  }

  // Damped springs.
  const breathe = 1 + Math.sin(t * 2) * 0.02;
  state.sv += ((breathe - state.s) * 180 - state.sv * 7) * dt;
  state.s += state.sv * dt;
  state.tiltV.addScaledVector(state.tilt, -120 * dt).multiplyScalar(1 - 6 * dt);
  state.tilt.addScaledVector(state.tiltV, dt);

  const sy = THREE.MathUtils.clamp(state.s, 0.5, 1.6);
  const sxz = 1 / Math.sqrt(sy);
  squash.scale.set(sxz, sy, sxz);
  squash.rotation.set(state.tilt.x * 0.25, 0, state.tilt.y * 0.25);
  mascot.position.y = state.y;

  // Eyes follow the cursor; occasional blink.
  for (const p of pupils) {
    p.position.x = THREE.MathUtils.lerp(p.position.x, pointer.x * 0.06, 0.15);
    p.position.y = THREE.MathUtils.lerp(p.position.y, pointer.y * 0.06, 0.15);
  }
  if (t > blinkAt) blinkAt = t + 2 + Math.random() * 3;
  const blink = blinkAt - t < 0.12 ? 0.1 : 1;
  for (const e of eyes) e.scale.y = THREE.MathUtils.lerp(e.scale.y, blink, 0.5);

  // Body gently turns toward the cursor.
  mascot.rotation.y = THREE.MathUtils.lerp(mascot.rotation.y, pointer.x * 0.4, 0.05);

  for (const b of bubbles) {
    const u = b.userData;
    const a = u.a + t * u.speed;
    b.position.set(Math.cos(a) * u.rad, u.y + Math.sin(t + u.phase) * 0.3, Math.sin(a) * u.rad);
  }

  controls.update();
  renderer.render(scene, camera);
});
