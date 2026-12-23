import { DestroyRef, ENVIRONMENT_INITIALIZER, InjectionToken, NgZone, PLATFORM_ID, inject, makeEnvironmentProviders, type EnvironmentProviders } from '@angular/core';
import { createFestiveEffects, type FestiveEffects, type FestiveOptions } from './index';

export * from './index';

/** Inject this to control the effects: `inject(FESTIVE_EFFECTS)?.turnOff()`. It is null while rendering on a server. */
export const FESTIVE_EFFECTS = new InjectionToken<FestiveEffects | null>('festive-effects');

/** Add to `providers` in your app config. Runs outside Angular's zone, so it never triggers change detection. */
export function provideFestiveEffects(options: FestiveOptions = {}): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: FESTIVE_EFFECTS,
      useFactory: () => {
        if (inject(PLATFORM_ID) !== 'browser') return null;
        const destroyRef = inject(DestroyRef);
        const effects = inject(NgZone).runOutsideAngular(() => createFestiveEffects(options));
        destroyRef.onDestroy(() => effects.destroy());
        return effects;
      },
    },
    { provide: ENVIRONMENT_INITIALIZER, multi: true, useValue: () => { inject(FESTIVE_EFFECTS); } },
  ]);
}
