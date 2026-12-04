import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createClawd } from './clawd.js';
import { createJelly } from './jelly.js';
import './style.css';

const canvas = document.querySelector('canvas');
try { start(); } catch (error) {
  document.querySelector('#fallback').hidden = false;
  canvas.hidden = true;
  console.error(error);
}
function start() {
  const params = new URLSearchParams(location.search);
  const frozen = params.has('time');
  const fixedTime = Number(params.get('time')) || 0;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor('#f5eee3');
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f5eee3');
  scene.fog = new THREE.Fog('#f5eee3', 35, 100);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  room.dispose(); pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 160);
  camera.position.set(15, 12, 23);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 3.8, 0);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 15; controls.maxDistance = 48;
  controls.maxPolarAngle = Math.PI / 2 - 0.06;
  controls.autoRotate = !motion.matches && !frozen;
  controls.autoRotateSpeed = 0.45;
  const stopRotation = () => { controls.autoRotate = false; };
  canvas.addEventListener('pointerdown', stopRotation);
  canvas.addEventListener('wheel', stopRotation, { passive: true });
  motion.addEventListener('change', () => { if (motion.matches) stopRotation(); });
  scene.add(new THREE.HemisphereLight('#fff7e5', '#c18b68', 2));
  const key = new THREE.DirectionalLight('#fff5e4', 3.4);
  key.position.set(-8, 16, 10); scene.add(key);
  const rim = new THREE.DirectionalLight('#ffffff', 2.5);
  rim.position.set(8, 10, -8); scene.add(rim);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(240, 240),
    new THREE.MeshStandardMaterial({ color: '#f5eee3', roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.025; scene.add(floor);
  const grid = new THREE.GridHelper(160, 160, '#c9b39d', '#ddcdbc');
  grid.material.transparent = true; grid.material.opacity = 0.45;
  scene.add(grid);
  // A radial glow, not an opaque shadow: transmitted light pools underneath.
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(17, 13), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 uv0; void main(){uv0=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 uv0; void main(){float r=length((uv0-.5)*2.); gl_FragColor=vec4(0.91,0.43,0.17,exp(-r*r*5.)*.23);}',
  }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = 0.015; scene.add(glow);
  const clawd = createClawd(); scene.add(clawd.group);
  const physics = createJelly();
  const pixels = new THREE.Group(); scene.add(pixels);
  const palette = ['#df9068', '#efd0a3', '#abc0b6', '#c67e53'];
  for (let i = 0; i < 32; i++) {
    const a = i * 2.39996;
    const r = 12 + (i % 5) * 1.8;
    const size = 0.13 + (i % 4) * 0.065;
    const pixel = new THREE.Mesh(new THREE.BoxGeometry(size, size, size),
      new THREE.MeshStandardMaterial({ color: palette[i % 4], roughness: 0.25, metalness: 0.12 }));
    pixel.position.set(Math.cos(a) * r, 1 + ((i * 1.37) % 11), Math.sin(a) * r);
    pixel.rotation.set(a, a * 0.7, a * 0.3);
    pixel.userData.y = pixel.position.y; pixels.add(pixel);
  }
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let drag = null;
  function hit(event) {
    const r = canvas.getBoundingClientRect();
    pointer.set((event.clientX - r.left) / r.width * 2 - 1, -(event.clientY - r.top) / r.height * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObject(clawd.body).length > 0;
  }
  canvas.addEventListener('pointerdown', event => {
    if (!hit(event) || drag) return;
    controls.enabled = false;
    canvas.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    physics.poke((pointer.x || 0.3) * 1.2, 0.3);
    canvas.style.cursor = 'grabbing';
  }, { capture: true });
  canvas.addEventListener('pointermove', event => {
    if (!drag) { canvas.style.cursor = hit(event) ? 'grab' : ''; return; }
    if (drag.id !== event.pointerId) return;
    const dx = THREE.MathUtils.clamp((event.clientX - drag.x) / innerWidth * 16, -3, 3);
    const dy = THREE.MathUtils.clamp((event.clientY - drag.y) / innerHeight * 2, -0.3, 0.3);
    physics.springs.leanX.target = dx * Math.cos(controls.getAzimuthalAngle());
    physics.springs.leanZ.target = -dx * Math.sin(controls.getAzimuthalAngle());
    physics.springs.squash.target = -dy;
    physics.springs.twist.target = dx * 0.12;
  });
  function release(event) {
    if (!drag || event.pointerId !== drag.id) return;
    drag = null; physics.release(); controls.enabled = true; canvas.style.cursor = '';
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', release);
  canvas.addEventListener('keydown', event => {
    if (event.code === 'Space') { event.preventDefault(); stopRotation(); physics.poke(); }
  });
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    // Preserve the whole silhouette on narrow phones.
    camera.fov = innerWidth < innerHeight ? 56 : 38;
    camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight);
  }
  addEventListener('resize', resize); resize(); controls.update();
  let last = performance.now(), elapsed = 0, lastHop = 0;
  function draw(time, dt) {
    const state = physics.step(dt);
    const breathing = motion.matches ? 0 : Math.sin(time * 1.6) * 0.012;
    clawd.uniform.value.set(state.leanX, state.leanZ, state.squash + breathing, state.twist);
    if (!motion.matches && !frozen) {
      const phase = time % 6;
      const hop = phase > 4.9 && phase < 5.6 ? Math.sin((phase - 4.9) / 0.7 * Math.PI) * 0.65 : 0;
      clawd.group.position.y = hop;
      if (lastHop > 0 && hop === 0) physics.springs.squash.impulse(-2);
      lastHop = hop;
    } else clawd.group.position.y = 0;
    pixels.children.forEach((p, i) => {
      p.position.y = p.userData.y + Math.sin(time * 0.45 + i) * 0.3;
      p.rotation.y = i * 0.7 + time * 0.08;
    });
    controls.update(dt); renderer.render(scene, camera);
  }
  // Deliberate, repeatable capture hooks. freeze query disables the RAF loop.
  window.jellyClawd = {
    poke: (x, z) => physics.poke(x, z),
    advance(dt = 1 / 60) { elapsed += dt; draw(elapsed, dt); },
    view(name) {
      controls.autoRotate = false;
      camera.position.set(...(name === 'front' ? [0, 5.8, 29] : name === 'close' ? [11, 8, 17] : [15, 12, 23]));
      controls.update(); draw(frozen ? fixedTime : elapsed, 0);
    },
    state: () => Object.fromEntries(Object.entries(physics.springs).map(([k, s]) => [k, { value: s.value, target: s.target }])),
    renderer,
  };
  if (frozen) { elapsed = fixedTime; draw(fixedTime, 0); }
  else renderer.setAnimationLoop(now => {
    const dt = Math.min((now - last) / 1000, 0.05); last = now; elapsed += dt; draw(elapsed, dt);
  });
}
