import type { ArtName } from './art';
import type { BurstKind } from './bursts';

export type ParticleKind = 'soft' | 'puff' | 'petal' | 'leaf' | 'flower' | 'sparkle' | 'star' | 'paper' | 'drop' | 'ember' | 'marigold' | 'teardrop';
export type Motion = 'snow' | 'fall' | 'rise' | 'twinkle' | 'drift' | 'rain';

export interface Particles {
  kind: ParticleKind;
  motion: Motion;
  /** How many on a typical laptop screen; scaled to the real screen size. */
  count: number;
  /** Smallest and largest radius in pixels. */
  size: [number, number];
  /** Slowest and fastest speed in pixels per second. */
  speed: [number, number];
  /** Hex colours such as '#e8b93f'. 'white' turns blue-grey on light pages so it stays visible. */
  colors: string[];
  opacity?: number;
}

/** 'YYYY-MM-DD' for one year, 'MM-DD' for every year, or a [start, end] pair of either. */
export type DateRange = string | [start: string, end: string];

export interface FestiveEvent {
  id: string;
  name: string;
  greeting: string;
  /** 'christian', 'hindu', 'jewish', 'muslim', or any group name of your own. */
  religion?: string;
  dates: DateRange[];
  /** Solemn events hide festive ones on the same date, and never show snow. */
  solemn?: boolean;
  snow?: boolean;
  particles?: Particles[];
  /** Fireworks, or throws of coloured powder. Web only. */
  bursts?: BurstKind;
  /** The old year and the new year fight, with a countdown to midnight on 1 January. Web only. */
  battle?: boolean;
  /** Artwork hanging from the top. */
  hang?: ArtName[];
  /** Artwork in the bottom corners. */
  left?: ArtName[];
  right?: ArtName[];
  /** One drawing repeated along the bottom. */
  row?: ArtName;
}

/** Options shared by the web and React Native versions. */
export interface ScheduleOptions {
  /** Preview a date. Defaults to today on the device. */
  date?: string | Date;
  /** Always show this one event, whatever the date. 'winter' shows snow. */
  event?: string;
  /** Turn single events off: { purim: false } */
  events?: Record<string, boolean>;
  /** Turn whole religions off: { hindu: false } */
  religions?: Record<string, boolean>;
  /** Your own events. Reusing a built-in id replaces that event. */
  customEvents?: FestiveEvent[];
  /** Dates for later years, or corrections. They replace the built-in dates of the same year only. */
  dates?: Record<string, DateRange[]>;
  /** Move dates by some days, by event id or religion: { muslim: 1 } */
  shiftDays?: Record<string, number>;
  /** Extra snow every year between two 'MM-DD' dates. */
  winter?: { from: string; to: string } | null;
}

export interface ActiveEvent {
  event: FestiveEvent;
  /** 1 on the first day of the event. */
  day: number;
}

export interface Schedule {
  date: string;
  events: ActiveEvent[];
  snow: boolean;
}
