# festive-screen-effects, by Emmanuel Saleem

**festive-screen-effects** by Emmanuel Saleem shows gentle screen effects, such as snow, lanterns, lamps and petals, automatically on Christian, Hindu, Jewish and Muslim event days and at New Year. It works in React, Next.js, Vue, Angular, plain JavaScript and React Native.

- No runtime dependencies.
- Never blocks clicks or typing.
- Visitors can turn it off with one button, and their choice is remembered.
- Pauses in hidden tabs and respects reduced motion.
- Original artwork using symbols only. Solemn days get a small banner and a very quiet effect.

[See the demo](https://es-77.github.io/festive-effects/)

![Christmas effect: falling snow, ornaments, fir trees and three snowmen standing on a text box](docs/images/christmas.png)

## What's new in 0.2.0

- **New Year battle:** the old year and the new year turn into warriors made of glowing dots and fight, with a live countdown to midnight and a Replay button. [Details](#new-year-battle)
- **Diwali fireworks:** rockets burst above falling marigold petals and a row of lit diyas. Tap to launch one more. [Details](#diwali-fireworks-and-holi-colour)
- **Holi colour:** bursts of gulal open among falling drops of colour. Tap to throw more. [Details](#diwali-fireworks-and-holi-colour)
- **Santa's sleigh:** Santa and four reindeer fly past at Christmas. Add `santa` to turn him on. [Details](#santas-sleigh)

New Year, Diwali and Holi work without any setup. These animations are for the web; React Native shows each event's particles and decorations instead.

## Pictures

| New Year battle | Santa's sleigh |
| --- | --- |
| ![New Year effect: two warriors made of glowing dots, 2026 in pale blue and 2027 in gold, charging with swords raised](docs/images/new-year.png) | ![Santa's sleigh and four reindeer flying across a page while snow falls](docs/images/santa.png) |

| Diwali | Eid al-Fitr |
| --- | --- |
| ![Diwali effect: fireworks, falling marigold petals, hanging marigolds and a row of lit lamps](docs/images/diwali.png) | ![Eid al-Fitr effect: lanterns, crescents and falling stars](docs/images/eid-al-fitr.png) |
| **Hanukkah** (one more candle each night) | **Holi** |
| ![Hanukkah effect: a menorah with all candles lit](docs/images/hanukkah.png) | ![Holi effect: bursts and splashes of colour, falling drops and bowls of coloured powder](docs/images/holi.png) |
| **Easter** | **Good Friday** (solemn days stay quiet) |
| ![Easter effect: painted eggs, a lily and falling petals](docs/images/easter.png) | ![Good Friday: a small banner and a single candle](docs/images/good-friday.png) |

## Install

```bash
npm install festive-screen-effects
```

### React

```jsx
import { FestiveEffects } from 'festive-screen-effects/react';

export default function App() {
  return (
    <>
      <FestiveEffects />
      <YourApp />
    </>
  );
}
```

### Next.js

Add it to `app/layout.tsx`, or to `pages/_app.tsx`. It is already a client component and renders nothing on the server.

```jsx
import { FestiveEffects } from 'festive-screen-effects/next';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <FestiveEffects />
      </body>
    </html>
  );
}
```

A server component cannot pass functions, so put `<FestiveEffects onToggle={...} />` in your own `'use client'` file.

### Vue 3

```vue
<script setup>
import { FestiveEffects } from 'festive-screen-effects/vue';
</script>

<template>
  <FestiveEffects :options="{ intensity: 0.8 }" />
  <RouterView />
</template>
```

### Angular (16 or later)

```ts
// app.config.ts
import { provideFestiveEffects } from 'festive-screen-effects/angular';

export const appConfig = {
  providers: [provideFestiveEffects({ intensity: 0.8 })],
};
```

To control it from a component: `inject(FESTIVE_EFFECTS)?.turnOff()`. `FESTIVE_EFFECTS` comes from the same import.

### Plain JavaScript

```js
import { createFestiveEffects } from 'festive-screen-effects';

const effects = createFestiveEffects({ intensity: 0.8 });
```

Or with one script tag and no build step:

```html
<script src="https://cdn.jsdelivr.net/npm/festive-screen-effects" data-auto></script>
```

Without `data-auto`, call `FestiveEffects.createFestiveEffects({ ... })` yourself.

### React Native

Put it last inside your root view.

```jsx
import { FestiveEffects } from 'festive-screen-effects/native';
import { SvgXml } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function App() {
  return (
    <View style={{ flex: 1 }}>
      <YourApp />
      <FestiveEffects SvgXml={SvgXml} storage={AsyncStorage} theme="light" />
    </View>
  );
}
```

`SvgXml` and `storage` are optional. Without `SvgXml` you get the moving particles and the banner, but no drawn decorations. Without `storage` the user's choice lasts until the app closes.

## Turning effects off

Visitors see a "Turn off" button whenever an effect is showing. After pressing it they see "Turn effects on" instead. The choice is saved in `localStorage` (or your `storage` in React Native).

To use your own switch, hide the built-in one:

```js
const effects = createFestiveEffects({ userControl: false });
effects.turnOff();
effects.turnOn();
effects.isOn();
```

In React, `useFestiveEffects(options)` returns a ref to the same controller. In React Native, import `turnOff` and `turnOn` from `festive-screen-effects/native`.

If you hide the button, please give visitors another way to turn effects off.

## Options

React and React Native take these as props. Vue takes them in `options`.

| Option | Default | What it does |
| --- | --- | --- |
| `enabled` | `true` | Your own master switch |
| `intensity` | `1` | From `0.2` to `2` |
| `position` | `'both'` | Decorations: `'both'`, `'top'`, `'bottom'` or `'none'` |
| `date` | today | Preview a date, such as `'2027-12-25'` |
| `event` | none | Always show one event, such as `'diwali'`, or `'winter'` |
| `events` | all on | `{ purim: false }` |
| `religions` | all on | `{ hindu: false }` (`christian`, `hindu`, `jewish`, `muslim`) |
| `dates` | 2027 | Dates for later years, or corrections |
| `shiftDays` | none | Move dates: `{ muslim: 1 }` |
| `customEvents` | none | Your own events |
| `winter` | none | Extra snow every year: `{ from: '12-15', to: '01-10' }` |
| `banner` | `true` | Show the greeting |
| `userControl` | `true` | Show the off and on button |
| `turnSeconds` | `20` | How often events that share a date swap |
| `labels` | English | `{ turnOff: '...', turnOn: '...', replay: '...' }` |
| `onToggle` | none | Called with `true` or `false` |
| `storageKey` | `'festive-effects'` | Name used to save the visitor's choice |

Web only:

| Option | Default | What it does |
| --- | --- | --- |
| `snowPile` | none | Snow and snowmen on an element (see below) |
| `bursts` | `true` | Fireworks at Diwali and thrown colour at Holi (see below) |
| `battle` | `true` | The New Year battle (see below) |
| `santa` | `false` | Santa's sleigh flying past (see below) |
| `theme` | `'auto'` | `'light'` or `'dark'`, if the page colour is detected wrongly |
| `remember` | `true` | Save the visitor's choice |
| `container` | page | Draw inside one positioned element |
| `zIndex` | `9999` | Layer order |
| `nonce` | none | For a strict Content Security Policy |

React Native only: `SvgXml`, `storage`, `theme` (`'light'` or `'dark'`) and `insets` (`{ top, bottom }`, for notches).

### Snow pile and snowmen

Snow falls on Dec 25 and Jan 7, and on your `winter` dates. To pile it on an element:

```js
createFestiveEffects({ snowPile: '#message' });
createFestiveEffects({ snowPile: { target: '#message', snowmen: false, makeRoom: false } });
```

`target` can be a selector, an element or a function, such as `() => ref.current`. The element gets extra top margin so the snowmen do not cover what is above it. Set `makeRoom: false` to stop that.

In React Native, wrap the element: `<SnowPile SvgXml={SvgXml}><TextInput /></SnowPile>`.

### Diwali fireworks and Holi colour

At Diwali, fireworks go up about once a second above the falling marigold petals and the row of diyas. At Holi, bursts of gulal open among falling drops of colour. A tap or click anywhere adds one more. Your page stays visible, and its links, buttons and scrolling work as usual. To see them today, add `event="diwali"` or `event="holi"`.

```jsx
<FestiveEffects bursts={{ every: [2, 4], tap: false }} /> // calmer, and only on the timer
<FestiveEffects bursts={false} /> // none
```

They stop with the "Turn off" button and are not shown to visitors who prefer reduced motion. Your own events can use them too: add `bursts: 'fireworks'` or `bursts: 'colour'`. They are not in the React Native version, which shows the petals, drops and decorations.

### New Year battle

On 31 December and 1 January, glowing dots gather into the old year and the new year, turn into two warriors and fight. The new year wins, grows in the centre, then drifts away after a few seconds so your page is clear again, and fireworks follow. The years are worked out from the date. The banner counts down to midnight in the visitor's own time. To see it today, add `event="new-year"`.

It plays once per visit, and the banner has a Replay button. Use `battle="always"` to play it on every page load, or `battle={false}` to leave it out. To switch off the whole event, use `events={{ 'new-year': false }}`. Visitors who prefer reduced motion see the greeting, countdown and decorations only. The battle loads only when it is needed, and is not in the React Native version. Its numerals are drawn from [Fraunces](https://github.com/undercasetype/Fraunces) (SIL Open Font License 1.1).

### Santa's sleigh

Santa and four reindeer cross the screen every so often. He is off until you ask for him:

```jsx
<FestiveEffects santa />
```

He flies on Dec 25 and Jan 7, and on your `winter` dates when no other event is showing. To see him today, add `event="christmas"`.

Pass an object to change how he flies. Times are in seconds:

```jsx
<FestiveEffects
  santa={{
    delay: 4, // before the first flight
    duration: [12, 15], // one crossing, random between the two
    pause: [15, 25], // between flights
    direction: 'alternate', // or 'ltr', 'rtl'
    altitude: [0.13, 0.22], // height, as a fraction of the screen from the top
    clearTop: 72, // pixels kept free for your navigation
    clearBottom: 200, // pixels kept free for a heading near the bottom (default 0)
    section: '#hero', // only while this element is on screen (default: always)
  }}
/>
```

He flies in front of the snow, never blocks clicks, stops with the "Turn off" button, and is not shown to visitors who prefer reduced motion. Effects are drawn over your page, so set `zIndex` below your navigation's to keep it in front of him. The artwork (about 7 KB compressed) is a separate file that loads only when Santa is on; the `<script>` version always includes it. It is a `data:` image, so a strict Content Security Policy needs `img-src data:`. Santa is not in the React Native version.

### Full-screen pages

The repository also has three full-screen versions, each a single HTML file that works offline. Download one and open it in a browser. They are separate from the npm package.

- [`newyear.html`](https://github.com/es-77/festive-effects/blob/master/newyear.html): the New Year battle on a night sky. It has an extra scene that is not in the package: a small 2026 comes back to ask "Still here?", and the winner chases it away with a whip.
- [`diwali.html`](https://github.com/es-77/festive-effects/blob/master/diwali.html): fireworks and diyas.
- [`holi.html`](https://github.com/es-77/festive-effects/blob/master/holi.html): clouds and splashes of colour.

Each has a "Turn off" button and respects reduced motion.

### Dates for later years

New Year, Epiphany, Orthodox Christmas and Christmas repeat every year. **The other events only have 2027 dates**, so add new ones each year:

```js
createFestiveEffects({
  dates: {
    easter: ['2028-04-16'],
    'eid-al-fitr': ['2027-03-09'], // corrects 2027 after the moon sighting
    passover: [['2028-04-10', '2028-04-18']],
  },
});
```

Your dates replace the built-in ones for the same year only. Check them against a calendar you trust. Jewish events start on the evening of the first date listed, but the effect shows for that whole day.

### Custom events

```js
createFestiveEffects({
  customEvents: [{
    id: 'founders-day',
    name: 'Founders Day',
    greeting: 'Happy Founders Day',
    dates: ['06-01'], // every year
    hang: ['star', 'bell'],
    particles: [{ kind: 'star', motion: 'fall', count: 30, size: [4, 8], speed: [20, 40], colors: ['#e8b93f'] }],
  }],
});
```

`artNames` lists every drawing you can use. Set `solemn: true` for a day of mourning: festive events and snow are then hidden on that date.

### Event ids

- **Christian:** `epiphany`, `orthodox-christmas`, `ash-wednesday`, `maundy-thursday`, `good-friday`, `easter`, `orthodox-easter`, `ascension`, `pentecost`, `christmas`
- **Hindu:** `makar-sankranti`, `vasant-panchami`, `maha-shivaratri`, `holi`, `ram-navami`, `hanuman-jayanti`, `janmashtami`, `navaratri`, `diwali`
- **Jewish:** `tu-bishvat`, `purim`, `passover`, `shavuot`, `rosh-hashanah`, `yom-kippur`, `sukkot`, `shemini-atzeret`, `simchat-torah`, `hanukkah`
- **Muslim:** `ramadan`, `laylat-al-qadr`, `eid-al-fitr`, `eid-al-adha`, `islamic-new-year`, `ashura`, `mawlid`
- **Everyone:** `new-year`

## Development

```bash
npm install
npm test
npm run typecheck
npm run build
```

## Publishing to npm

1. Sign in: `npm login`.
2. Raise the version: `npm version patch` (or `minor`, `major`).
3. See what will be uploaded: `npm pack --dry-run`.
4. Publish: `npm publish`. This runs the type check, tests and build first.

For the demo page, push to GitHub, then open Settings, Pages, and choose the `master` branch and the `/docs` folder.

## Author

Created by **Emmanuel Saleem**.

- [GitHub](https://github.com/es-77)

## License

MIT, Emmanuel Saleem
