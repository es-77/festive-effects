// @vitest-environment node
import { expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { createFestiveEffects } from '../src/index';
import Effects from '../src/next';

it('is safe on a server', () => {
  expect(typeof document).toBe('undefined');
  expect(renderToString(<main>Hi<Effects event="diwali" /></main>)).toBe('<main>Hi</main>');
  const c = createFestiveEffects({ date: '2027-10-29' });
  expect(c.getSchedule().events[0].event.id).toBe('diwali'); c.turnOff(); c.destroy();
});
