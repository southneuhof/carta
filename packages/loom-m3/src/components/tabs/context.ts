import type { InjectionKey } from 'vue'
import type { TabsProps } from './Tabs.vue'

export const tabsContext: InjectionKey<Readonly<Required<Pick<TabsProps, 'variant' | 'orientation'>>>> = Symbol('Tabs')
