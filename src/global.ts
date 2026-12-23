/** Build for a plain <script> tag. Add `data-auto` to start without writing any JavaScript. */
import { createFestiveEffects } from './index';
export * from './index';

const script = typeof document !== 'undefined' ? (document.currentScript as HTMLScriptElement | null) : null;
if (script && script.dataset.auto !== undefined) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => createFestiveEffects());
  else createFestiveEffects();
}
