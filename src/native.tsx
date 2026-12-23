import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, AppState, Easing, Pressable, StyleSheet, Text, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { drawArt, drawSnowPile, type ArtName } from './art';
import { SNOW } from './events';
import { bannerText, getSchedule, toDateString, untilTomorrow } from './schedule';
import type { ParticleKind, Particles, ScheduleOptions } from './types';

export * from './types';
export { artNames, type ArtName } from './art';
export { builtInEvents } from './events';
export { getSchedule } from './schedule';

/** Pass `SvgXml` from react-native-svg to show the drawn decorations and snowmen. Without it you get particles and the banner. */
export type SvgXmlComponent = ComponentType<{ xml: string; width?: number | string; height?: number | string }>;
/** AsyncStorage fits this shape. */
export interface NativeStorage { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<unknown> }

export interface NativeFestiveOptions extends ScheduleOptions {
  enabled?: boolean;
  /** 0.2 to 2. Default 1. */
  intensity?: number;
  position?: 'both' | 'top' | 'bottom' | 'none';
  /** Your app's background. Default 'light'. */
  theme?: 'light' | 'dark';
  banner?: boolean;
  /** Show the "Turn off" button, and "Turn effects on" afterwards. Default true. */
  userControl?: boolean;
  /** Remembers the user's choice between launches, for example AsyncStorage. */
  storage?: NativeStorage;
  storageKey?: string;
  turnSeconds?: number;
  SvgXml?: SvgXmlComponent;
  labels?: { turnOff?: string; turnOn?: string };
  onToggle?: (on: boolean) => void;
  /** Keeps the decorations and banner clear of notches and home bars. */
  insets?: { top?: number; bottom?: number };
}

/* The user's choice is shared, so <SnowPile> follows the same switch as <FestiveEffects>. */
let userOff = false;
const listeners = new Set<() => void>();
function setUserOff(off: boolean) { userOff = off; listeners.forEach((f) => f()); }
/** Turn effects off or on from your own settings screen. */
export const turnOff = () => setUserOff(true);
export const turnOn = () => setUserOff(false);
function useUserOff() {
  const [off, set] = useState(userOff);
  useEffect(() => { const f = () => set(userOff); f(); listeners.add(f); return () => { listeners.delete(f); }; }, []);
  return off;
}

function useForeground() {
  const [active, set] = useState(true);
  useEffect(() => { const s = AppState.addEventListener('change', (v) => set(v === 'active')); return () => s.remove(); }, []);
  return active;
}
function useReducedMotion() {
  const [reduced, set] = useState(false);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => { if (live) set(v); }, () => {});
    const s = AccessibilityInfo.addEventListener('reduceMotionChanged', set);
    return () => { live = false; s?.remove?.(); };
  }, []);
  return reduced;
}
function useToday(foreground: boolean) {
  const [today, set] = useState(() => toDateString());
  useEffect(() => {
    if (!foreground) return;
    const check = () => set(toDateString());
    check();
    const t = setTimeout(check, untilTomorrow());
    return () => clearTimeout(t);
  }, [foreground, today]);
  return today;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Particles are plain Views, so no drawing library is needed. */
function Shape({ kind, size: s, color }: { kind: ParticleKind; size: number; color: string }) {
  const box = (w: number, h: number, extra?: ViewStyle) => <View style={[{ width: w, height: h, backgroundColor: color }, extra]} />;
  switch (kind) {
    case 'petal': case 'leaf': case 'ember': return box(s * 1.4, s * 1.4, { borderTopLeftRadius: s * 1.4, borderBottomRightRadius: s * 1.4, borderTopRightRadius: s * 0.2, borderBottomLeftRadius: s * 0.2 });
    case 'paper': return box(s, s * 1.6);
    case 'drop': return box(1.5, s * 2, { borderRadius: 1 });
    case 'sparkle': return (
      <View style={{ width: s * 2, height: s * 2 }}>
        <View style={{ position: 'absolute', left: s * 0.8, top: 0, width: s * 0.4, height: s * 2, borderRadius: s * 0.2, backgroundColor: color }} />
        <View style={{ position: 'absolute', left: 0, top: s * 0.8, width: s * 2, height: s * 0.4, borderRadius: s * 0.2, backgroundColor: color }} />
        <View style={{ position: 'absolute', left: s * 0.65, top: s * 0.65, width: s * 0.7, height: s * 0.7, backgroundColor: color, transform: [{ rotate: '45deg' }] }} />
      </View>);
    case 'star': return (
      <View style={{ width: s * 1.2, height: s * 1.2 }}>
        <View style={{ position: 'absolute', width: s * 1.2, height: s * 1.2, backgroundColor: color }} />
        <View style={{ position: 'absolute', width: s * 1.2, height: s * 1.2, backgroundColor: color, transform: [{ rotate: '45deg' }] }} />
      </View>);
    case 'flower': return (
      <View style={{ width: s * 2, height: s * 2 }}>
        {[0, 72, 144, 216, 288].map((a) => (
          <View key={a} style={{ position: 'absolute', left: s * 0.6 + Math.sin((a * Math.PI) / 180) * s * 0.6, top: s * 0.6 - Math.cos((a * Math.PI) / 180) * s * 0.6, width: s * 0.8, height: s * 0.8, borderRadius: s * 0.4, backgroundColor: color }} />))}
        <View style={{ position: 'absolute', left: s * 0.75, top: s * 0.75, width: s * 0.5, height: s * 0.5, borderRadius: s * 0.25, backgroundColor: '#d89a2b' }} />
      </View>);
    default: return box(s * 2, s * 2, { borderRadius: s });
  }
}

function Particle({ q, w, h, theme, still }: { q: Particles; w: number; h: number; theme: 'light' | 'dark'; still: boolean }) {
  const t = useRef(new Animated.Value(0)).current;
  const p = useMemo(() => {
    const k = q.motion === 'snow' ? Math.random() ** 1.8 : Math.random(), pad = 40 + q.size[1] * 2;
    const size = q.size[0] + k * (q.size[1] - q.size[0]), speed = Math.max(1, q.speed[0] + k * (q.speed[1] - q.speed[0]));
    const color = q.colors[Math.floor(Math.random() * q.colors.length)] || 'white';
    return { size, speed, pad, x: rand(0, w), y: rand(0, h), amp: rand(6, 22), at: rand(0.05, 0.95), color: color === 'white' ? (theme === 'dark' ? '#ffffff' : '#86a9cd') : color, a: (q.opacity ?? 0.9) * rand(0.65, 1), turn: Math.random() < 0.5 ? 1 : -1, blink: rand(2600, 6000) };
  }, [q, w, h, theme]);
  const twinkles = q.motion === 'twinkle', drifts = q.motion === 'drift';
  useEffect(() => {
    if (still) return;
    const length = drifts ? w + p.pad * 2 : h + p.pad * 2;
    t.setValue(0);
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: twinkles ? p.blink : (length / p.speed) * 1000, easing: Easing.linear, useNativeDriver: true, isInteraction: false }));
    loop.start();
    return () => loop.stop();
  }, [still, p, t, twinkles, drifts, w, h]);

  // One 0..1 value drives everything. `at` is the moment the particle leaves one edge and re-enters at the other.
  const travel = (start: number, from: number, to: number) => {
    const at = Math.min(0.998, Math.max(0.001, (to - start) / (to - from)));
    return t.interpolate({ inputRange: [0, at, at + 0.001, 1], outputRange: [start, to, from, start] });
  };
  const sway = t.interpolate({ inputRange: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1], outputRange: [0, p.amp, 0, -p.amp, 0, p.amp, 0, -p.amp, 0] });
  const style: Record<string, unknown> = { position: 'absolute', left: 0, top: 0, opacity: q.kind === 'puff' ? p.a * 0.35 : p.a };
  if (still) style.transform = [{ translateX: p.x }, { translateY: p.y }];
  else if (twinkles) {
    style.opacity = t.interpolate({ inputRange: [0, p.at * 0.5, p.at * 0.5 + 0.25, p.at * 0.5 + 0.5, 1], outputRange: [0, 0, p.a, 0, 0] });
    style.transform = [{ translateX: p.x }, { translateY: p.y }];
  } else if (drifts) style.transform = [{ translateX: travel(p.x, -p.pad, w + p.pad) }, { translateY: Animated.add(sway, p.y) }];
  else {
    const y = q.motion === 'rise' ? travel(p.y, h + p.pad, -p.pad) : travel(p.y, -p.pad, h + p.pad);
    style.transform = [{ translateX: q.motion === 'rain' ? p.x : Animated.add(sway, p.x) }, { translateY: y },
      ...(q.motion === 'fall' ? [{ rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.turn * 360}deg`] }) }] : [])];
  }
  return <Animated.View style={style as any}><Shape kind={q.kind} size={p.size} color={p.color} /></Animated.View>;
}

function Field({ parts, w, h, intensity, theme, still }: { parts: Particles[]; w: number; h: number; intensity: number; theme: 'light' | 'dark'; still: boolean }) {
  const area = Math.min(1.2, Math.max(0.35, (w * h) / 9e5)) * Math.min(2, Math.max(0.2, intensity)) * (still ? 0.5 : 1);
  return <>{parts.map((q, i) => Array.from({ length: Math.min(110, Math.round(q.count * area)) }, (_, n) => <Particle key={`${i}-${n}`} q={q} w={w} h={h} theme={theme} still={still} />))}</>;
}

/** Place once, last inside your root view. It covers the screen and lets touches through. */
export function FestiveEffects(props: NativeFestiveOptions) {
  const { enabled = true, intensity = 1, position = 'both', theme = 'light', banner = true, userControl = true, storage, storageKey = 'festive-effects', turnSeconds = 20, SvgXml, labels, onToggle, insets } = props;
  const { width: w, height: h } = useWindowDimensions();
  const off = useUserOff(), foreground = useForeground(), reduced = useReducedMotion(), today = useToday(foreground);
  const [ready, setReady] = useState(!storage), [turn, setTurn] = useState(0);
  const schedule = getSchedule({ ...props, date: props.date ?? today });
  const count = schedule.events.length;

  useEffect(() => {
    if (!storage) return;
    let live = true;
    storage.getItem(storageKey).then((v) => { if (live) { if (v === 'off') setUserOff(true); setReady(true); } }, () => { if (live) setReady(true); });
    return () => { live = false; };
  }, [storage, storageKey]);
  useEffect(() => {
    if (count < 2 || !foreground) return;
    const t = setInterval(() => setTurn((n) => n + 1), Math.max(5, turnSeconds) * 1000);
    return () => clearInterval(t);
  }, [count, foreground, turnSeconds]);
  const first = useRef(true);
  useEffect(() => {
    if (!ready) return;
    if (first.current) { first.current = false; return; }
    storage?.setItem(storageKey, off ? 'off' : 'on').catch(() => {});
    // Save only when the choice changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [off, ready]);
  const toggle = useCallback((on: boolean) => { setUserOff(!on); onToggle?.(on); }, [onToggle]);

  if (!enabled || !ready || (!count && !schedule.snow)) return null;
  const current = count ? schedule.events[turn % count]! : null, ev = current?.event, text = bannerText(schedule, current);
  const still = reduced || !foreground, k = w < 600 ? 0.55 : 0.8, top = insets?.top ?? 0, bottom = insets?.bottom ?? 0;
  const art = (name: ArtName | undefined, key: string, scale = k) => {
    const d = name && drawArt(name, scale, Math.min(8, current?.day ?? 1));
    return d && SvgXml ? <SvgXml key={key} xml={d.svg} width={d.width} height={d.height} /> : null;
  };
  const hang = ev?.hang, floor = 78 + bottom;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {!off && (
        <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {schedule.snow && <Field key="snow" parts={SNOW} w={w} h={h} intensity={intensity} theme={theme} still={still} />}
          {ev?.particles && <Field key={ev.id} parts={ev.particles} w={w} h={h} intensity={intensity} theme={theme} still={still} />}
          {SvgXml && hang?.length && (position === 'both' || position === 'top') ? [0, 1].map((side) => (
            <View key={`hang${side}`} style={[{ position: 'absolute', top, alignItems: 'center' }, side ? { right: 12 } : { left: 12 }]}>
              <View style={{ width: 1.5, height: side ? 86 : 58, backgroundColor: '#b08d4a' }} />{art(hang[side % hang.length], 'h')}
            </View>)) : null}
          {SvgXml && (position === 'both' || position === 'bottom') ? <>
            <View style={{ position: 'absolute', left: 12, bottom: floor }}>{art(ev?.left?.[0], 'l')}</View>
            <View style={{ position: 'absolute', right: 12, bottom: floor }}>{art(ev?.right?.[0], 'r')}</View>
            {ev?.row && <View style={{ position: 'absolute', left: 0, right: 0, bottom: floor, flexDirection: 'row', justifyContent: 'space-around' }}>{Array.from({ length: Math.max(3, Math.floor(w / 110)) }, (_, i) => art(ev.row, `row${i}`))}</View>}
          </> : null}
        </View>)}
      {(userControl || (banner && !off && current)) && (
        <View style={[styles.banner, { bottom: 12 + bottom }, (off || !banner) && styles.mini]} pointerEvents="box-none">
          {!off && banner && <View style={styles.text} pointerEvents="none"><Text style={styles.title}>{text.title}</Text>{text.detail ? <Text style={styles.detail}>{text.detail}</Text> : null}</View>}
          {userControl && (
            <Pressable accessibilityRole="button" accessibilityLabel={off ? labels?.turnOn || 'Turn effects on' : labels?.turnOff || 'Turn off festive effects'} hitSlop={8} onPress={() => toggle(off)} style={styles.button}>
              <Text style={styles.buttonText}>{off ? labels?.turnOn || 'Turn effects on' : labels?.turnOff || 'Turn off'}</Text>
            </Pressable>)}
        </View>)}
    </View>
  );
}
export default FestiveEffects;

export interface SnowPileProps extends ScheduleOptions {
  children: ReactNode;
  SvgXml: SvgXmlComponent;
  snowmen?: boolean;
  style?: StyleProp<ViewStyle>;
}
/** Wrap a card or text input. Snow (and snowmen) sit on its top edge on snowy dates. */
export function SnowPile({ children, SvgXml, snowmen = true, style, ...schedule }: SnowPileProps) {
  const [width, setWidth] = useState(0);
  const off = useUserOff(), today = useToday(useForeground());
  const snowing = !off && getSchedule({ ...schedule, date: schedule.date ?? today }).snow;
  const pile = useMemo(() => (snowing && width ? drawSnowPile(width, snowmen) : null), [snowing, width, snowmen]);
  return (
    <View style={[style, snowing && { marginTop: snowmen ? 116 : 44 }]} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
      {children}
      {pile && <View pointerEvents="none" style={{ position: 'absolute', left: -3, top: -pile.edge }}><SvgXml xml={pile.svg} width={pile.width} height={pile.height} /></View>}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { position: 'absolute', alignSelf: 'center', maxWidth: '94%', flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9, paddingLeft: 18, paddingRight: 10, borderRadius: 8, borderWidth: 1, borderColor: '#ffffff30', backgroundColor: '#14242f' },
  mini: { alignSelf: 'flex-end', right: 12, paddingVertical: 4, paddingLeft: 4, paddingRight: 4 },
  text: { flexShrink: 1 },
  title: { color: '#f3f7f8', fontSize: 15 },
  detail: { color: '#b9c9cf', fontSize: 13 },
  button: { borderWidth: 1, borderColor: '#ffffff45', borderRadius: 6, paddingVertical: 7, paddingHorizontal: 12 },
  buttonText: { color: '#f3f7f8', fontSize: 13 },
});
