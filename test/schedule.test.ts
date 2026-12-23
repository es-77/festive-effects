import { describe, expect, it } from 'vitest';
import { drawArt } from '../src/art';
import { bannerText, getSchedule, untilTomorrow } from '../src/schedule';
import { builtInEvents } from '../src/events';
import type { ScheduleOptions } from '../src/types';

const on = (date: string, o: ScheduleOptions = {}) => getSchedule({ ...o, date }).events.map((e) => e.event.id).sort();

// The full 2027 list from the brief: id, first day, last day.
const BRIEF: [string, string, string?][] = [
  ['epiphany', '2027-01-06'], ['orthodox-christmas', '2027-01-07'], ['ash-wednesday', '2027-02-10'], ['maundy-thursday', '2027-03-25'], ['good-friday', '2027-03-26'],
  ['easter', '2027-03-28'], ['orthodox-easter', '2027-05-02'], ['ascension', '2027-05-06'], ['pentecost', '2027-05-16'], ['christmas', '2027-12-25'],
  ['new-year', '2026-12-31', '2027-01-01'], ['makar-sankranti', '2027-01-15'], ['vasant-panchami', '2027-02-11'], ['maha-shivaratri', '2027-03-06'], ['holi', '2027-03-22', '2027-03-23'], ['ram-navami', '2027-04-15'],
  ['hanuman-jayanti', '2027-04-20'], ['janmashtami', '2027-08-25'], ['navaratri', '2027-09-30'], ['diwali', '2027-10-29'],
  ['tu-bishvat', '2027-01-22', '2027-01-23'], ['purim', '2027-03-22', '2027-03-23'], ['passover', '2027-04-21', '2027-04-29'], ['shavuot', '2027-06-10', '2027-06-12'],
  ['rosh-hashanah', '2027-10-01', '2027-10-03'], ['yom-kippur', '2027-10-10', '2027-10-11'], ['sukkot', '2027-10-15', '2027-10-22'], ['shemini-atzeret', '2027-10-22', '2027-10-24'],
  ['simchat-torah', '2027-10-23', '2027-10-24'], ['hanukkah', '2027-12-24', '2028-01-01'],
  ['ramadan', '2027-02-08'], ['laylat-al-qadr', '2027-03-05'], ['eid-al-fitr', '2027-03-10'], ['eid-al-adha', '2027-05-17'], ['islamic-new-year', '2027-06-06'], ['mawlid', '2027-08-14', '2027-08-15'], ['ashura', '2027-06-15'],
];
const next = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);

describe('2027 dates', () => {
  it('has exactly the events in the brief', () => expect(builtInEvents.map((e) => e.id).sort()).toEqual(BRIEF.map((b) => b[0]).sort()));
  it.each(BRIEF)('%s', (id, first, last = first) => {
    expect(on(first)).toContain(id);
    expect(on(last)).toContain(id);
    expect(on(next(first, -1))).not.toContain(id);
    expect(on(next(last, 1))).not.toContain(id);
  });
  it('only uses artwork that exists', () => {
    for (const e of builtInEvents) for (const n of [...(e.hang || []), ...(e.left || []), ...(e.right || []), ...(e.row ? [e.row] : [])]) expect(drawArt(n), `${e.id}: ${n}`).not.toBeNull();
  });
});

describe('rules', () => {
  it('keeps solemn days quiet', () => {
    const solemn = builtInEvents.filter((e) => e.solemn);
    expect(solemn.map((e) => e.id)).toEqual(expect.arrayContaining(['good-friday', 'ashura', 'yom-kippur']));
    for (const e of solemn) { expect(e.snow).toBeFalsy(); for (const p of e.particles || []) { expect(p.count).toBeLessThan(20); expect(p.kind).toBe('soft'); } }
  });
  it('hides festive events and snow on a solemn date', () => {
    const s = getSchedule({ date: '2027-03-26', winter: { from: '03-01', to: '04-01' }, customEvents: [{ id: 'party', name: 'Party', greeting: 'Hi', dates: ['2027-03-26'] }] });
    expect(s.events.map((e) => e.event.id)).toEqual(['good-friday']);
    expect(s.snow).toBe(false);
  });
  it('lists every event that shares a date', () => { expect(on('2027-03-22')).toEqual(['holi', 'purim']); expect(on('2027-12-25')).toEqual(['christmas', 'hanukkah']); });
  it('snows on Dec 25 and Jan 7, and in a winter range that crosses the new year', () => {
    const snow = (date: string, winter?: ScheduleOptions['winter']) => getSchedule({ date, winter }).snow;
    expect([snow('2027-12-25'), snow('2027-01-07'), snow('2027-12-26')]).toEqual([true, true, false]);
    const w = { from: '12-15', to: '01-10' };
    expect(['2027-12-14', '2027-12-15', '2028-01-10', '2028-01-11', '2030-01-01'].map((d) => snow(d, w))).toEqual([false, true, true, false, true]);
  });
  it('shares the end of 2027 with Hanukkah', () => { expect(on('2027-12-31')).toEqual(['hanukkah', 'new-year']); expect(on('2027-01-01')).toEqual(['new-year']); expect(on('2027-01-02')).toEqual([]); });
  it('counts the nights of Hanukkah across the new year', () => {
    const night = (date: string) => { const s = getSchedule({ date, events: { christmas: false, 'new-year': false } }); return bannerText(s, s.events[0]).detail; };
    expect([night('2027-12-24'), night('2027-12-31'), night('2028-01-01')]).toEqual(['Hanukkah, night 1', 'Hanukkah, night 8', 'Hanukkah, night 8']);
  });
});

describe('options', () => {
  it('turns off events and religions', () => { expect(on('2027-03-22', { events: { purim: false } })).toEqual(['holi']); expect(on('2027-03-22', { religions: { hindu: false } })).toEqual(['purim']); });
  it('shifts dates by religion or event', () => { expect(on('2027-03-11', { shiftDays: { muslim: 1 } })).toEqual(['eid-al-fitr']); expect(on('2027-03-10', { shiftDays: { muslim: 1 } })).toEqual([]); expect(on('2027-03-09', { shiftDays: { muslim: 1, 'eid-al-fitr': -1 } })).toEqual(['eid-al-fitr']); });
  it('adds later years and corrects a year without losing the others', () => {
    const dates = { easter: ['2028-04-16'], 'eid-al-fitr': ['2027-03-09'] };
    expect(on('2028-04-16', { dates })).toEqual(['easter']); expect(on('2027-03-28', { dates })).toEqual(['easter']);
    expect(on('2027-03-09', { dates })).toEqual(['eid-al-fitr']); expect(on('2027-03-10', { dates })).toEqual([]);
  });
  it('accepts custom events and replaces built-in ones by id', () => {
    const customEvents = [{ id: 'founders', name: 'Founders Day', greeting: 'Hello', dates: [['12-30', '01-02'] as [string, string]] }, { id: 'holi', name: 'Rang', greeting: 'x', dates: ['2027-07-01'] }];
    expect(on('2031-01-02', { customEvents })).toEqual(['founders']); expect(on('2027-07-01', { customEvents })).toEqual(['holi']); expect(on('2027-03-22', { customEvents })).toEqual(['purim']);
  });
  it('forces one event', () => { expect(on('2027-07-20', { event: 'diwali' })).toEqual(['diwali']); expect(getSchedule({ event: 'winter' })).toMatchObject({ events: [], snow: true }); expect(on('2027-07-20', { event: 'nope' })).toEqual([]); });
  it('uses the local calendar date', () => { expect(getSchedule({ date: new Date(2027, 11, 25, 23, 59) }).date).toBe('2027-12-25'); expect(untilTomorrow(new Date(2027, 0, 1, 23, 59, 59))).toBe(2000); });
});
