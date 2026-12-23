import { starPath } from './art';
import type { ParticleKind } from './types';

type Ctx = CanvasRenderingContext2D;
const path = (g: Ctx, d: string, fill: string) => { g.fillStyle = fill; g.fill(new Path2D(d)); };
const glow = (g: Ctx, stops: [number, string][]) => {
  const r = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  stops.forEach(([at, c]) => r.addColorStop(at, c));
  g.fillStyle = r;
  g.fillRect(-1, -1, 2, 2);
};

const DRAW: Record<ParticleKind, (g: Ctx, c: string) => void> = {
  soft: (g, c) => glow(g, [[0, c], [0.45, c], [1, c + '00']]),
  puff: (g, c) => glow(g, [[0, c + 'b0'], [0.5, c + '50'], [1, c + '00']]),
  petal: (g, c) => { path(g, 'M0-.95C.75-.5.65.55 0 .95-.65.55-.75-.5 0-.95Z', c); path(g, 'M0-.7C.2-.2.2.4 0 .8-.1.4-.1-.2 0-.7Z', '#ffffff44'); },
  leaf: (g, c) => { path(g, 'M0-1C.6-.4.55.4 0 .75-.55.4-.6-.4 0-1Z', c); path(g, 'M-.04-.8H.04V1H-.04Z', '#00000040'); },
  flower: (g, c) => {
    for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * Math.PI * 0.4); path(g, 'M0 0C-.55-.3-.4-.95 0-.95.4-.95.55-.3 0 0Z', c); g.restore(); }
    path(g, 'M.2 0A.2.2 0 1 1-.2 0 .2.2 0 1 1 .2 0Z', '#d89a2b');
  },
  sparkle: (g, c) => path(g, 'M0-1Q.1-.1 1 0 .1.1 0 1-.1.1-1 0-.1-.1 0-1Z', c),
  star: (g, c) => path(g, starPath(5, 1, 0.45, 0, 0), c),
  paper: (g, c) => { path(g, 'M-.5-.8H.5V.8H-.5Z', c); path(g, 'M-.5 0H.5V.8H-.5Z', '#00000022'); },
  drop: (g, c) => path(g, 'M-.07-1H.07V1H-.07Z', c),
  // Narrow at the base, ruffled at the tip
  marigold: (g, c) => {
    path(g, 'M0 .95C-.5 .6-.8 .05-.68-.5Q-.55-.85-.32-.68-.18-.98 .04-.76 .28-.98 .38-.68 .62-.8 .68-.44C.76 .08 .46 .62 0 .95Z', c);
    path(g, 'M0 .95C-.5 .6-.8 .05-.72-.3-.5 .2-.3 .55 0 .7 .3 .55 .5 .2 .72-.3 .76 .08 .46 .62 0 .95Z', '#a83c0055');
    path(g, 'M-.03 .75L-.32-.4-.24-.42ZM.03 .75L.3-.42.22-.44Z', '#a83c0066');
  },
  teardrop: (g, c) => { path(g, 'M0-1C.12-.5 .55-.2 .55 .35A.55 .55 0 0 1-.55 .35C-.55-.2-.12-.5 0-1Z', c); path(g, 'M-.3 .1C-.42 .3-.36 .52-.2 .6-.24 .42-.24 .28-.3 .1Z', '#ffffffa0'); },
  ember: (g, c) => { path(g, 'M0-1C.7-.2.6.8 0 1-.6.8-.7-.2 0-1Z', c); path(g, 'M0-.2C.3.2.3.7 0 .85-.3.7-.3.2 0-.2Z', '#fff0b3'); },
};

const cache = new Map<string, HTMLCanvasElement>();
/** Each kind and colour is drawn once, then stamped. */
export function drawSprite(kind: ParticleKind, color: string): HTMLCanvasElement | null {
  const key = kind + color, hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas'), g = c.getContext('2d');
  if (!g || !DRAW[kind]) return null;
  c.width = c.height = 72;
  g.translate(36, 36);
  g.scale(34, 34);
  // '#abc' would break the transparent versions of the colour, so expand it.
  DRAW[kind](g, /^#[\da-f]{3}$/i.test(color) ? '#' + [...color.slice(1)].map((x) => x + x).join('') : color);
  cache.set(key, c);
  return c;
}
