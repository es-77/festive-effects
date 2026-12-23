export interface SantaOptions {
  /** Seconds before the first flight. Default 4. */
  delay?: number;
  /** Seconds one crossing takes, picked at random between the two. Default [12, 15]. */
  duration?: [min: number, max: number];
  /** Seconds between flights, picked at random between the two. Default [15, 25]. */
  pause?: [min: number, max: number];
  /** Left to right, right to left, or swap sides each time. Default 'alternate'. */
  direction?: 'ltr' | 'rtl' | 'alternate';
  /** Height of the path: top of the artwork as a fraction of the screen height. Default [0.13, 0.22]. */
  altitude?: [min: number, max: number];
  /** Pixels to keep free at the top, for a navigation bar. Default 72. */
  clearTop?: number;
  /** Pixels to keep free at the bottom, for a heading. Default 0. */
  clearBottom?: number;
  /** CSS selector. Santa only flies while this element is on screen, such as your hero section. */
  section?: string;
}

const RATIO = 470 / 1215;
const between = ([a, b]: [number, number]) => a + Math.random() * (b - a);
const clamp = (min: number, v: number, max: number) => Math.max(min, Math.min(max, v));

/** The flight path in pixels: between the two clear areas, with a margin for the tilt and bobbing. */
export function flightPath(w: number, h: number, o: SantaOptions) {
  const top = o.clearTop ?? 72, bottom = o.clearBottom ?? 0;
  const width = Math.min(clamp(440, 300 + w * 0.4, 1080), h * 1.05, Math.max(240, (h - top - bottom - 6) * 2.05));
  const height = width * RATIO, margin = width * 0.035 + height * 0.03;
  const min = top + margin, max = Math.max(min, h - bottom - height - margin), climb = Math.min(h * 0.05, max - min);
  return { width, climb, y: clamp(min, h * between(o.altitude || [0.13, 0.22]), max - climb) };
}

/** Santa's sleigh, crossing the screen now and then. The legs and hat move inside the SVG; this moves the wrappers. */
export class Santa {
  private layer = document.createElement('div');
  private anims: Animation[] = [];
  private flights = 0;
  private shown = false;
  private ready = false;
  private gone = false;
  private next?: ReturnType<typeof setTimeout>;
  private poll?: ReturnType<typeof setInterval>;

  constructor(root: HTMLElement, private size: () => { w: number; h: number }, private o: SantaOptions) {
    this.layer.className = 'fe-santa';
    this.layer.setAttribute('aria-hidden', 'true');
    this.layer.innerHTML = '<div class="fe-flight"><div><div><img alt="" draggable="false"></div></div></div>';
    root.append(this.layer);
    import('./santa-art.js').then(({ SANTA_SVG }) => {
      if (this.gone) return;
      this.layer.querySelector('img')!.src = `data:image/svg+xml,${encodeURIComponent(SANTA_SVG)}`;
      this.ready = true;
      this.check();
      // The section can scroll away, appear later or be replaced.
      if (o.section) this.poll = setInterval(() => { if (!document.hidden) this.check(); }, 400);
    }, () => { /* the artwork did not load: the other effects carry on */ });
  }

  /** Hold still while the tab is hidden. */
  hold(hidden: boolean) { this.anims.forEach((a) => (hidden ? a.pause() : a.play())); }

  destroy() {
    this.gone = true;
    clearInterval(this.poll);
    this.land();
    this.layer.remove();
  }

  private check() {
    const show = this.inView();
    if (show === this.shown) return;
    this.shown = show;
    clearTimeout(this.next);
    this.layer.classList.toggle('fe-on', show);
    if (show) { this.land(); this.wait(this.o.delay ?? 4); }
    else this.next = setTimeout(() => this.land(), 600); // after the fade
  }
  private inView() {
    if (!this.o.section) return true;
    try {
      const r = document.querySelector(this.o.section)?.getBoundingClientRect();
      return !!r && r.bottom > 0 && r.top < window.innerHeight;
    } catch { return false; }
  }
  private wait(seconds: number) {
    this.next = setTimeout(() => (document.hidden ? this.wait(2) : this.fly()), seconds * 1000);
  }
  private land() {
    clearTimeout(this.next);
    this.anims.forEach((a) => a.cancel());
    this.anims = [];
  }
  private fly() {
    const flight = this.layer.firstElementChild as HTMLElement, arc = flight.firstElementChild!, tilt = arc.firstElementChild!, img = tilt.firstElementChild!;
    if (!flight.animate) return;
    const { w, h } = this.size(), { width, climb, y } = flightPath(w, h, this.o), dir = this.o.direction || 'alternate';
    const ltr = dir === 'alternate' ? this.flights % 2 === 0 : dir === 'ltr';
    this.flights++;
    flight.style.width = `${width}px`;
    const duration = Math.max(1, between(this.o.duration || [12, 15])) * 1000, fade = Math.min(0.2, 1200 / duration);
    const left = `translateX(${-width * 1.05}px)`, right = `translateX(${w + width * 0.05}px)`, flip = ltr ? 1 : -1;
    const timing: KeyframeAnimationOptions = { duration, fill: 'both' };
    const cross = flight.animate([{ transform: ltr ? left : right }, { transform: ltr ? right : left }], timing);
    this.anims = [
      cross,
      flight.animate([{ opacity: 0 }, { opacity: 1, offset: fade }, { opacity: 1, offset: 1 - fade }, { opacity: 0 }], timing),
      // A shallow arc: rise to the middle, then settle
      arc.animate([
        { transform: `translateY(${y + climb}px)`, easing: 'cubic-bezier(.61,1,.88,1)' },
        { transform: `translateY(${y}px)`, offset: 0.5, easing: 'cubic-bezier(.12,0,.39,0)' },
        { transform: `translateY(${y + climb * 0.6}px)` },
      ], timing),
      tilt.animate([{ transform: `rotate(${-4 * flip}deg)` }, { transform: `rotate(${3 * flip}deg)` }], { ...timing, easing: 'ease-in-out' }),
      // Facing the way it flies, bobbing gently
      img.animate([{ transform: `translateY(-3%) scaleX(${flip})` }, { transform: `translateY(3%) scaleX(${flip})` }], { duration: duration / 6, iterations: 6, direction: 'alternate', easing: 'ease-in-out', fill: 'both' }),
    ];
    cross.onfinish = () => { this.land(); this.wait(between(this.o.pause || [15, 25])); };
  }
}
