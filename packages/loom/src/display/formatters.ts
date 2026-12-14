import { hasInjectionContext, inject, type InjectionKey } from 'vue'
import { createDisplayFormatters, type DisplayFormatterOptions, type DisplayFormatters } from '@southneuhof/utilities/parse'

export { createDisplayFormatters, type DisplayFormatterOptions, type DisplayFormatters }

const defaults = createDisplayFormatters({ locale: 'en-US', currency: 'USD' })
export const displayFormattersKey: InjectionKey<DisplayFormatters> = Symbol.for('loom-display-formatters')
export const useDisplayFormatters = () => (hasInjectionContext() ? inject(displayFormattersKey, defaults) : defaults)
