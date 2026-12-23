export type BurstKind = 'fireworks' | 'colour';
export interface BurstOptions {
  /** Seconds between automatic bursts, picked at random between the two. Default about one a second. */
  every?: [min: number, max: number];
  /** A tap or click anywhere adds one, without getting in the way of the page. Default true. */
  tap?: boolean;
}

type Ctx = CanvasRenderingContext2D;
type XY = [x: number, y: number];
interface Rocket { x: number; y: number; from: number; t: number; time: number }
interface Firework { x: number; y: number; t: number; life: number; fall: number; size: number; pair: number[]; stars: XY[] }
interface Puff { x: number; y: number; t: number; life: number; c: string; clouds: { x: number; y: number; r: number; turn: number; spin: number; art: number }[]; grains: [number, number, number][] }
interface Splat { x: number; y: number; t: number; life: number; c: string; points: XY[]; tips: [number, number, number][]; bits: [number, number, number][]; path?: Path2D }

const TAU = Math.PI * 2;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const at = (angle: number, r: number): XY => [Math.cos(angle) * r, Math.sin(angle) * r];
const rgba = (hex: string, a: number) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join()},${a})`;

/** Firework colours for dark pages, and deeper ones that still show on light pages. Willows use the last two. */
const GLOW = ['#ff5c8a', '#5ce1e6', '#8dff8a', '#b88cff', '#ff7a3d', '#5aa2ff', '#ffb52e', '#fff0b3'];
const DEEP = ['#d81b60', '#00838f', '#2e7d32', '#6a35c9', '#d84a05', '#1565c0', '#c77700', '#a35f00'];
/** Pink, yellow, green, blue, purple and orange gulal. */
const GULAL = ['#f0257f', '#ffc400', '#2fb457', '#1e8fe6', '#9446d6', '#ff7a1a'];

const art = new Map<string, HTMLCanvasElement>();
function sprite(key: string, size: number, draw: (g: Ctx) => void) {
  let c = art.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    if (g) draw(g);
    art.set(key, c);
  }
  return c;
}
const blob = (g: Ctx, x: number, y: number, r: number, c: string, a: number, size: number) => {
  const f = g.createRadialGradient(x, y, 0, x, y, r);
  f.addColorStop(0, rgba(c, a)); f.addColorStop(1, rgba(c, 0));
  g.fillStyle = f; g.fillRect(0, 0, size, size);
};
const halo = (c: string) => sprite('halo' + c, 64, (g) => blob(g, 32, 32, 32, c, 0.8, 64));
/** An uneven cloud of powder with visible grains. */
const powder = (c: string, n: number) => sprite(`powder${n}${c}`, 256, (g) => {
  for (let i = 0; i < 26; i++) { const [x, y] = at(rand(0, TAU), rand(0, 68)); blob(g, 128 + x, 128 + y, rand(22, 58), c, 0.2, 256); }
  g.fillStyle = c;
  for (let i = 0; i < 480; i++) { const d = 122 * Math.sqrt(Math.random()), [x, y] = at(rand(0, TAU), d); g.globalAlpha = rand(0.15, 0.6) * (1 - d / 128); g.fillRect(128 + x, 128 + y, 1.6, 1.6); }
});
const dots = (g: Ctx, list: [number, number, number][], k: number, x = 0, y = 0) => {
  g.beginPath();
  for (const [dx, dy, r] of list) { g.moveTo(x + dx * k + r, y + dy * k); g.arc(x + dx * k, y + dy * k, r, 0, TAU); }
  g.fill();
};

/** Fireworks or throws of coloured powder, on a timer and wherever the visitor taps. */
export class Bursts {
  options: BurstOptions = {};
  intensity = 1;
  /** Set to false to launch only where the visitor taps. */
  auto = true;
  /** Set to false to fade everything out. `done` is then true once nothing is left. */
  active = true;
  rockets: Rocket[] = [];
  fireworks: Firework[] = [];
  puffs: Puff[] = [];
  splats: Splat[] = [];
  private fade = 1;
  private next = 0.6;
  private last = -1;

  constructor(readonly kind: BurstKind, private size: () => { w: number; h: number }) {}

  get done() { return !this.active && this.fade <= 0; }

  tap(x: number, y: number) {
    if (!this.active || this.options.tap === false) return;
    if (this.kind === 'fireworks') { if (this.rockets.length < 10) this.rockets.push({ x, y, from: x + rand(-40, 40), t: 0, time: 0.4 }); return; }
    const c = this.colour();
    this.splat(x, y, c);
    this.puff(x, y, c, 0.9);
    this.puff(x + rand(-50, 50), y + rand(-50, 50), this.colour(), 0.55);
  }

  step(dt: number) {
    this.fade = Math.max(0, Math.min(1, this.fade + (this.active ? dt : -dt) / 1.1));
    for (const list of [this.rockets, this.fireworks, this.puffs, this.splats]) for (const b of list) b.t += dt;
    for (const r of this.rockets) if (r.t >= r.time) this.explode(r.x, r.y);
    this.rockets = this.rockets.filter((r) => r.t < r.time);
    this.fireworks = this.fireworks.filter((b) => b.t < b.life).slice(-12);
    this.puffs = this.puffs.filter((b) => b.t < b.life).slice(-14);
    this.splats = this.splats.filter((b) => b.t < b.life).slice(-8);
    if (!this.active || !this.auto || (this.next -= dt) > 0) return;
    const { w, h } = this.size(), fire = this.kind === 'fireworks';
    // Never more than about two a second, so the screen does not flash
    this.next = Math.max(0.45, rand(...(this.options.every || (fire ? [0.8, 1.3] : [1, 1.7]))) / Math.min(2, Math.max(0.2, this.intensity)));
    if (fire) { const x = rand(w * 0.08, w * 0.92); this.rockets.push({ x, y: rand(h * 0.1, h * 0.42), from: x + rand(-40, 40), t: 0, time: rand(0.65, 0.9) }); }
    else this.puff(rand(w * 0.04, w * 0.96), rand(h * 0.06, h * 0.94), this.colour(), rand(0.75, 1.2));
  }

  draw(g: Ctx, dark: boolean) {
    const { h } = this.size();
    g.save();
    if (this.kind === 'fireworks') {
      if (dark) g.globalCompositeOperation = 'lighter';
      g.lineCap = 'round';
      for (const b of this.fireworks) this.drawFirework(g, b, dark);
      const c = dark ? '#ffcf70' : '#c77700';
      for (const r of this.rockets) {
        const place = (t: number): XY => { const k = 1 - (1 - Math.max(0, t) / r.time) ** 2; return [r.from + (r.x - r.from) * k, h + (r.y - h) * k]; };
        const [x, y] = place(r.t), [px, py] = place(r.t - 0.13);
        g.globalAlpha = 0.8 * this.fade; g.strokeStyle = c; g.lineWidth = 2.4;
        g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke();
        g.drawImage(halo(c), x - 11, y - 11, 22, 22);
      }
    } else {
      for (const p of this.puffs) this.drawPuff(g, p);
      for (const s of this.splats) this.drawSplat(g, s);
    }
    g.restore();
  }

  private get scale() { const { w, h } = this.size(); return Math.max(0.6, Math.min(1.15, Math.min(w, h) / 740)); }
  /** A gulal colour, never the same twice in a row. */
  private colour() { this.last = (this.last + 1 + ((Math.random() * (GULAL.length - 1)) | 0)) % GULAL.length; return GULAL[this.last]!; }

  private explode(x: number, y: number) {
    const roll = Math.random(), ring = roll < 0.22, willow = roll > 0.78, size = this.scale, n = ring ? 56 : 92, stars: XY[] = [];
    for (let i = 0; i < n; i++) {
      if (ring) { const [a, b] = at((i / n) * TAU, 320 * size); stars.push([a, b * 0.55]); continue; }
      const z = rand(-1, 1); // a round shell seen from the front
      stars.push(at(rand(0, TAU), Math.sqrt(1 - z * z) * size * (willow ? rand(170, 300) : rand(300, 340) * (i % 3 ? 1 : 0.55))));
    }
    const hue = () => (Math.random() * GLOW.length) | 0;
    this.fireworks.push({ x, y, t: 0, size, stars, pair: willow ? [6, 7] : [hue(), hue()], life: willow ? 2.6 : 1.8, fall: willow ? 62 : 34 });
  }
  private drawFirework(g: Ctx, b: Firework, dark: boolean) {
    const colours = dark ? GLOW : DEEP, left = 1 - b.t / b.life, travel = (t: number) => (1 - Math.exp(-2.2 * t)) / 2.2;
    const back = Math.max(0, b.t - 0.07 - 0.09 * b.t), d1 = travel(b.t), d0 = travel(back), f1 = b.fall * b.t * b.t, f0 = b.fall * back * back;
    if (dark) { const r = 230 * b.size; g.globalAlpha = 0.28 * left * this.fade; g.drawImage(halo(colours[b.pair[0]!]!), b.x - r, b.y - r, r * 2, r * 2); }
    g.lineWidth = 1.1 + 1.6 * left;
    g.globalAlpha = Math.min(1, left * 1.5) * this.fade;
    b.pair.forEach((hue, half) => {
      g.strokeStyle = colours[hue]!;
      g.beginPath();
      for (let i = half; i < b.stars.length; i += 2) { const [vx, vy] = b.stars[i]!; g.moveTo(b.x + vx * d0, b.y + vy * d0 + f0); g.lineTo(b.x + vx * d1, b.y + vy * d1 + f1); }
      g.stroke();
    });
    if (dark) { g.fillStyle = '#fffbe8'; dots(g, b.stars.map(([vx, vy]) => [vx * d1, vy * d1 + f1, 1.3 * left + 0.2]), 1, b.x, b.y); }
  }

  private puff(x: number, y: number, c: string, size: number) {
    const s = this.scale * size;
    this.puffs.push({
      x, y, c, t: 0, life: rand(3.4, 4.6),
      clouds: Array.from({ length: 8 }, (_, i) => { const [dx, dy] = at(rand(0, TAU), i ? rand(35, 125) * s : 0); return { x: dx, y: dy * 0.8, r: rand(80, 130) * s, turn: rand(0, TAU), spin: rand(-0.25, 0.25), art: i % 2 }; }),
      grains: Array.from({ length: 56 }, () => { const [dx, dy] = at(rand(0, TAU), rand(60, 250) * s); return [dx, dy * 0.85, rand(0.7, 2.3)] as [number, number, number]; }),
    });
  }
  private drawPuff(g: Ctx, p: Puff) {
    const open = 1 - Math.exp(-2.6 * p.t), a = Math.min(1, p.t * 7) * Math.max(0, 1 - p.t / p.life) ** 1.3 * this.fade, sink = p.t * p.t * 3;
    g.globalAlpha = 0.5 * a;
    for (const c of p.clouds) {
      const r = c.r * (0.25 + 0.75 * open + p.t * 0.06);
      g.save(); g.translate(p.x + c.x * open, p.y + c.y * open + sink); g.rotate(c.turn + c.spin * p.t); g.drawImage(powder(p.c, c.art), -r, -r, r * 2, r * 2); g.restore();
    }
    g.globalAlpha = 0.7 * a; g.fillStyle = p.c;
    dots(g, p.grains, open, p.x, p.y + sink * 2.5);
  }

  /** A wobbly blob with thrown fingers, and loose droplets around it. */
  private splat(x: number, y: number, c: string) {
    const s = this.scale * 0.85, n = 13 + ((Math.random() * 5) | 0), turn = rand(0, TAU), wide = TAU / n, points: XY[] = [], tips: Splat['tips'] = [];
    for (let i = 0; i < n; i++) {
      const a = turn + (i + rand(-0.22, 0.22)) * wide, long = Math.random() < 0.55, reach = (long ? rand(78, 132) : rand(56, 72)) * s, neck = wide * rand(0.1, 0.15);
      points.push(at(a - wide * 0.42, rand(39, 47) * s), at(a - neck, reach * 0.82), at(a, reach), at(a + neck, reach * 0.82));
      if (long) tips.push([...at(a, reach * 0.95), rand(6, 11) * s]);
    }
    this.splats.push({ x, y, c, t: 0, life: 3.2, points, tips, bits: Array.from({ length: 22 }, () => [...at(rand(0, TAU), rand(105, 215) * s), rand(1.8, 7) * s] as [number, number, number]) });
  }
  private drawSplat(g: Ctx, s: Splat) {
    if (!s.path) {
      const mid = (p: XY, q: XY): XY => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], list = s.points, path = (s.path = new Path2D());
      path.moveTo(...mid(list[list.length - 1]!, list[0]!));
      list.forEach((p, i) => path.quadraticCurveTo(...p, ...mid(p, list[(i + 1) % list.length]!)));
      for (const [x, y, r] of s.tips) { path.moveTo(x + r, y); path.arc(x, y, r, 0, TAU); }
    }
    const open = 1 - Math.exp(-11 * s.t);
    g.save();
    g.translate(s.x, s.y); g.fillStyle = s.c; g.globalAlpha = 0.85 * Math.min(1, (s.life - s.t) / 2) * this.fade;
    dots(g, s.bits, open);
    g.scale(0.15 + 0.85 * open, 0.15 + 0.85 * open); g.fill(s.path);
    g.restore();
  }
}
