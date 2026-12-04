// Fixed substeps keep even a resumed tab stable. No renderer or DOM dependency.
export class Spring {
  constructor(frequency = 3, damping = 0.22) {
    this.value = 0;
    this.velocity = 0;
    this.target = 0;
    this.frequency = frequency;
    this.damping = damping;
  }
  impulse(amount) { this.velocity += amount; }
  step(dt) {
    if (!Number.isFinite(dt) || dt <= 0) return this.value;
    const duration = Math.min(dt, 0.25);
    const count = Math.ceil(duration / (1 / 240));
    const h = duration / count;
    const omega = this.frequency * Math.PI * 2;
    for (let i = 0; i < count; i++) {
      this.velocity += ((this.target - this.value) * omega * omega
        - 2 * this.damping * omega * this.velocity) * h;
      this.value += this.velocity * h;
    }
    return this.value;
  }
}
export function volumeScale(squash) {
  const y = Math.max(0.55, Math.min(1.6, 1 + squash));
  return { x: 1 / Math.sqrt(y), y, z: 1 / Math.sqrt(y) };
}
export function deformPoint([x, y, z], { leanX = 0, leanZ = 0, squash = 0, twist = 0 } = {}) {
  const w = Math.max(0, y / 8.37);
  const s = volumeScale(squash);
  const a = twist * w;
  // Weight horizontal expansion too: every vertex at ground level stays fixed.
  const sx = 1 + (s.x - 1) * w;
  const sz = 1 + (s.z - 1) * w;
  return [(x * Math.cos(a) - z * Math.sin(a)) * sx + leanX * w * w,
    y * s.y, (x * Math.sin(a) + z * Math.cos(a)) * sz + leanZ * w * w];
}
export function createJelly() {
  const springs = { leanX: new Spring(2.2), leanZ: new Spring(2.4),
    squash: new Spring(2.8, 0.18), twist: new Spring(2, 0.25) };
  return {
    springs,
    poke(x = 1, z = 0.4) {
      springs.leanX.impulse(x * 15); springs.leanZ.impulse(z * 12);
      springs.squash.impulse(-3); springs.twist.impulse(x * 2);
    },
    release() { Object.values(springs).forEach(s => { s.target = 0; }); },
    step(dt) { return Object.fromEntries(Object.entries(springs).map(([k, s]) => [k, s.step(dt)])); },
  };
}
