import { builtInEvents } from './events';
import type { ActiveEvent, DateRange, FestiveEvent, Schedule, ScheduleOptions } from './types';

const DAY = 864e5;
const pad = (n: number) => String(n).padStart(2, '0');
const toUTC = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
const addDays = (iso: string, n: number) => (n ? new Date(toUTC(iso) + n * DAY).toISOString().slice(0, 10) : iso);

/** Calendar date on this device, as 'YYYY-MM-DD'. */
export function toDateString(date: string | Date = new Date()): string {
  if (typeof date === 'string') return date.slice(0, 10);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const ends = (r: DateRange): [string, string] => (typeof r === 'string' ? [r, r] : r);
const isYearly = (r: DateRange) => ends(r)[0].length === 5;
const yearOf = (r: DateRange) => ends(r)[0].slice(0, 4);

function datesFor(event: FestiveEvent, extra?: DateRange[]): DateRange[] {
  if (!extra || !extra.length) return event.dates;
  if (extra.some(isYearly)) return extra;
  const years = new Set(extra.map(yearOf));
  return [...event.dates.filter((r) => !years.has(yearOf(r))), ...extra];
}

/** Which day of the range `date` is (1 = first), or 0 when outside it. */
function dayInRange(range: DateRange, date: string, shift: number): number {
  const [a, b] = ends(range);
  let pairs: [string, string][];
  if (isYearly(range)) {
    const year = +date.slice(0, 4), wraps = b < a;
    pairs = [year - 1, year, year + 1].map((y) => [`${y}-${a}`, `${wraps ? y + 1 : y}-${b}`]);
  } else pairs = [[a, b]];
  for (const [s, e] of pairs) {
    const start = addDays(s, shift), end = addDays(e, shift);
    if (date >= start && date <= end) return Math.round((toUTC(date) - toUTC(start)) / DAY) + 1;
  }
  return 0;
}

export function allEvents(options: ScheduleOptions = {}): FestiveEvent[] {
  const custom = options.customEvents || [];
  return [...builtInEvents.filter((e) => !custom.some((c) => c.id === e.id)), ...custom];
}

/** Works out what to show. Pure, so you can also use it on a server or in tests. */
export function getSchedule(options: ScheduleOptions = {}): Schedule {
  const date = toDateString(options.date), events = allEvents(options);
  const dayOf = (e: FestiveEvent) => {
    const shift = options.shiftDays?.[e.id] ?? options.shiftDays?.[e.religion || ''] ?? 0;
    return datesFor(e, options.dates?.[e.id]).reduce((day, r) => day || dayInRange(r, date, shift), 0);
  };

  if (options.event) {
    const event = events.find((e) => e.id === options.event);
    return { date, events: event ? [{ event, day: dayOf(event) || 1 }] : [], snow: options.event === 'winter' || !!event?.snow };
  }

  const today: ActiveEvent[] = [];
  for (const event of events) {
    if (options.events?.[event.id] === false || (event.religion && options.religions?.[event.religion] === false)) continue;
    const day = dayOf(event);
    if (day) today.push({ event, day });
  }
  const solemn = today.filter((a) => a.event.solemn);
  const w = options.winter, winter = !!w && dayInRange([w.from, w.to], date, 0) > 0;
  return {
    date,
    events: solemn.length ? solemn : today,
    snow: !solemn.length && (winter || today.some((a) => a.event.snow)),
  };
}

/** Milliseconds until just after the next midnight on this device. */
export function untilTomorrow(now = new Date()): number {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1).getTime() - now.getTime();
}

/** Greeting and small print shown in the banner. */
export function bannerText(schedule: Schedule, current: ActiveEvent | null): { title: string; detail: string } {
  if (!current) return { title: 'Winter snow', detail: '' };
  const { event, day } = current;
  const others = schedule.events.filter((a) => a !== current).map((a) => a.event.name);
  const own = event.solemn ? event.greeting : event.id === 'hanukkah' ? `${event.name}, night ${Math.min(8, day)}` : event.greeting.includes(event.name) ? '' : event.name;
  return { title: event.solemn ? event.name : event.greeting, detail: [own, others.length ? `Also today: ${others.join(', ')}` : ''].filter(Boolean).join('. ') };
}
