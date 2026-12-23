# festive-effects, by Emmanuel Saleem

**festive-effects** by Emmanuel Saleem shows gentle screen effects, such as snow, lanterns, lamps and petals, automatically on Christian, Hindu, Jewish and Muslim event days. It works in React, Next.js, Vue, Angular, plain JavaScript and React Native.

- No runtime dependencies.
- Never blocks clicks or typing.
- Visitors can turn it off with one button, and their choice is remembered.
- Pauses in hidden tabs and respects reduced motion.
- Original artwork using symbols only. Solemn days get a small banner and a very quiet effect.

[See the demo](https://YOUR_GITHUB_USERNAME.github.io/festive-effects/)

![Christmas effect: falling snow, ornaments, fir trees and three snowmen standing on a text box](docs/images/christmas.png)

## Pictures

| Diwali | Eid al-Fitr |
| --- | --- |
| ![Diwali effect: a row of lit lamps and hanging marigolds](docs/images/diwali.png) | ![Eid al-Fitr effect: lanterns, crescents and falling stars](docs/images/eid-al-fitr.png) |
| **Hanukkah** (one more candle each night) | **Holi** |
| ![Hanukkah effect: a menorah with all candles lit](docs/images/hanukkah.png) | ![Holi effect: soft clouds of colour and bowls of coloured powder](docs/images/holi.png) |
| **Easter** | **Good Friday** (solemn days stay quiet) |
| ![Easter effect: painted eggs, a lily and falling petals](docs/images/easter.png) | ![Good Friday: a small banner and a single candle](docs/images/good-friday.png) |

## Install

```bash
npm install festive-effects
```

### React

```jsx
import { FestiveEffects } from 'festive-effects/react';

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
import { FestiveEffects } from 'festive-effects/next';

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
import { FestiveEffects } from 'festive-effects/vue';
</script>

<template>
  <FestiveEffects :options="{ intensity: 0.8 }" />
  <RouterView />
</template>
```

### Angular (16 or later)

```ts
// app.config.ts
import { provideFestiveEffects } from 'festive-effects/angular';

export const appConfig = {
  providers: [provideFestiveEffects({ intensity: 0.8 })],
};
```

To control it from a component: `inject(FESTIVE_EFFECTS)?.turnOff()`. `FESTIVE_EFFECTS` comes from the same import.

### Plain JavaScript

```js
import { createFestiveEffects } from 'festive-effects';

const effects = createFestiveEffects({ intensity: 0.8 });
```

Or with one script tag and no build step:

```html
<script src="https://cdn.jsdelivr.net/npm/festive-effects" data-auto></script>
```

Without `data-auto`, call `FestiveEffects.createFestiveEffects({ ... })` yourself.

### React Native

Put it last inside your root view.

```jsx
import { FestiveEffects } from 'festive-effects/native';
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

In React, `useFestiveEffects(options)` returns a ref to the same controller. In React Native, import `turnOff` and `turnOn` from `festive-effects/native`.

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
| `labels` | English | `{ turnOff: '...', turnOn: '...' }` |
| `onToggle` | none | Called with `true` or `false` |
| `storageKey` | `'festive-effects'` | Name used to save the visitor's choice |

Web only:

| Option | Default | What it does |
| --- | --- | --- |
| `snowPile` | none | Snow and snowmen on an element (see below) |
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

### Dates for later years

Epiphany, Orthodox Christmas and Christmas repeat every year. **The other events only have 2027 dates**, so add new ones each year:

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

## Development

```bash
npm install
npm test
npm run typecheck
npm run build
```

## Publishing to npm

1. Set your links: `npm run set-links -- <github-username> <https://your-portfolio>`. Publishing stops if you skip this.
2. Check that the name is free: `npm view festive-effects`. A 404 error means it is. If it is taken, change `name` in `package.json`.
3. Sign in: `npm login`.
4. See what will be uploaded: `npm pack --dry-run`.
5. Publish: `npm publish`. This runs the type check, tests and build first.
6. For later releases, run `npm version patch` (or `minor`, `major`), then `npm publish`.

For the demo page, push to GitHub, then open Settings, Pages, and choose the `main` branch and the `/docs` folder.

## Author

Created by **Emmanuel Saleem**.

- [GitHub](https://github.com/YOUR_GITHUB_USERNAME)
- [Portfolio](https://YOUR_PORTFOLIO_URL)

## License

MIT, Emmanuel Saleem
