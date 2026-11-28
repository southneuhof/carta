<script lang="ts">
import type { TabsListProps as RootProps } from 'reka-ui'
import type { ClassValue } from '../../lib/cn'

export interface TabsListProps extends Omit<RootProps, 'asChild'> {
  class?: ClassValue
}
</script>

<script setup lang="ts">
import { TabsIndicator, TabsList as Root, useForwardProps } from 'reka-ui'
import { inject } from 'vue'
import { cn } from '../../lib/cn'
import { tabsContext } from './context'

const { class: className, ...props } = defineProps<TabsListProps>()
const forwarded = useForwardProps(props)
const context = inject(tabsContext)
</script>

<template>
  <Root
    v-bind="forwarded"
    data-slot="tabs-list"
    :class="cn(
      'relative flex items-stretch bg-surface border-outline-variant',
      context?.orientation === 'vertical' ? 'flex-col overflow-y-auto border-e' : 'overflow-x-auto border-b',
      className,
    )"
  >
    <slot />
    <TabsIndicator
      data-slot="tabs-indicator"
      :class="cn(
        'absolute bg-primary duration-(--md-sys-motion-spring-default-spatial-duration) ease-m3-default-spatial',
        context?.orientation === 'vertical'
          ? [
            'end-0 top-0 h-[var(--reka-tabs-indicator-size)] translate-y-[var(--reka-tabs-indicator-position)] transition-[translate,height]',
            context.variant === 'primary' ? 'w-[3px] rounded-s-full' : 'w-[2px]',
          ]
          : [
            'bottom-0 left-0 w-[var(--reka-tabs-indicator-size)] translate-x-[var(--reka-tabs-indicator-position)] transition-[transform,translate,width]',
            context?.variant === 'secondary' ? 'h-[2px]' : 'h-[3px] rounded-t-full',
          ],
      )"
    />
  </Root>
</template>
