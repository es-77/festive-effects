import { drawArt, drawSnowPile, type ArtName } from './art';
import { Bursts, type BurstOptions } from './bursts';
import type { Battle } from './battle';
import { SNOW } from './events';
import { Santa, type SantaOptions } from './santa';
import { bannerText, getSchedule, untilTomorrow } from './schedule';
import { drawSprite } from './sprites';
import { CSS } from './styles';
import type { ActiveEvent, Particles, Schedule, ScheduleOptions } from './types';

export * from './types';
export { artNames, type ArtName } from './art';
export { builtInEvents } from './events';
export { getSchedule } from './schedule';
export type { SantaOptions } from './santa';
export type { BurstKind, BurstOptions } from './bursts';

export interface SnowPileOptions {
  /** CSS selector, element, or function returning one (handy for refs). */
  target: string | HTMLElement | (() => HTMLElement | null);
  /** Three snowmen on the pile. Default true. */
  snowmen?: boolean;
  /** Add top margin to the target so the snowmen do not cover what is above it. Default true. */
  makeRoom?: boolean;
}

export interface FestiveOptions extends ScheduleOptions {
  /** Your own master switch. Default true. */
  enabled?: boolean;
  /** 0.2 (very light) to 2 (heavy). Default 1. */
  intensity?: number;
  /** Where decorations go. 'none' keeps only the moving particles. Default 'both'. */
  position?: 'both' | 'top' | 'bottom' | 'none';
  snowPile?: SnowPileOptions | string | null;
  /**
   * Fireworks at Diwali and throws of coloured powder at Holi, on a timer and where the visitor taps. Default true.
   * Not shown to visitors who prefer reduced motion.
   */
  bursts?: boolean | BurstOptions;
  /**
   * At New Year, the old year and the new year fight as warriors made of dots. Default true: once per visit, with a Replay button.
   * 'always' plays it on every page load. Not shown to visitors who prefer reduced motion.
   */
  battle?: boolean | 'always';
  /**
   * Santa's sleigh crossing the screen now and then, at Christmas and with `winter` snow. Default false.
   * Not shown to visitors who prefer reduced motion.
   */
  santa?: boolean | SantaOptions;
  /** Page background. 'auto' reads the page colour. */
  theme?: 'auto' | 'light' | 'dark';
  /** Show the greeting. Default true. Solemn days show only this, plus a very quiet effect. */
  banner?: boolean;
  /** Show the "Turn off" button, and "Turn effects on" afterwards. Default true. */
  userControl?: boolean;
  /** Remember the visitor's choice in localStorage. Default true. */
  remember?: boolean;
  storageKey?: string;
  /** Seconds before events that share a date swap. Default 20. */
  turnSeconds?: number;
  /** Draw inside this element instead of over the whole page. It needs a CSS position. Read once, at the start. */
  container?: HTMLElement | null;
  zIndex?: number;
  /** Nonce for the <style> tag, if your Content Security Policy needs one. */
  nonce?: string;
  labels?: { turnOff?: string; turnOn?: string; replay?: string };
  /** Called when the visitor turns effects off or on. */
  onToggle?: (on: boolean) => void;
}

export interface FestiveEffects {
  /** Change some options. */
  update(options: FestiveOptions): void;
  /** Replace all options. */
  setOptions(options: FestiveOptions): void;
  /** The same as the visitor pressing "Turn off" or "Turn effects on". */
  turnOff(): void;
  turnOn(): void;
  isOn(): boolean;
  /** What is scheduled for the current (or preview) date. */
  getSchedule(): Schedule;
  destroy(): void;
}

interface Particle { q: Particles; i: number; x: number; y: number; s: number; v: number; c: string; r: number; vr: number; f: number; vf: number; amp: number; a: number }
interface Group { parts: Particles[]; ps: Particle[]; a: number; to: 0 | 1 }

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(list: T[]): T => list[(Math.random() * list.length) | 0]!;

/** Deep comparison that ignores functions, so inline callbacks do not restart the effect. */
function same(a: any, b: any): boolean {
  if (a === b || (typeof a === 'function' && typeof b === 'function')) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (a instanceof Date || b instanceof Date) return +a === +b;
  if (a.nodeType || b.nodeType) return false;
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) if (!same(a[k], b[k])) return false;
  return true;
}

function el(tag: string, className: string, hidden = true): HTMLElement {
  const e = document.createElement(tag);
  e.className = className;
  if (hidden) e.setAttribute('aria-hidden', 'true');
  return e;
}

class Renderer implements FestiveEffects {
  private root = el('div', 'fe-root', false);
  private canvas = el('canvas', 'fe-canvas') as HTMLCanvasElement;
  private banner = el('div', 'fe-banner', false);
  private g = this.canvas.getContext('2d');
  private groups = new Map<string, Group>();
  private schedule!: Schedule;
  private userOff = false;
  private turn = 0;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private raf = 0;
  private last = 0;
  private dark = false;
  private decorKey = '';
  private bannerKey = '';
  private pile: { el: HTMLElement; target: HTMLElement; margin: string; room: boolean; width: number; ro?: ResizeObserver; key: string } | null = null;
  private bursts: Bursts | null = null;
  private battle: Battle | null = null;
  /** 'wait': loading or fighting. 'won': over, and the greeting says so. */
  private battleState: '' | 'wait' | 'won' = '';
  private battleRun = 0;
  private santa: { flight: Santa; options: FestiveOptions['santa'] } | null = null;
  private timers: Record<string, ReturnType<typeof setTimeout>> = {};
  private cleanups: (() => void)[] = [];
  private motion = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

  constructor(private o: FestiveOptions) {
    if (!document.getElementById('festive-effects-css')) {
      const style = document.createElement('style');
      style.id = 'festive-effects-css';
      if (o.nonce) style.setAttribute('nonce', o.nonce);
      style.textContent = CSS;
      document.head.append(style);
    }
    if (this.remember) try { this.userOff = localStorage.getItem(this.key) === 'off'; } catch { /* storage blocked */ }
    this.root.append(this.canvas, this.banner);
    if (o.container) this.root.classList.add('fe-inside');
    (o.container || document.body).append(this.root);

    this.listen(document, 'visibilitychange', () => {
      this.root.classList.toggle('fe-paused', document.hidden);
      this.pile?.el.classList.toggle('fe-paused', document.hidden);
      this.santa?.flight.hold(document.hidden);
      if (!document.hidden) { this.checkDate(); this.wake(); }
    });
    if (this.motion && 'addEventListener' in this.motion) this.listen(this.motion, 'change', () => { this.groups.forEach((g) => { g.ps = []; this.fill(g); }); this.render(); });
    if (o.container && typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => this.resize());
      ro.observe(o.container);
      this.cleanups.push(() => ro.disconnect());
    } else this.listen(window, 'resize', () => this.resize());
    const mo = new MutationObserver(() => { const was = this.dark; this.readTheme(); if (was !== this.dark) this.wake(); });
    for (const node of [document.documentElement, document.body]) mo.observe(node, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
    this.cleanups.push(() => mo.disconnect());
    if (typeof matchMedia === 'function') {
      const scheme = matchMedia('(prefers-color-scheme: dark)');
      if ('addEventListener' in scheme) this.listen(scheme, 'change', () => { this.readTheme(); this.wake(); });
    }

    this.listenForTaps();
    this.measure();
    this.start();
  }

  /* ----- public ----- */
  update(options: FestiveOptions) { this.setOptions({ ...this.o, ...options }); }
  setOptions(options: FestiveOptions) {
    const changed = !same(this.o, options), refill = this.o.intensity !== options.intensity;
    this.o = options;
    if (!changed) return;
    if (refill) this.groups.forEach((g) => this.fill(g));
    this.start();
  }
  turnOff() { this.setUser(false); }
  turnOn() { this.setUser(true); }
  isOn() { return this.o.enabled !== false && !this.userOff; }
  getSchedule() { return this.schedule; }
  destroy() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    Object.values(this.timers).forEach((t) => clearTimeout(t));
    this.cleanups.forEach((f) => f());
    this.removePile();
    this.removeSanta();
    this.groups.clear();
    this.bursts = null;
    this.stopBattle();
    this.root.remove();
  }

  /* ----- state ----- */
  private get remember() { return this.o.remember !== false; }
  private get key() { return this.o.storageKey || 'festive-effects'; }
  private get still() { return !!this.motion?.matches; }
  private get current(): ActiveEvent | null { const e = this.schedule.events; return e.length ? e[this.turn % e.length]! : null; }

  private listen(target: EventTarget, type: string, fn: () => void) {
    target.addEventListener(type, fn);
    this.cleanups.push(() => target.removeEventListener(type, fn));
  }
  private setUser(on: boolean) {
    if (this.userOff === !on) return;
    this.userOff = !on;
    if (this.remember) try { on ? localStorage.removeItem(this.key) : localStorage.setItem(this.key, 'off'); } catch { /* storage blocked */ }
    if (on) this.battleState = '';
    this.render(on);
    this.o.onToggle?.(on);
  }
  /** Load the schedule for the date, then draw it. */
  private start() {
    this.schedule = getSchedule(this.o);
    this.turn = 0;
    clearInterval(this.timers.turn);
    clearTimeout(this.timers.midnight);
    if (this.schedule.events.length > 1)
      this.timers.turn = setInterval(() => { if (!document.hidden) { this.turn++; this.render(); } }, Math.max(5, this.o.turnSeconds || 20) * 1000);
    if (!this.o.date) this.timers.midnight = setTimeout(() => this.checkDate(), untilTomorrow());
    this.readTheme();
    this.render();
  }
  private checkDate() {
    if (this.o.date) return;
    if (getSchedule(this.o).date !== this.schedule.date) this.start();
    else { clearTimeout(this.timers.midnight); this.timers.midnight = setTimeout(() => this.checkDate(), untilTomorrow()); }
  }
  private readTheme() {
    if (this.o.theme === 'light' || this.o.theme === 'dark') { this.dark = this.o.theme === 'dark'; return; }
    for (const node of [this.o.container, document.body, document.documentElement]) {
      const m = node && getComputedStyle(node).backgroundColor.match(/^rgba?\(([\d.]+),? ([\d.]+),? ([\d.]+)(?:,? ?\/? ?([\d.]+))?/);
      if (m && (m[4] === undefined || +m[4] > 0.5)) { this.dark = 0.299 * +m[1]! + 0.587 * +m[2]! + 0.114 * +m[3]! < 128; return; }
    }
    // No page colour set: the browser paints white, or near-black when the page opts in to a dark colour scheme.
    const scheme = getComputedStyle(document.documentElement).colorScheme || '';
    this.dark = scheme.includes('dark') && (!scheme.includes('light') || (typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches));
  }

  private render(again = false) {
    const on = this.isOn(), ev = on ? this.current : null, want = new Map<string, Particles[]>();
    if (on && this.schedule.snow) want.set('snow', SNOW);
    if (ev?.event.particles) want.set(ev.event.id, ev.event.particles);
    this.groups.forEach((g, k) => { g.to = want.get(k) === g.parts ? 1 : 0; });
    want.forEach((parts, k) => {
      if (this.groups.get(k)?.parts === parts) return;
      const g: Group = { parts, ps: [], a: 0, to: 1 };
      this.groups.set(k, g);
      this.fill(g);
    });
    this.root.style.zIndex = String(this.o.zIndex ?? 9999);
    this.root.classList.toggle('fe-still', this.still);
    this.setBattle(again);
    this.setBursts(ev);
    this.drawDecor(ev);
    this.drawBanner();
    this.drawPile();
    this.drawSanta();
    this.wake();
  }

  /* ----- particles ----- */
  private measure() {
    const c = this.o.container;
    this.w = c ? c.clientWidth : window.innerWidth;
    this.h = c ? c.clientHeight : window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = this.w * this.dpr;
    this.canvas.height = this.h * this.dpr;
  }
  private resize() {
    const w = this.w;
    this.measure();
    this.groups.forEach((g) => this.fill(g));
    if (w !== this.w) { this.decorKey = ''; this.render(); }
    this.wake();
  }
  private fill(g: Group) {
    const intensity = Math.min(2, Math.max(0.2, this.o.intensity ?? 1));
    const area = Math.min(1.6, Math.max(0.35, (this.w * this.h) / 9e5)) * intensity * (this.still ? 0.5 : 1);
    const next: Particle[] = [];
    g.parts.forEach((q, i) => {
      const n = Math.min(400, Math.round(q.count * area)), mine = g.ps.filter((p) => p.i === i).slice(0, n);
      while (mine.length < n) mine.push(this.spawn(q, i));
      next.push(...mine);
    });
    g.ps = next;
  }
  private spawn(q: Particles, i: number): Particle {
    const snow = q.motion === 'snow', t = snow ? Math.random() ** 1.8 : Math.random();
    const big = q.motion === 'fall' && q.kind !== 'soft' ? 1.3 : 1;
    return {
      q, i, x: rand(0, this.w), y: rand(0, this.h), s: (q.size[0] + t * (q.size[1] - q.size[0])) * big,
      v: q.speed[0] + (snow ? t * 0.75 + Math.random() * 0.25 : Math.random()) * (q.speed[1] - q.speed[0]),
      c: pick(q.colors), r: rand(0, 6.3), vr: rand(-0.9, 0.9), f: rand(0, 6.3), vf: rand(0.5, 1.5), amp: rand(6, 22), a: snow ? 0.55 + t * 0.45 : rand(0.7, 1),
    };
  }
  private wake() {
    if (this.g && !document.hidden && !this.raf && (this.groups.size || this.bursts || this.battle)) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    }
  }
  private tick = (now: number) => {
    this.raf = 0;
    const g = this.g;
    if (!g || document.hidden) return;
    const { w, h } = this, real = Math.min(0.05, Math.max(0, (now - this.last) / 1000)), dt = this.still ? 0 : real;
    this.last = now;
    let fading = false;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    if (this.bursts) {
      this.bursts.step(real);
      if (this.bursts.done) this.bursts = null; else this.bursts.draw(g, this.dark);
    }
    this.groups.forEach((G, k) => {
      G.a += Math.sign(G.to - G.a) * Math.min(Math.abs(G.to - G.a), real / 1.1);
      if (G.a !== G.to) fading = true;
      if (!G.a && !G.to) { this.groups.delete(k); return; }
      for (const p of G.ps) {
        const m = p.q.motion;
        p.f += p.vf * dt;
        let sx = 1, x = p.x, alpha = p.a * (p.q.opacity ?? 0.9) * G.a;
        if (m === 'twinkle') {
          const t = Math.sin(p.f);
          alpha *= this.still ? 0.7 : Math.max(0, t);
          if (t < -0.95 && dt) { p.x = rand(0, w); p.y = rand(0, h); p.f = 0; }
        } else if (m === 'rise') {
          p.y -= p.v * dt;
          x += Math.sin(p.f) * p.amp;
          alpha *= Math.min(1, Math.max(0, p.y / (h * 0.5)));
          if (p.y < -20) { p.y = h + 20; p.x = rand(0, w); }
        } else if (m === 'drift') {
          p.x += p.v * dt;
          p.y += Math.sin(p.f * 0.5) * p.v * 0.4 * dt;
          if (p.x > w + p.s) { p.x = -p.s; p.y = rand(0, h); }
        } else {
          p.y += p.v * dt;
          if (m !== 'rain') x += Math.sin(p.f) * p.amp;
          if (m === 'snow') p.x += (4 + p.s) * dt;
          if (m === 'fall') {
            p.r += p.vr * dt;
            if (p.q.kind !== 'soft' && p.q.kind !== 'star') sx = 0.35 + 0.65 * Math.abs(Math.cos(p.f));
          }
          if (p.y > h + p.s * 2) { p.y = -p.s * 2; p.x = rand(0, w); }
          if (p.x > w + 30) p.x = -30;
        }
        if (alpha <= 0.01) continue;
        const sprite = drawSprite(p.q.kind, p.c === 'white' ? (this.dark ? '#ffffff' : '#86a9cd') : p.c);
        if (!sprite) continue;
        g.save();
        g.globalAlpha = Math.min(1, alpha);
        g.translate(x, p.y);
        if (m === 'fall') g.rotate(p.r);
        if (sx !== 1) g.scale(sx, 1);
        g.drawImage(sprite, -p.s, -p.s, p.s * 2, p.s * 2);
        g.restore();
      }
    });
    if (this.battle) {
      this.battle.step(real);
      if (this.battle.done) this.battle = null; else this.battle.draw(g, this.dark);
    }
    if (this.battle || this.bursts || (this.groups.size && (fading || !this.still))) this.raf = requestAnimationFrame(this.tick);
  };

  /* ----- New Year: the battle and the countdown ----- */
  /** The year that is ending, and the one that is starting. */
  private get years(): [number, number] { const y = +this.schedule.date.slice(0, 4), to = +this.schedule.date.slice(5, 7) > 6 ? y + 1 : y; return [to - 1, to]; }
  private get canFight() { return this.isOn() && !this.still && !!this.g && this.o.battle !== false && this.schedule.events.some((e) => e.event.battle); }
  private setBattle(again: boolean) {
    if (!this.canFight) { this.stopBattle(); return; }
    if (this.battleState) return;
    const key = `${this.key}-battle`, year = String(this.years[1]);
    let seen = false;
    try { seen = sessionStorage.getItem(key) === year; } catch { /* storage blocked */ }
    if (seen && !again && this.o.battle !== 'always') return;
    try { sessionStorage.setItem(key, year); } catch { /* storage blocked */ }
    this.fight();
  }
  private fight() {
    const run = ++this.battleRun;
    this.battle = null;
    this.battleState = 'wait';
    const finish = () => { if (run === this.battleRun) { this.battleState = 'won'; this.render(); } };
    import('./battle.js').then(({ Battle }) => {
      if (run !== this.battleRun) return;
      this.battle = new Battle(() => ({ w: this.w, h: this.h }), this.years, finish);
      this.wake();
    }, finish); // if it cannot load, go straight to the fireworks
  }
  private stopBattle() { this.battleRun++; this.battle = null; this.battleState = ''; }
  private countdown() {
    const text = this.banner.querySelector('.fe-count'), left = Math.ceil((new Date(this.years[1], 0, 1).getTime() - Date.now()) / 1000);
    if (!text) return;
    const two = (n: number) => String(Math.floor(n)).padStart(2, '0'), days = Math.floor(left / 86400);
    text.textContent = left > 0 ? `${this.years[1]} in ${days ? `${days}d ` : ''}${two((left / 3600) % 24)}:${two((left / 60) % 60)}:${two(left % 60)}` : '';
  }

  /* ----- fireworks and thrown colour ----- */
  private setBursts(ev: ActiveEvent | null) {
    const option = this.o.bursts ?? true, kind = option && !this.still ? ev?.event.bursts : undefined;
    if (!kind) { if (this.bursts) this.bursts.active = false; return; }
    if (this.bursts?.kind !== kind) this.bursts = new Bursts(kind, () => ({ w: this.w, h: this.h }));
    this.bursts.active = true;
    this.bursts.auto = this.battleState !== 'wait';
    this.bursts.options = typeof option === 'object' ? option : {};
    this.bursts.intensity = this.o.intensity ?? 1;
  }
  /** Taps are only watched, never stopped, so links and buttons work as usual. Scrolling and dragging do not count. */
  private listenForTaps() {
    let down: { x: number; y: number; at: number } | null = null;
    const start = (e: Event) => { const p = e as PointerEvent; down = p.isPrimary === false || p.button > 0 ? null : { x: p.clientX, y: p.clientY, at: e.timeStamp }; };
    const end = (e: Event) => {
      const p = e as PointerEvent, from = down;
      down = null;
      if (!from || !this.bursts || e.timeStamp - from.at > 600 || Math.hypot(p.clientX - from.x, p.clientY - from.y) > 10 || this.banner.contains(e.target as Node)) return;
      const box = this.root.getBoundingClientRect(), x = p.clientX - box.left, y = p.clientY - box.top;
      if (x >= 0 && y >= 0 && x <= this.w && y <= this.h) this.bursts.tap(x, y);
    };
    const cancel = () => { down = null; }, how = { capture: true, passive: true };
    for (const [type, fn] of [['pointerdown', start], ['pointerup', end], ['pointercancel', cancel]] as const) {
      window.addEventListener(type, fn, how);
      this.cleanups.push(() => window.removeEventListener(type, fn, how));
    }
  }

  /* ----- decorations ----- */
  private drawDecor(active: ActiveEvent | null) {
    const pos = this.o.position || 'both', small = this.w < 600, day = active ? Math.min(8, active.day) : 0;
    const key = active && pos !== 'none' ? [active.event.id, pos, day, this.w].join() : '-';
    const ev = active?.event;
    this.root.classList.toggle('fe-small', small);
    this.root.classList.toggle('fe-raised', !!ev?.row && !small && (pos === 'both' || pos === 'bottom'));
    if (key === this.decorKey) return;
    const instant = this.decorKey === '';
    this.decorKey = key;
    this.root.querySelectorAll('.fe-decor').forEach((old) => {
      old.classList.remove('fe-on');
      if (instant) old.remove(); else setTimeout(() => old.remove(), 1200);
    });
    if (!ev || key === '-') return;
    const k = small ? 0.55 : this.w < 900 ? 0.75 : 0.95, layer = el('div', 'fe-decor');
    const svg = (n: ArtName, s = k) => drawArt(n, s, day)?.svg || '';
    let html = '';
    if (ev.hang?.length && pos !== 'bottom') {
      const hang = ev.hang, per = small || ev.solemn ? 1 : Math.min(this.w < 1180 ? 2 : 3, Math.max(2, hang.length));
      const lengths = [96, 150, 82], gap = Math.min(78, this.w * 0.065);
      ['left', 'right'].forEach((side, si) => {
        for (let i = 0; i < per; i++) {
          const art = drawArt(hang[(i + si) % hang.length]!, k);
          if (!art) continue;
          const wide = art.width / k > 75;
          if (wide && i) continue;
          const offset = wide ? 14 : (small ? 20 : 34) + i * gap - art.width / 2;
          html += `<div class="fe-hang" style="${side}:${offset.toFixed(0)}px;animation-delay:${-(i * 1.7 + si * 2.3)}s"><i style="height:${lengths[(i + si) % 3]! * (small ? 0.65 : 1)}px"></i>${art.svg}</div>`;
        }
      });
    }
    if (pos !== 'top') {
      const some = (list?: ArtName[]) => (list || []).slice(0, small ? 1 : 9).map((n) => svg(n)).join('');
      html += `<div class="fe-floor fe-l">${some(ev.left)}</div><div class="fe-floor fe-r">${some(ev.right)}</div>`;
      if (ev.row) html += `<div class="fe-row">${svg(ev.row, small ? 0.6 : 0.8).repeat(Math.max(3, Math.floor(this.w / 130)))}</div>`;
    }
    layer.innerHTML = html;
    this.root.insertBefore(layer, this.banner);
    if (instant) layer.style.transition = 'none';
    void layer.offsetWidth;
    layer.classList.add('fe-on');
  }

  /* ----- greeting and the visitor's off / on button ----- */
  private drawBanner() {
    const { schedule, o } = this, on = this.isOn(), control = o.userControl !== false;
    const something = o.enabled !== false && (schedule.events.length > 0 || schedule.snow);
    const text = bannerText(schedule, this.current), counting = !!this.current?.event.battle, [from, to] = this.years;
    if (counting && this.battleState) text.title = this.battleState === 'wait' ? `${from} vs ${to}` : `${to} wins! ${text.title}`;
    const replay = control && on && counting && this.canFight, showText = on && o.banner !== false;
    const visible = something && (control || (showText && !!this.current));
    const label = on ? o.labels?.turnOff || 'Turn off' : o.labels?.turnOn || 'Turn effects on';
    const key = JSON.stringify([visible, on, showText, control, label, text, counting, replay, o.labels?.replay, to]);
    if (key === this.bannerKey) return;
    this.bannerKey = key;
    clearInterval(this.timers.count);
    const focused = document.activeElement, hadFocus = this.banner.contains(focused), onReplay = !!focused?.classList.contains('fe-replay');
    this.banner.hidden = !visible;
    this.banner.classList.toggle('fe-mini', !showText);
    this.banner.textContent = '';
    if (!visible) return;
    if (showText) {
      const box = el('div', 'fe-text', false);
      box.textContent = text.title;
      if (text.detail) { const s = document.createElement('small'); s.textContent = text.detail; box.append(s); }
      this.banner.append(box);
      if (counting) {
        const s = document.createElement('small');
        s.className = 'fe-count';
        box.append(s);
        this.countdown();
        this.timers.count = setInterval(() => { if (!document.hidden) this.countdown(); }, 1000);
      }
    }
    if (replay) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'fe-replay';
      b.textContent = o.labels?.replay || 'Replay';
      b.setAttribute('aria-label', o.labels?.replay || 'Replay the battle');
      b.addEventListener('click', () => { this.fight(); this.render(); });
      this.banner.append(b);
    }
    if (control) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      if (on) button.setAttribute('aria-label', o.labels?.turnOff || 'Turn off festive effects');
      button.addEventListener('click', () => this.setUser(!on));
      this.banner.append(button);
      if (hadFocus) ((onReplay && this.banner.querySelector<HTMLElement>('.fe-replay')) || button).focus({ preventScroll: true });
    }
  }

  /* ----- Santa: keeps flying while events that share the date take turns ----- */
  private drawSanta() {
    const { events, snow } = this.schedule, options = this.o.santa;
    const christmas = events.some((e) => e.event.id === 'christmas' || e.event.id === 'orthodox-christmas');
    const wanted = !!options && this.isOn() && !this.still && (christmas || (snow && !events.length));
    if (this.santa && (!wanted || !same(this.santa.options, options))) this.removeSanta();
    if (wanted && !this.santa) this.santa = { options, flight: new Santa(this.root, () => ({ w: this.w, h: this.h }), options === true ? {} : options) };
  }
  private removeSanta() { this.santa?.flight.destroy(); this.santa = null; }

  /* ----- snow pile: sits beside the target in the page, never inside it ----- */
  private findTarget(p: SnowPileOptions): HTMLElement | null {
    try {
      const t = typeof p.target === 'function' ? p.target() : typeof p.target === 'string' ? document.querySelector<HTMLElement>(p.target) : p.target;
      return t && t.isConnected && t.offsetParent ? t : null;
    } catch { return null; }
  }
  private drawPile() {
    const raw = this.o.snowPile, p = typeof raw === 'string' ? { target: raw } : raw;
    const wanted = !!p && this.isOn() && this.schedule.snow;
    clearInterval(this.timers.pile);
    if (!wanted) { this.removePile(); return; }
    this.syncPile(p!);
    // Pages change: the target can appear later, move or be replaced.
    this.timers.pile = setInterval(() => { if (!document.hidden) this.syncPile(p!); }, 500);
  }
  private syncPile(p: SnowPileOptions) {
    const target = this.findTarget(p), men = p.snowmen !== false, room = p.makeRoom !== false, key = `${men}${room}`;
    if (this.pile && (this.pile.target !== target || this.pile.key !== key || !this.pile.el.isConnected)) this.removePile();
    if (!target) return;
    if (!this.pile) {
      const box = el('div', 'fe-pile');
      this.pile = { el: box, target, margin: target.style.marginTop, room, width: -1, key };
      if (room) target.style.marginTop = men ? '116px' : '44px';
      target.offsetParent!.append(box);
      if (typeof ResizeObserver !== 'undefined') { this.pile.ro = new ResizeObserver(() => this.placePile(men)); this.pile.ro.observe(target); }
    }
    this.pile.el.classList.toggle('fe-still', this.still);
    this.placePile(men);
  }
  private placePile(men: boolean) {
    const p = this.pile;
    if (!p) return;
    const width = p.target.offsetWidth;
    if (width !== p.width) {
      p.width = width;
      const art = drawSnowPile(width, men);
      p.el.innerHTML = art.svg;
      p.el.dataset.edge = String(art.edge);
    }
    p.el.style.left = `${p.target.offsetLeft - 3}px`;
    p.el.style.top = `${p.target.offsetTop - +p.el.dataset.edge!}px`;
  }
  private removePile() {
    const p = this.pile;
    if (!p) return;
    p.ro?.disconnect();
    p.el.remove();
    if (p.room) p.target.style.marginTop = p.margin;
    this.pile = null;
  }
}

/** Start the effects. On a server this safely does nothing. */
export function createFestiveEffects(options: FestiveOptions = {}): FestiveEffects {
  if (typeof window !== 'undefined' && typeof document !== 'undefined' && document.body) return new Renderer(options);
  let o = options;
  return {
    update(next) { o = { ...o, ...next }; },
    setOptions(next) { o = next; },
    turnOff() {}, turnOn() {}, destroy() {},
    isOn: () => o.enabled !== false,
    getSchedule: () => getSchedule(o),
  };
}
