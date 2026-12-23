/** The New Year battle: loose dots form two years, become warriors and fight. Kept in its own file so it only loads when needed. */

type Ctx = CanvasRenderingContext2D;
type XY = [x: number, y: number];
type Pose = number[];
interface Dot { part: string; u: number; v: number; shade: number; drag: number; yx: number; yy: number; sx: number; sy: number; late: number; f: number; tone: number; r: number; x: number; y: number; m: number; big: number }
interface Shard { x: number; y: number; vx: number; vy: number; tone: number; r: number; t: number; life: number; floor: number }
interface Spark { x: number; y: number; vx: number; vy: number; t: number; life: number; c: number; r: number; flash: number }

/** The moments of the show, in seconds. */
export const TIMES = {
  gather: 1.2, // loose dots start to become the old year
  slide: 2.2, // the new year comes in from the right
  morph: 4.9, // the numbers become warriors
  hits: [8.1, 10.2, 12.3], // three clashes
  final: 14.5, // the winning blow
  home: 17.1, // the winner turns back into a number and grows
  leave: 22.5, // it drifts away, so the page is clear again
  end: 24.3,
};

/** Fraunces numerals as outlines: advance width and path, 1000 units to the em. (c) 2020 The Fraunces Project Authors, SIL Open Font License 1.1. */
const DIGITS: [number, string][] = [
  [675, 'M340 -716Q435 -716 501 -672Q568 -629 602 -547Q637 -464 637 -348Q637 -236 600 -154Q562 -72 494 -28Q426 16 334 16Q240 16 174 -28Q108 -71 73 -153Q38 -235 38 -352Q38 -464 76 -546Q113 -627 181 -671Q249 -716 340 -716ZM479 -328Q479 -451 462 -527Q446 -602 414 -637Q382 -672 335 -672Q291 -672 260 -640Q229 -607 212 -540Q196 -474 196 -371Q196 -248 213 -173Q230 -97 262 -62Q294 -28 340 -28Q384 -28 415 -60Q446 -92 463 -159Q479 -226 479 -328Z'],
  [468, 'M82 -610H137Q154 -610 161 -603Q168 -595 168 -573V-96Q168 -79 160 -70Q152 -60 136 -58L70 -48Q44 -43 44 -24Q44 -12 52 -6Q60 0 76 0H408Q422 0 429 -6Q436 -12 436 -24Q436 -43 413 -48L354 -58Q338 -61 331 -70Q324 -79 324 -96V-688Q324 -718 296 -718Q286 -718 278 -714Q270 -712 261 -704Q234 -683 209 -674Q184 -665 147 -665H83Q67 -665 58 -657Q49 -650 49 -638Q49 -626 57 -618Q64 -610 82 -610Z'],
  [618, 'M43 -64Q43 -115 82 -148Q94 -158 110 -164L218 -242Q279 -284 317 -324Q355 -365 373 -411Q391 -457 391 -514Q391 -571 379 -607Q368 -644 346 -661Q324 -678 294 -678Q248 -678 227 -649Q206 -620 206 -576V-520Q206 -486 186 -466Q166 -446 130 -446Q98 -446 78 -468Q58 -490 58 -529Q58 -578 86 -620Q114 -663 170 -689Q226 -716 310 -716Q392 -716 446 -690Q500 -664 526 -620Q553 -576 553 -519Q553 -470 529 -426Q504 -383 450 -339Q396 -294 304 -242L200 -180Q232 -179 262 -172Q294 -163 326 -152Q358 -142 390 -133Q422 -125 455 -125Q491 -125 511 -140Q532 -154 546 -188Q552 -197 558 -201Q565 -205 573 -204Q582 -204 587 -196Q592 -188 590 -170Q584 -103 564 -62Q544 -21 512 -2Q480 16 436 16Q402 16 374 6Q347 -4 325 -26Q302 -48 282 -84Q264 -109 252 -118Q240 -126 226 -126Q209 -126 200 -113Q190 -100 188 -68Q186 -37 176 -19Q166 0 148 8Q132 16 108 16Q80 16 62 -6Q43 -27 43 -64Z'],
  [565, 'M271 -386Q274 -386 278 -386Q288 -386 299 -386Q372 -386 425 -364Q478 -342 506 -301Q535 -260 535 -201Q535 -136 503 -87Q471 -38 412 -11Q354 16 274 16Q198 16 145 -5Q93 -26 66 -61Q40 -96 40 -140Q40 -178 62 -201Q84 -224 118 -224Q152 -224 170 -204Q187 -186 187 -153V-106Q187 -70 210 -46Q233 -24 276 -24Q309 -24 334 -40Q359 -57 373 -91Q388 -126 388 -178Q388 -260 355 -298Q322 -336 256 -336H222Q206 -336 199 -342Q192 -348 192 -360Q192 -369 196 -377Q200 -384 213 -396L398 -582H169Q151 -582 141 -576Q132 -569 128 -554L115 -503Q112 -492 106 -486Q98 -480 86 -480Q73 -480 65 -487Q58 -494 59 -510L75 -664Q76 -681 88 -690Q100 -700 121 -700H503Q524 -700 532 -695Q541 -690 541 -678Q541 -670 535 -660Q529 -650 510 -630Z'],
  [628, 'M328 -348Q328 -359 331 -367Q334 -375 342 -382L432 -465Q440 -474 447 -477Q453 -480 459 -480Q467 -480 472 -475Q476 -470 476 -460L476 -226H556Q569 -226 577 -221Q585 -216 585 -204Q585 -179 555 -179H476V-90Q476 -76 484 -68Q492 -60 506 -58L546 -48Q558 -44 564 -39Q570 -33 570 -24Q570 -12 563 -6Q556 0 540 0H259Q228 0 228 -24Q228 -42 254 -48L300 -58Q313 -60 320 -68Q328 -76 328 -90V-179H50Q35 -179 26 -187Q18 -194 18 -207Q18 -214 22 -223Q27 -232 40 -244L244 -469Q264 -488 272 -504Q282 -519 282 -536Q282 -550 277 -563Q272 -575 265 -587Q258 -599 254 -613Q249 -627 249 -644Q249 -668 260 -686Q271 -705 293 -716Q316 -726 348 -726Q390 -726 414 -704Q439 -682 439 -642Q439 -625 433 -606Q427 -586 410 -562Q392 -538 357 -504L92 -226H328Z'],
  [588, 'M53 -140Q53 -177 75 -200Q97 -224 130 -224Q164 -224 182 -204Q200 -184 200 -152V-96Q200 -64 223 -43Q246 -22 290 -22Q336 -22 368 -64Q398 -106 398 -194Q398 -284 364 -328Q330 -372 274 -372Q251 -372 230 -364Q210 -356 191 -342Q172 -328 155 -306Q144 -296 136 -292Q127 -288 117 -288Q105 -288 97 -294Q89 -300 89 -314V-674Q89 -692 100 -702Q110 -713 132 -713Q142 -713 154 -710Q166 -706 186 -697Q209 -688 236 -680Q264 -672 295 -668Q326 -663 360 -663Q414 -663 447 -676Q480 -688 498 -710Q511 -721 519 -723Q527 -725 534 -722Q539 -721 542 -714Q546 -708 544 -694Q534 -640 508 -604Q481 -570 437 -553Q394 -536 333 -536Q292 -536 252 -544Q212 -550 177 -563Q160 -568 144 -576V-354Q160 -370 177 -382Q206 -402 239 -412Q273 -422 316 -422Q385 -422 437 -396Q489 -370 518 -322Q546 -275 546 -212Q546 -140 514 -90Q480 -38 421 -11Q361 16 282 16Q208 16 157 -5Q106 -26 79 -62Q53 -97 53 -140Z'],
  [618, 'M354 -716Q421 -716 468 -695Q514 -674 539 -640Q564 -606 564 -567Q564 -529 543 -508Q522 -487 486 -487Q450 -487 430 -506Q411 -525 411 -561V-600Q411 -635 393 -654Q375 -672 338 -672Q308 -672 282 -654Q255 -636 235 -594Q214 -554 203 -486Q193 -430 192 -350Q219 -382 260 -401Q309 -424 368 -424Q434 -424 483 -400Q532 -375 558 -329Q584 -283 584 -218Q584 -148 552 -96Q520 -43 461 -14Q402 16 323 16Q233 16 169 -25Q105 -66 72 -143Q38 -220 38 -326Q38 -454 76 -540Q116 -626 187 -671Q258 -716 354 -716ZM192 -289Q194 -200 209 -145Q226 -80 256 -54Q286 -26 322 -26Q374 -26 405 -70Q436 -112 436 -200Q436 -282 402 -324Q368 -367 312 -367Q278 -367 250 -351Q220 -335 202 -307Q196 -298 192 -289Z'],
  [528, 'M406 -570H141Q123 -570 114 -563Q106 -557 102 -542L88 -483Q85 -472 77 -466Q70 -460 58 -460Q44 -460 37 -468Q30 -475 30 -490L44 -665Q46 -681 56 -690Q67 -700 86 -700H493Q512 -700 523 -692Q533 -683 533 -668Q533 -660 528 -649Q522 -638 506 -618L383 -438Q350 -395 329 -363Q308 -331 297 -307Q285 -284 280 -264Q276 -245 276 -227Q276 -203 286 -186Q295 -168 307 -152Q320 -136 329 -117Q338 -98 338 -72Q338 -36 314 -10Q289 16 242 16Q193 16 164 -15Q134 -46 134 -106Q134 -146 147 -186Q160 -226 190 -274Q220 -322 272 -387Z'],
  [617, 'M296 16Q212 16 157 -6Q102 -28 76 -66Q50 -105 50 -154Q50 -194 72 -228Q95 -262 142 -286Q170 -300 208 -308Q136 -338 100 -376Q50 -430 50 -500Q50 -558 82 -607Q114 -656 176 -686Q238 -716 328 -716Q407 -716 462 -691Q518 -666 548 -623Q578 -580 578 -526Q578 -480 554 -440Q530 -400 480 -374Q456 -360 424 -350Q491 -323 528 -287Q577 -238 577 -176Q577 -120 544 -77Q510 -34 448 -9Q384 16 296 16ZM366 -370Q378 -381 388 -394Q409 -420 420 -452Q432 -486 432 -524Q432 -573 417 -607Q402 -641 375 -659Q348 -678 310 -678Q275 -678 250 -662Q224 -646 211 -618Q197 -590 197 -554Q197 -512 212 -478Q228 -444 266 -417Q302 -390 366 -370ZM249 -294Q226 -275 214 -246Q198 -206 198 -166Q198 -97 229 -59Q260 -21 315 -21Q366 -21 394 -51Q422 -82 422 -135Q422 -169 408 -198Q394 -226 359 -249Q324 -272 263 -290Q256 -292 249 -294Z'],
  [622, 'M270 16Q202 16 154 -5Q106 -26 82 -60Q56 -94 56 -132Q56 -172 77 -192Q98 -213 134 -213Q170 -213 190 -194Q209 -174 209 -139V-99Q209 -66 228 -46Q248 -28 286 -28Q326 -28 359 -61Q392 -95 412 -172Q430 -243 430 -358Q403 -327 362 -308Q314 -284 254 -284Q188 -284 139 -308Q90 -332 64 -377Q38 -422 38 -486Q38 -554 70 -606Q102 -658 161 -686Q220 -716 300 -716Q390 -716 454 -675Q517 -634 551 -558Q584 -482 584 -376Q584 -248 546 -161Q507 -74 436 -29Q366 16 270 16ZM430 -415Q428 -502 414 -556Q396 -620 367 -647Q338 -674 300 -674Q248 -674 217 -632Q186 -590 186 -504Q186 -424 220 -383Q254 -342 310 -342Q344 -342 373 -357Q402 -372 421 -400Q426 -407 430 -415Z'],
];

const TAU = Math.PI * 2;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const part = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const smooth = (k: number) => k * k * (3 - 2 * k);
const out = (k: number) => 1 - (1 - k) ** 3;
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join();

/** Bright, main and deep shades of the old year, then the new year. Light pages need darker ones. */
const DARK_PAGE = [['#eef4ff', '#b4c4de', '#7f95bb'], ['#fff6d2', '#ffcb4d', '#ee9a1c']];
const LIGHT_PAGE = [['#2f4468', '#5d7499', '#8195b5'], ['#8a4b00', '#d08a00', '#e5a52b']];
const SPARKS = ['#ff5c8a', '#5ce1e6', '#8dff8a', '#b88cff', '#ff7a3d', '#5aa2ff', '#ffcf57', '#fff3c4'];
const SPARKS_LIGHT = ['#d81b60', '#00838f', '#2e7d32', '#6a35c9', '#d84a05', '#1565c0', '#c77700', '#a35f00'];

const art = new Map<string, HTMLCanvasElement>();
function sprite(color: string, solid: boolean) {
  const key = color + solid;
  let c = art.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 48;
    const g = c.getContext('2d');
    if (g) {
      const f = g.createRadialGradient(24, 24, 0, 24, 24, 24), s = rgb(color);
      f.addColorStop(0, `rgba(${s},1)`);
      // A solid dot in a soft halo: the dot fills the middle third
      if (solid) { f.addColorStop(0.3, `rgba(${s},1)`); f.addColorStop(0.38, `rgba(${s},.3)`); }
      f.addColorStop(1, `rgba(${s},0)`);
      g.fillStyle = f; g.fillRect(0, 0, 48, 48);
    }
    art.set(key, c);
  }
  return c;
}

/* ----- warriors: a jointed figure, 1 unit tall, that the dots cling to ----- */
// Angles: 0 is straight down, positive swings forward. Order of a pose:
// lean, near hip, near knee, far hip, far knee, sword shoulder, elbow, sword, shield shoulder, elbow, lift
const POSE = {
  idle: [0.06, 0.38, -0.28, -0.34, -0.22, 0.55, 1.0, 0.95, 0.75, 0.85, 0],
  salute: [0, 0.16, -0.05, -0.16, -0.05, 0.9, 1.35, 0.9, 0.5, 0.9, 0],
  high: [0.02, 0.55, -0.5, -0.5, -0.3, 2.75, 0.55, 0.55, 0.9, 0.6, 0],
  clash: [0.3, 0.95, -0.8, -0.68, -0.12, 1.65, 0.3, 0.55, 0.5, 0.9, 0],
  cut: [0.42, 1.05, -0.9, -0.75, -0.1, 1.15, 0.15, 0.12, 0.3, 1.0, 0],
  block: [-0.08, 0.6, -0.65, -0.6, -0.3, -0.4, 0.9, 0.5, 1.5, 0.35, 0],
  reel: [-0.42, 0.75, -0.25, -0.15, -0.75, 2.2, 0.4, 0.9, 1.9, 0.3, 0],
  leap: [0.22, 1.35, -1.6, -0.45, -1.25, 2.9, 0.55, 0.5, 0.9, 0.6, 0],
  victory: [-0.03, 0.3, -0.05, -0.3, -0.05, 2.95, 0.12, 0.06, 0.35, 0.9, 0],
} satisfies Record<string, Pose>;
/** What each side does at the four hits: [old year, new year]. */
const STRIKES: [keyof typeof POSE, keyof typeof POSE][] = [['clash', 'clash'], ['cut', 'block'], ['clash', 'clash'], ['block', 'cut']];
const blend = (a: Pose, b: Pose, k: number): Pose => a.map((v, i) => mix(v, b[i]!, k));
function running(phase: number, arms: Pose): Pose {
  const leg = (p: number) => [0.22 + 0.85 * Math.sin(p), -0.3 - 0.95 * Math.max(0, Math.cos(p))];
  return [0.28, ...leg(phase), ...leg(phase + Math.PI), ...arms.slice(5, 10), 0.025 * Math.abs(Math.sin(phase))];
}
function skeleton(pose: Pose) {
  const [lean, hipN, bendN, hipF, bendF, armN, foreN, blade, armF, foreF, lift] = pose as [number, number, number, number, number, number, number, number, number, number, number];
  const go = (from: XY, a: number, len: number): XY => [from[0] + Math.sin(a) * len, from[1] + Math.cos(a) * len];
  const hip: XY = [0, 0], chest = go(hip, Math.PI - lean, 0.27), head = go(chest, Math.PI - lean * 0.5, 0.115);
  const kneeN = go(hip, hipN, 0.25), footN = go(kneeN, hipN + bendN, 0.25), kneeF = go(hip, hipF, 0.25), footF = go(kneeF, hipF + bendF, 0.25);
  const elbowN = go(chest, armN, 0.14), handN = go(elbowN, armN + foreN, 0.13), sword = armN + foreN + blade;
  const elbowF = go(chest, armF, 0.14), handF = go(elbowF, armF + foreF, 0.13);
  // The lower foot stands on the ground
  return { hip, chest, head, kneeN, footN, kneeF, footF, elbowN, handN, elbowF, handF, sword, tip: go(handN, sword, 0.5), butt: go(handN, sword, -0.06), guard: go(handN, sword, 0.035), down: Math.max(footN[1], footF[1]) + 0.02 + lift };
}
type Joints = ReturnType<typeof skeleton>;
/** Part, share of the dots, shade. */
const BODY: [string, number, number][] = [
  ['cape', 13, 2], ['thighF', 5, 2], ['shinF', 5, 2], ['footF', 1.5, 2], ['armF', 3, 2], ['foreF', 3, 2],
  ['torso', 15, 1], ['belt', 3, 0], ['skirt', 6, 2], ['thighN', 7, 1], ['shinN', 6, 1], ['footN', 2, 1], ['head', 7, 1], ['crest', 6, 0],
  ['shield', 9, 1], ['rim', 7, 0], ['armN', 4, 1], ['foreN', 4, 1], ['guard', 2, 0], ['blade', 10, 0],
];
function bodyPoint(d: { part: string; u: number; v: number; drag: number }, j: Joints, team: number, time: number): XY {
  const { u, v } = d;
  const bone = (a: XY, b: XY, w0: number, w1: number): XY => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = v * mix(w0, w1, u); return [a[0] + dx * u - (dy / l) * w, a[1] + dy * u + (dx / l) * w]; };
  switch (d.part) {
    case 'thighF': return bone(j.hip, j.kneeF, 0.045, 0.032);
    case 'shinF': return bone(j.kneeF, j.footF, 0.032, 0.02);
    case 'footF': return [j.footF[0] - 0.015 + u * 0.075, j.footF[1] + v * 0.013];
    case 'thighN': return bone(j.hip, j.kneeN, 0.05, 0.036);
    case 'shinN': return bone(j.kneeN, j.footN, 0.036, 0.022);
    case 'footN': return [j.footN[0] - 0.015 + u * 0.08, j.footN[1] + v * 0.014];
    case 'armF': return bone(j.chest, j.elbowF, 0.03, 0.024);
    case 'foreF': return bone(j.elbowF, j.handF, 0.025, 0.018);
    case 'armN': return bone(j.chest, j.elbowN, 0.04, 0.027);
    case 'foreN': return bone(j.elbowN, j.handN, 0.027, 0.02);
    case 'torso': return bone(j.hip, [j.chest[0], j.chest[1] - 0.02], 0.055, 0.09);
    case 'belt': return [j.hip[0] + v * 0.068, j.hip[1] - 0.015 + u * 0.03];
    case 'skirt': return [j.hip[0] + v * mix(0.06, 0.105, u), j.hip[1] + 0.015 + u * 0.1];
    case 'head': { const a = u * TAU, r = 0.06 * Math.sqrt(Math.abs(v)); return [j.head[0] + Math.cos(a) * r, j.head[1] + Math.sin(a) * r * 1.12]; }
    case 'crest': {
      if (team) { const a = mix(-0.2, 2.5, u), r = 0.075 + v * 0.013 + u * 0.035; return [j.head[0] + 0.01 - Math.sin(a) * r * (1 + u * 0.7), j.head[1] - Math.cos(a) * r * 1.12 + Math.sin(time * 8 - u * 4) * 0.012 * u]; } // plume
      const side = v < 0 ? -1 : 1, bend = u * u;
      return [j.head[0] + side * (0.05 + u * 0.05 - bend * 0.02), j.head[1] - 0.035 - u * 0.02 - bend * 0.085 + (Math.abs(v) - 0.5) * 0.03 * (1 - u)]; // horns
    }
    case 'cape': { const w = Math.sin(time * 6 - u * 5) * 0.035 * u; return [j.chest[0] - 0.03 - u * (0.13 + d.drag) + v * mix(0.03, 0.09, u) + w, j.chest[1] - 0.015 + u * 0.37 - d.drag * u * 0.55 + w * 0.5]; }
    case 'shield': { const a = u * TAU, r = Math.sqrt(Math.abs(v)); return [j.handF[0] + 0.02 + Math.cos(a) * r * 0.062, j.handF[1] + Math.sin(a) * r * 0.125]; }
    case 'rim': { const a = u * TAU; return [j.handF[0] + 0.02 + Math.cos(a) * 0.072, j.handF[1] + Math.sin(a) * 0.142]; }
    case 'guard': { const a = j.sword + Math.PI / 2, k = (u - 0.5) * 0.12; return [j.guard[0] + Math.sin(a) * k, j.guard[1] + Math.cos(a) * k]; }
    default: return bone(j.butt, j.tip, 0.013, 0.004); // blade
  }
}

/** About n points spread evenly over the numerals, 1 unit wide and centred. */
function yearPoints(text: string, n: number): XY[] {
  const c = document.createElement('canvas'), w = (c.width = 900), h = (c.height = 440), g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return [[0, 0]];
  const glyphs = [...text].map((d) => DIGITS[+d] || DIGITS[0]!), k = 860 / glyphs.reduce((s, d) => s + d[0], 0);
  g.translate(20, 350); g.scale(k, k);
  for (const [advance, d] of glyphs) { g.fill(new Path2D(d)); g.translate(advance, 0); }
  const px = g.getImageData(0, 0, w, h).data, solid = (x: number, y: number) => px[((y | 0) * w + (x | 0)) * 4 + 3]! > 128;
  let area = 0, top = h, bottom = 0, list: XY[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (solid(x, y)) { area++; if (y < top) top = y; bottom = y; }
  if (!area) return [[0, 0]];
  for (let gap = Math.sqrt(area / n) * 1.04; gap > 1; gap *= 0.985) {
    list = [];
    for (let y = gap / 2, row = 0; y < h; y += gap * 0.92, row++) for (let x = ((row % 2) * gap) / 2; x < w; x += gap) if (solid(x, y)) list.push([(x - w / 2) / w, (y - (top + bottom) / 2) / w]);
    if (list.length >= n) break;
  }
  while (list.length > n) list.splice((Math.random() * list.length) | 0, 1);
  return list;
}

export class Battle {
  /** Seconds since the start. */
  t = 0;
  private w = 0;
  private h = 0;
  private size = 0;
  private ground = 0;
  private middle = 0;
  private room = 0;
  private dotR = 2;
  private shake = 0;
  private teams: Dot[][] = [];
  private sparks: Spark[] = [];
  private shards: Shard[] | null = null;

  /** @param years the old year and the new one. @param onWin called once, when the new year has won. */
  constructor(private screen: () => { w: number; h: number }, private years: [number, number], private onWin: () => void) {}

  get done() { return this.t >= TIMES.end; }

  step(dt: number) {
    const before = this.t, slow = before > TIMES.final - 0.12 && before < TIMES.final + 0.16 ? 0.35 : 1; // the last blow lands in slow motion
    dt *= slow;
    this.t += dt;
    const passed = (at: number) => before < at && this.t >= at, { size } = this;
    TIMES.hits.forEach((at, i) => { if (passed(at)) this.clash(i); });
    if (passed(TIMES.final)) { this.clash(3); this.shatter(); }
    if (passed(TIMES.home)) this.onWin();
    this.shake *= Math.exp(-dt * 7);
    for (const s of this.sparks) { s.t += dt; s.vy += size * 3 * dt; s.vx *= 1 - 1.6 * dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    this.sparks = this.sparks.filter((s) => s.t < s.life);
    if (!this.shards) return;
    for (const s of this.shards) { s.t += dt; s.vy += size * 3.4 * dt; s.vx *= 1 - dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.y > s.floor && s.vy > 0) { s.y = s.floor; s.vy *= -0.32; s.vx *= 0.6; } }
    this.shards = this.shards.filter((s) => s.t < s.life);
  }

  draw(g: Ctx, dark: boolean) {
    this.layout();
    const { t, dotR } = this, shades = dark ? DARK_PAGE : LIGHT_PAGE, colours = dark ? SPARKS : SPARKS_LIGHT;
    this.place(t);
    g.save();
    if (this.shake > 0.3) g.translate(rand(-this.shake, this.shake), rand(-this.shake, this.shake) * 0.6);
    if (dark) g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round';
    const seen = smooth(part(t, 0, 0.8)), leaving = part(t, TIMES.leave, TIMES.end);
    this.teams.forEach((dots, team) => {
      if (!team && this.shards) return;
      for (const d of dots) {
        const body = d.m > 0.5, r = dotR * d.r * d.big * (body && (d.part === 'blade' || d.part === 'rim') ? 0.85 : 1) * 3;
        g.globalAlpha = seen * (0.78 + 0.22 * Math.sin(t * 2.4 + d.f)) * (body && d.shade === 2 ? 0.62 : 1) * (1 - clamp(leaving * 1.7 - d.late * 0.7));
        g.drawImage(sprite(shades[team]![body ? d.shade : d.tone]!, true), d.x - r, d.y - r, r * 2, r * 2);
      }
    });
    for (const s of this.shards || []) { const r = dotR * s.r * 3; g.globalAlpha = clamp((s.life - s.t) / 0.9); g.drawImage(sprite(shades[0]![s.tone]!, true), s.x - r, s.y - r, r * 2, r * 2); }
    for (const s of this.sparks) {
      const left = 1 - s.t / s.life, c = colours[s.c]!;
      if (s.flash) { const r = s.flash * (1.3 - left * 0.5); g.globalAlpha = left * (dark ? 0.6 : 0.3); g.drawImage(sprite(c, false), s.x - r, s.y - r, r * 2, r * 2); continue; }
      g.globalAlpha = Math.min(1, left * 1.6); g.strokeStyle = c; g.lineWidth = s.r;
      g.beginPath(); g.moveTo(s.x - s.vx * 0.035, s.y - s.vy * 0.035); g.lineTo(s.x, s.y); g.stroke();
    }
    g.restore();
  }

  /** Size everything for the screen, and make the dots the first time. */
  private layout() {
    const { w, h } = this.screen();
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    const top = h * 0.07, bottom = h - Math.min(130, h * 0.24);
    this.room = bottom - top;
    this.size = Math.min(this.room * 0.7, w * 0.5, 430); // a warrior's height, sword not included
    this.middle = top + this.room * 0.5;
    this.ground = Math.min(bottom, this.middle + this.size * 0.64);
    this.dotR = Math.max(1.15, this.size / 185);
    if (!this.teams.length) this.build(Math.round(Math.max(760, Math.min(1400, (w * h) / 700))));
  }
  private build(n: number) {
    const weight = BODY.reduce((s, b) => s + b[1], 0), rest = skeleton(POSE.idle);
    this.teams = this.years.map((year, team) => {
      const body = BODY.flatMap(([name, share, shade]) => {
        const count = Math.round((share / weight) * n);
        // More dots near the edges, so the outline reads clearly
        return Array.from({ length: count }, (_, i) => ({ part: name, u: (i + Math.random()) / count, v: (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.55 ? rand(0.82, 1) : rand(0, 0.85)), shade: Math.random() < 0.8 ? shade : 1, drag: 0 }));
      });
      // The left of the number becomes the left of the warrior
      const place = new Map(body.map((d) => [d, bodyPoint(d, rest, team, 0)[0] * (team ? -1 : 1)]));
      body.sort((a, b) => place.get(a)! - place.get(b)!);
      const points = yearPoints(String(year), body.length).sort((a, b) => a[0] - b[0]);
      return body.map((d, i) => {
        const p = points[Math.min(i, points.length - 1)]!;
        return { ...d, yx: p[0], yy: p[1], sx: Math.random(), sy: Math.random(), late: Math.random(), f: rand(0, TAU), tone: [0, 1, 1, 1, 2][(Math.random() * 5) | 0]!, r: rand(0.8, 1.2), x: 0, y: 0, m: 0, big: 1 };
      });
    });
  }

  /* ----- the fight ----- */
  private home(team: number) { return this.w * (team ? 0.76 : 0.24); }
  private get reach() { return Math.min(this.size * 0.43, this.w * 0.21); }
  private contact(team: number, i: number) { return this.w * (0.5 + [-0.02, 0.03, 0, -0.05][i]!) + (team ? 1 : -1) * this.reach; }

  /** Where a warrior stands at a moment, and in which pose. */
  private fighter(team: number, now: number): { x: number; pose: Pose } {
    const base = this.home(team), sway = Math.sin(now * 2.6 + team * 2) * 0.03, impacts = [...TIMES.hits, TIMES.final];
    const idle = POSE.idle.map((v, i) => v + (i === 5 || i === 8 ? sway * 2 : i === 0 ? sway : 0));
    for (let i = 0; i < 4; i++) {
      const hit = impacts[i]!, start = hit - 0.95, last = i === 3, there = this.contact(team, i), move = STRIKES[i]![team]!, strike: Pose = POSE[move];
      if (now < start) break;
      if (now < hit) {
        const up = (last && team) || i === 2 ? part(now, hit - 0.5, hit) : 0;
        let pose = blend(idle, running(now * 15 + team, POSE[move === 'block' ? 'block' : 'high']), smooth(part(now, start, start + 0.2)));
        if (up) { pose = blend(pose, POSE.leap, smooth(clamp(up * 3))); pose[10] = Math.sin(up * Math.PI * (last ? 0.82 : 0.9)) * (last ? 0.5 : 0.24); }
        pose = blend(pose, [...strike.slice(0, 10), pose[10]!], smooth(part(now, hit - 0.15, hit)));
        return { x: mix(base, there, part(now, start, hit) ** 1.7), pose };
      }
      if (last) { // only the new year is left standing
        const pose = [...strike];
        pose[10] = 0.27 * (1 - out(part(now, hit, hit + 0.22)));
        return { x: mix(there, this.w * 0.5 + this.reach * 0.3, smooth(part(now, hit, hit + 0.7))), pose: blend(pose, POSE.victory, smooth(part(now, hit + 0.85, hit + 1.35))) };
      }
      const far = mix(there, base, 0.85);
      if (now < hit + 0.1) return { x: there, pose: strike };
      if (now < hit + 0.62) { const k = part(now, hit + 0.1, hit + 0.62), pose = blend(strike, POSE.reel, smooth(clamp(k * 3))); pose[10] = Math.sin(k * Math.PI) * 0.09; return { x: mix(there, far, out(k)), pose }; }
      if (now < hit + 1.1) { const k = smooth(part(now, hit + 0.62, hit + 1.1)); return { x: mix(far, base, k), pose: blend(POSE.reel, idle, k) }; }
    }
    return { x: base, pose: blend(POSE.salute, idle, smooth(part(now, TIMES.morph + 1.9, TIMES.morph + 2.3))) };
  }

  /** Put every dot where it belongs at a moment. */
  private place(now: number) {
    const { w, h, size, middle, ground } = this, T = TIMES;
    const since = Math.min(...[...T.hits, T.final].map((at) => (now >= at ? now - at : 9))), jitter = since < 0.5 ? (1 - since * 2) * size * 0.022 : 0;
    const small = Math.min(w * 0.42, size * 1.25), large = Math.min(w * 0.86, this.room * 1.75, 980), leaving = part(now, T.leave, T.end);
    this.teams.forEach((dots, team) => {
      if (!team && this.shards) return;
      const flip = team ? -1 : 1, back = team ? smooth(part(now, T.home, T.home + 1.6)) : 0; // the winner's way to the centre
      const width = mix(small, large, back), big = mix(1, large / small, back) ** 0.72;
      const cx = team ? mix(mix(w * 1.2, this.home(1), out(part(now, T.slide, T.slide + 1.9))), w / 2, back) : this.home(0);
      const who = now > T.morph - 0.1 && back < 1 ? this.fighter(team, now) : null, j = who && skeleton(who.pose);
      const drag = who ? Math.min(0.2, (Math.abs(this.fighter(team, now + 0.02).x - who.x) / 0.02 / size) * 0.07) : 0, begin = team ? T.slide - 0.1 : T.gather;
      for (const d of dots) {
        const k = smooth(part(now, begin + d.late * 0.8, begin + 1.1 + d.late * 0.8));
        let x = mix(d.sx * w + Math.sin(now * 0.7 + d.f) * 14, cx + d.yx * width, k), y = mix(d.sy * h + Math.cos(now * 0.6 + d.f) * 14, middle + d.yy * width, k);
        let m = part(now, T.morph + d.late * 0.7, T.morph + 1.1 + d.late * 0.7);
        if (team && now > T.home) m = 1 - part(now, T.home + d.late * 0.5, T.home + 1.1 + d.late * 0.5);
        if (m > 0 && who && j) {
          d.drag += (drag - d.drag) * 0.15;
          const p = bodyPoint(d, j, team, now), s = smooth(m), swirl = Math.sin(m * Math.PI) * size * 0.16;
          x = mix(x, who.x + p[0] * size * flip, s) + Math.cos(d.f + m * 4) * swirl;
          y = mix(y, ground + (p[1] - j.down) * size, s) + Math.sin(d.f + m * 4) * swirl;
          if (jitter) { x += rand(-jitter, jitter); y += rand(-jitter, jitter); }
        }
        if (leaving) { const q = leaving * leaving; x += Math.cos(d.f) * q * size * 0.5; y += (Math.sin(d.f) * 0.3 - 0.5) * q * size; }
        d.x = x; d.y = y; d.m = m; d.big = big;
      }
    });
  }

  private clash(i: number) {
    const last = i === 3, { size } = this, x = (this.contact(0, i) + this.contact(1, i)) / 2, y = this.ground - size * (i === 2 ? 0.85 : 0.66);
    this.shake = last ? 13 : 8;
    for (let k = 0; k < (last ? 150 : 80); k++) {
      const a = rand(0, TAU), v = size * rand(0.4, last ? 3.4 : 2.5);
      this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - size * 0.4, t: 0, life: rand(0.45, 1.15), c: (Math.random() * SPARKS.length) | 0, r: rand(1, 2.6), flash: 0 });
    }
    this.sparks.push({ x, y, vx: 0, vy: 0, t: 0, life: 0.4, c: 7, r: 0, flash: size * (last ? 0.7 : 0.42) });
  }
  private shatter() {
    const { size } = this, cx = this.contact(0, 3), cy = this.ground - size * 0.55;
    this.place(TIMES.final - 0.001);
    this.shards = (this.teams[0] || []).map((d) => ({ x: d.x, y: d.y, vx: (d.x - cx) * rand(1, 4) - size * rand(0.1, 1.3), vy: (d.y - cy) * rand(1, 3.4) - size * rand(0.2, 1.5), tone: d.shade, r: d.r, t: 0, life: rand(1.3, 3), floor: this.ground + rand(-0.02, 0.09) * size }));
  }
}
