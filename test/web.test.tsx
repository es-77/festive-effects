import { act, StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { createApp, h, nextTick, reactive } from 'vue';
import '@angular/compiler';
import { createApplication } from '@angular/platform-browser';
import { createFestiveEffects, type FestiveEffects as Controller } from '../src/index';
import { Bursts } from '../src/bursts';
import { flightPath } from '../src/santa';
import { FestiveEffects as ReactEffects } from '../src/react';
import { FestiveEffects as VueEffects } from '../src/vue';
import { FESTIVE_EFFECTS, provideFestiveEffects } from '../src/angular';

const $ = (s: string) => document.querySelector<HTMLElement>(s), all = (s: string) => document.querySelectorAll(s).length;
const button = () => $('.fe-banner button') as HTMLButtonElement;
let c: Controller | undefined;
beforeEach(() => { localStorage.clear(); document.body.innerHTML = ''; });
afterEach(() => { c?.destroy(); c = undefined; cleanup(); vi.useRealTimers(); });

describe('core', () => {
  it('draws nothing on an ordinary day', () => { c = createFestiveEffects({ date: '2027-07-20' }); expect(all('.fe-decor')).toBe(0); expect($('.fe-banner')!.hidden).toBe(true); });
  it('lets the visitor turn effects off, remembers it, and lets them turn it back on', () => {
    const onToggle = vi.fn();
    c = createFestiveEffects({ date: '2027-10-29', onToggle });
    expect($('.fe-text')!.textContent).toBe('Happy Diwali');
    button().click();
    expect(c.isOn()).toBe(false); expect(all('.fe-decor.fe-on')).toBe(0); expect(button().textContent).toBe('Turn effects on');
    c.destroy();
    c = createFestiveEffects({ date: '2027-12-25', onToggle });
    expect(c.isOn()).toBe(false); expect(all('.fe-decor')).toBe(0);
    button().click();
    expect(c.isOn()).toBe(true); expect(all('.fe-decor.fe-on')).toBe(1); expect(localStorage.getItem('festive-effects')).toBeNull();
    expect(onToggle.mock.calls).toEqual([[false], [true]]);
  });
  it('still offers the off button for winter snow and with the banner hidden', () => {
    c = createFestiveEffects({ event: 'winter' }); expect(button().textContent).toBe('Turn off');
    c.setOptions({ event: 'diwali', banner: false }); expect($('.fe-text')).toBeNull(); expect(button().textContent).toBe('Turn off');
    c.setOptions({ event: 'diwali', userControl: false }); expect(button()).toBeNull(); expect($('.fe-text')).not.toBeNull();
  });
  it('keeps working when storage is blocked', () => {
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); }), set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    c = createFestiveEffects({ event: 'diwali' }); button().click(); expect(c.isOn()).toBe(false);
    get.mockRestore(); set.mockRestore();
  });
  it('takes turns when events share a date', () => {
    vi.useFakeTimers();
    c = createFestiveEffects({ date: '2027-03-22', turnSeconds: 10 });
    expect($('.fe-text')!.textContent).toContain('Happy Holi'); expect($('.fe-text')!.textContent).toContain('Also today: Purim');
    vi.advanceTimersByTime(10_000); expect($('.fe-text')!.textContent).toContain('Chag Purim sameach'); expect(all('.fe-decor.fe-on')).toBe(1);
    vi.advanceTimersByTime(1300); expect(all('.fe-decor')).toBe(1);
  });
  it('changes at midnight', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2027, 9, 28, 23, 59, 0));
    c = createFestiveEffects(); expect($('.fe-banner')!.hidden).toBe(true);
    vi.advanceTimersByTime(62_000); expect($('.fe-text')!.textContent).toBe('Happy Diwali');
    vi.advanceTimersByTime(86_400_000); expect($('.fe-banner')!.hidden).toBe(true);
  });
  it('never treats event text as HTML', () => {
    c = createFestiveEffects({ date: '2027-07-20', customEvents: [{ id: 'x', name: 'n', greeting: '<img src=x>', dates: ['2027-07-20'] }] });
    expect($('.fe-banner img')).toBeNull(); expect($('.fe-text')!.textContent).toContain('<img src=x>');
  });
  it('lights one menorah candle per night', () => {
    const flames = (date: string) => { c?.destroy(); c = createFestiveEffects({ date, events: { christmas: false } }); return all('.fe-flame'); };
    expect([flames('2027-12-24'), flames('2027-12-28'), flames('2028-01-01')]).toEqual([2, 6, 9]);
  });
  it('obeys position and removes everything on destroy', () => {
    c = createFestiveEffects({ event: 'christmas', position: 'top' }); expect(all('.fe-hang')).toBeGreaterThan(0); expect(all('.fe-floor')).toBe(0);
    c.update({ position: 'none' }); expect(all('.fe-decor.fe-on')).toBe(0);
    c.destroy(); expect(all('.fe-root')).toBe(0);
  });
});

describe('santa', () => {
  type Fake = { frames: any[]; options: any; onfinish?: () => void; cancel: ReturnType<typeof vi.fn>; pause: ReturnType<typeof vi.fn>; play: ReturnType<typeof vi.fn> };
  let made: Fake[];
  const loaded = async () => { await import('../src/santa-art'); await vi.advanceTimersByTimeAsync(0); };
  const crossings = () => made.filter((a) => String(a.frames[0].transform).startsWith('translateX'));
  beforeEach(() => {
    vi.useFakeTimers(); made = [];
    (Element.prototype as any).animate = (frames: any[], options: any) => { const a: Fake = { frames, options, cancel: vi.fn(), pause: vi.fn(), play: vi.fn() }; made.push(a); return a; };
  });
  afterEach(() => { delete (Element.prototype as any).animate; delete (window as any).matchMedia; });

  it('is off by default, and only comes at Christmas or with winter snow', () => {
    const shown = (o: object) => { c?.destroy(); c = createFestiveEffects(o); return all('.fe-santa'); };
    expect(shown({ event: 'christmas' })).toBe(0);
    expect(shown({ event: 'christmas', santa: true })).toBe(1); expect(shown({ event: 'winter', santa: true })).toBe(1);
    expect(shown({ event: 'diwali', santa: true })).toBe(0); expect(shown({ date: '2027-07-20', santa: true })).toBe(0);
  });
  it('waits, crosses, pauses, then comes back from the other side', async () => {
    c = createFestiveEffects({ event: 'christmas', santa: { delay: 3, duration: [10, 10], pause: [20, 20] } }); await loaded();
    expect($('.fe-santa img')!.getAttribute('src')).toMatch(/^data:image\/svg/);
    vi.advanceTimersByTime(2900); expect(made).toHaveLength(0);
    vi.advanceTimersByTime(200); expect(crossings()).toHaveLength(1); expect(crossings()[0]!.options.duration).toBe(10_000); expect(crossings()[0]!.frames[0].transform).toContain('(-');
    crossings()[0]!.onfinish!();
    vi.advanceTimersByTime(19_900); expect(crossings()).toHaveLength(1);
    vi.advanceTimersByTime(200); expect(crossings()).toHaveLength(2); expect(crossings()[1]!.frames[1].transform).toContain('(-');
  });
  it('stops with the off button, with changed options and on destroy', async () => {
    c = createFestiveEffects({ event: 'christmas', santa: true }); await loaded(); vi.advanceTimersByTime(4100); expect(crossings()).toHaveLength(1);
    c.update({ intensity: 0.5 }); expect(crossings()[0]!.cancel).not.toHaveBeenCalled();
    button().click(); expect(all('.fe-santa')).toBe(0); expect(crossings()[0]!.cancel).toHaveBeenCalled();
    button().click(); expect(all('.fe-santa')).toBe(1); c.update({ santa: false }); expect(all('.fe-santa')).toBe(0);
    c.update({ santa: true }); c.destroy(); await vi.advanceTimersByTimeAsync(60_000); expect(crossings()).toHaveLength(1);
  });
  it('keeps flying when events that share the date take turns', async () => {
    c = createFestiveEffects({ date: '2027-12-25', turnSeconds: 5, santa: true }); expect(c.getSchedule().events.length).toBeGreaterThan(1);
    await loaded(); vi.advanceTimersByTime(12_000); expect(crossings()).toHaveLength(1); expect(crossings()[0]!.cancel).not.toHaveBeenCalled();
  });
  it('only flies while its section is on screen', async () => {
    const hero = document.body.appendChild(document.createElement('div')); hero.id = 'hero'; let bottom = 500;
    hero.getBoundingClientRect = () => ({ top: bottom - 500, bottom }) as DOMRect;
    c = createFestiveEffects({ event: 'christmas', santa: { section: '#hero' } }); await loaded(); vi.advanceTimersByTime(4100); expect(crossings()).toHaveLength(1);
    bottom = -10; vi.advanceTimersByTime(1100); expect(all('.fe-santa.fe-on')).toBe(0); expect(crossings()[0]!.cancel).toHaveBeenCalled();
    vi.advanceTimersByTime(60_000); expect(crossings()).toHaveLength(1);
    bottom = 500; vi.advanceTimersByTime(4600); expect(crossings()).toHaveLength(2);
  });
  it('is not shown to visitors who prefer reduced motion', () => {
    (window as any).matchMedia = (q: string) => ({ matches: q.includes('reduce'), addEventListener() {}, removeEventListener() {} });
    c = createFestiveEffects({ event: 'christmas', santa: true }); expect(all('.fe-santa')).toBe(0);
  });
  it('stays between the navigation and the heading on every screen', () => {
    for (const [w, h] of [[1440, 900], [1280, 720], [820, 1180], [390, 844], [844, 390], [667, 375]] as const) {
      const p = flightPath(w, h, { clearTop: 72, clearBottom: 190 }), height = p.width * 470 / 1215;
      expect(p.y).toBeGreaterThan(72); expect(p.y + p.climb + height).toBeLessThan(h - 180);
    }
  });
});

describe('bursts', () => {
  const size = () => ({ w: 1000, h: 700 });
  const run = (b: Bursts, seconds: number) => { for (let i = 0; i < seconds * 50; i++) b.step(0.02); };
  const press = (x: number, y: number, to = [x, y], on: EventTarget = document.body) => {
    on.dispatchEvent(new MouseEvent('pointerdown', { clientX: x, clientY: y, bubbles: true })); on.dispatchEvent(new MouseEvent('pointerup', { clientX: to[0], clientY: to[1], bubbles: true }));
  };
  let tap: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    tap = vi.spyOn(Bursts.prototype, 'tap');
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0 } as DOMRect);
  });
  afterEach(() => { vi.restoreAllMocks(); delete (window as any).matchMedia; });

  it('launches fireworks on its own, about one a second', () => {
    const b = new Bursts('fireworks', size); let seen = 0; const all = new Set<object>();
    for (let i = 0; i < 500; i++) { b.step(0.02); b.fireworks.forEach((f) => all.add(f)); seen = Math.max(seen, b.fireworks.length); }
    expect(all.size).toBeGreaterThanOrEqual(7); expect(all.size).toBeLessThanOrEqual(13); expect(seen).toBeLessThan(6);
  });
  it('never goes off faster than about twice a second, whatever the options', () => {
    const b = new Bursts('colour', size); b.options = { every: [0, 0] }; b.intensity = 2; const all = new Set<object>();
    for (let i = 0; i < 500; i++) { b.step(0.02); b.puffs.forEach((p) => all.add(p)); } expect(all.size).toBeLessThanOrEqual(23);
  });
  it('sends a rocket to the tap, and throws a splash of colour', () => {
    const f = new Bursts('fireworks', size); f.options = { every: [99, 99] }; f.step(0.7); f.rockets = []; f.tap(300, 200); run(f, 0.5); expect(f.fireworks[0]).toMatchObject({ x: 300, y: 200 });
    const h = new Bursts('colour', size); h.tap(300, 200); expect(h.splats[0]).toMatchObject({ x: 300, y: 200 }); expect(h.puffs).toHaveLength(2); run(h, 4); expect(h.splats).toHaveLength(0);
    h.options = { tap: false }; h.tap(1, 1); expect(h.splats).toHaveLength(0);
  });
  it('fades out and finishes when stopped', () => {
    const b = new Bursts('colour', size); run(b, 2); b.active = false; expect(b.done).toBe(false); run(b, 1.2); expect(b.done).toBe(true); b.tap(1, 1); expect(b.splats).toHaveLength(0);
  });
  it('adds one where the page is tapped, but not for scrolls, the off button or other events', () => {
    const clicked = vi.fn(), link = document.body.appendChild(document.createElement('button')); link.addEventListener('pointerup', clicked);
    c = createFestiveEffects({ event: 'diwali' });
    press(200, 150, [200, 150], link); expect(tap).toHaveBeenLastCalledWith(200, 150); expect(clicked).toHaveBeenCalledOnce();
    press(200, 150, [200, 90]); press(5, 5, [5, 5], button()); expect(tap).toHaveBeenCalledTimes(1);
    c.update({ event: 'easter' }); const before = tap.mock.results.length; press(200, 150); expect(tap.mock.results.length - before).toBeLessThanOrEqual(1);
    c.destroy(); const after = tap.mock.calls.length; press(200, 150); expect(tap).toHaveBeenCalledTimes(after);
  });
  it('can be switched off, and respects reduced motion', () => {
    c = createFestiveEffects({ event: 'holi', bursts: false }); press(200, 150); expect(tap).not.toHaveBeenCalled(); c.destroy();
    (window as any).matchMedia = (q: string) => ({ matches: q.includes('reduce'), addEventListener() {}, removeEventListener() {} });
    c = createFestiveEffects({ event: 'holi' }); press(200, 150); expect(tap).not.toHaveBeenCalled();
  });
});

describe('new year battle', () => {
  const text = () => $('.fe-text')!.textContent!, replay = () => $('.fe-replay');
  const ctx = new Proxy({}, { get: (_, k) => (k === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => ({ addColorStop() {} })), set: () => true });
  let frame: (now: number) => void, now: number, plain: typeof HTMLCanvasElement.prototype.getContext;
  const play = (seconds: number) => { for (let i = 0; i < seconds * 25; i++) frame((now += 40)); };
  const loaded = async () => { await import('../src/battle'); await vi.advanceTimersByTimeAsync(0); };
  beforeEach(() => {
    sessionStorage.clear(); vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] }); vi.setSystemTime(new Date(2026, 11, 31, 22, 58, 57)); now = performance.now() + 1000;
    plain = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = (() => ctx) as never;
    vi.stubGlobal('Path2D', class { moveTo() {} quadraticCurveTo() {} arc() {} });
    vi.stubGlobal('requestAnimationFrame', (f: typeof frame) => { frame = f; return 1; }); vi.stubGlobal('cancelAnimationFrame', () => {});
  });
  afterEach(() => { c?.destroy(); c = undefined; HTMLCanvasElement.prototype.getContext = plain; vi.unstubAllGlobals(); delete (window as any).matchMedia; });

  it('plays, names the winner, then clears the page', async () => {
    c = createFestiveEffects(); await loaded(); expect(text()).toContain('2026 vs 2027');
    play(10); expect(text()).toContain('2026 vs 2027'); play(9); expect(text()).toContain('2027 wins! Happy New Year'); play(9); expect((c as any).battle).toBeNull();
  });
  it('counts down to midnight and carries on into the new year', async () => {
    c = createFestiveEffects(); expect($('.fe-count')!.textContent).toBe('2027 in 01:01:03'); vi.advanceTimersByTime(2000); expect($('.fe-count')!.textContent).toBe('2027 in 01:01:01');
    await loaded(); play(28); vi.advanceTimersByTime(3_700_000); expect(c.getSchedule().date).toBe('2027-01-01'); expect($('.fe-count')!.textContent).toBe(''); expect(text()).toContain('2027 wins!');
  });
  it('plays once per visit, with a replay button', async () => {
    c = createFestiveEffects({ event: 'new-year' }); c.destroy(); c = createFestiveEffects({ event: 'new-year' }); expect(text()).not.toContain('vs');
    replay()!.click(); expect(text()).toContain('2026 vs 2027'); await loaded(); expect((c as any).battle).not.toBeNull(); c.destroy();
    c = createFestiveEffects({ event: 'new-year', battle: 'always' }); expect(text()).toContain('vs');
  });
  it('stops when turned off, and starts again when turned on', async () => {
    c = createFestiveEffects(); await loaded(); play(3); c.turnOff(); expect((c as any).battle).toBeNull(); expect(replay()).toBeNull(); c.turnOn(); expect(text()).toContain('2026 vs 2027');
  });
  it('can be left out, respects reduced motion, and stays away from other events', () => {
    c = createFestiveEffects({ battle: false }); expect(text()).toContain('Happy New Year'); expect(text()).not.toContain('vs'); expect(replay()).toBeNull(); c.destroy();
    c = createFestiveEffects({ event: 'diwali' }); expect(replay()).toBeNull(); expect($('.fe-count')).toBeNull(); c.destroy();
    (window as any).matchMedia = (q: string) => ({ matches: q.includes('reduce'), addEventListener() {}, removeEventListener() {} });
    c = createFestiveEffects(); expect(text()).not.toContain('vs'); expect(replay()).toBeNull(); expect($('.fe-count')!.textContent).toContain('2027 in');
  });
});

describe('wrappers', () => {
  it('React: mounts once in StrictMode, updates and cleans up', () => {
    const r = render(<StrictMode><ReactEffects event="diwali" onToggle={() => {}} /></StrictMode>);
    expect(all('.fe-root')).toBe(1); expect($('.fe-text')!.textContent).toBe('Happy Diwali');
    r.rerender(<StrictMode><ReactEffects event="easter" onToggle={() => {}} /></StrictMode>); expect($('.fe-text')!.textContent).toBe('Happy Easter');
    act(() => r.unmount()); expect(all('.fe-root')).toBe(0);
  });
  it('Vue: mounts, updates and cleans up', async () => {
    const options = reactive({ event: 'diwali' }), host = document.body.appendChild(document.createElement('div'));
    const app = createApp({ render: () => h(VueEffects, { options }) }); app.mount(host);
    expect($('.fe-text')!.textContent).toBe('Happy Diwali');
    options.event = 'easter'; await nextTick(); expect($('.fe-text')!.textContent).toBe('Happy Easter');
    app.unmount(); expect(all('.fe-root')).toBe(0);
  });
  it('Angular: starts with the app and stops with it', async () => {
    const app = await createApplication({ providers: [provideFestiveEffects({ event: 'diwali' })] });
    expect($('.fe-text')!.textContent).toBe('Happy Diwali'); app.injector.get(FESTIVE_EFFECTS)!.turnOff(); expect(button().textContent).toBe('Turn effects on');
    app.destroy(); expect(all('.fe-root')).toBe(0);
  });
});
