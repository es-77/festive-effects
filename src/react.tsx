import { useEffect, useRef } from 'react';
import { createFestiveEffects, type FestiveEffects as Controller, type FestiveOptions } from './index';

export * from './index';

/** Runs the effects while the component is mounted. The returned ref holds the controller (turnOff, turnOn...). */
export function useFestiveEffects(options: FestiveOptions = {}) {
  const controller = useRef<Controller | null>(null);
  useEffect(() => {
    const c = createFestiveEffects(options);
    controller.current = c;
    return () => { c.destroy(); controller.current = null; };
    // Later option changes are applied below without a restart.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { controller.current?.setOptions(options); });
  return controller;
}

/** Renders nothing itself; the effects are drawn over the page after mounting. */
export function FestiveEffects(props: FestiveOptions): null {
  useFestiveEffects(props);
  return null;
}
export default FestiveEffects;
