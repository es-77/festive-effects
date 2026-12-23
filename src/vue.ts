import { defineComponent, onBeforeUnmount, onMounted, toValue, watch, type MaybeRefOrGetter, type PropType } from 'vue';
import { createFestiveEffects, type FestiveEffects as Controller, type FestiveOptions } from './index';

export * from './index';

/** Runs the effects while the component is mounted. Options may be a ref, a getter or a plain object. */
export function useFestiveEffects(options: MaybeRefOrGetter<FestiveOptions> = {}) {
  let controller: Controller | null = null;
  onMounted(() => { controller = createFestiveEffects({ ...toValue(options) }); });
  watch(() => toValue(options), (next) => controller?.setOptions({ ...next }), { deep: true });
  onBeforeUnmount(() => { controller?.destroy(); controller = null; });
  return { turnOff: () => controller?.turnOff(), turnOn: () => controller?.turnOn(), isOn: () => controller?.isOn() ?? false };
}

/** <FestiveEffects :options="{ intensity: 0.8 }" /> */
export const FestiveEffects = defineComponent({
  name: 'FestiveEffects',
  props: { options: { type: Object as PropType<FestiveOptions>, default: () => ({}) } },
  setup(props, { expose }) {
    expose(useFestiveEffects(() => props.options));
    return () => null;
  },
});
export default FestiveEffects;
