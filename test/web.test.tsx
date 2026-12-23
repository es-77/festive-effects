import { act, StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { createApp, h, nextTick, reactive } from 'vue';
import '@angular/compiler';
import { createApplication } from '@angular/platform-browser';
import { createFestiveEffects, type FestiveEffects as Controller } from '../src/index';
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
