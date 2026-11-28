import { computed, onMounted, onUpdated, ref, useTemplateRef } from 'vue'
import type { Component, ComponentPublicInstance, Ref } from 'vue'
import type { ClassValue } from './cn'

export interface ActionButtonProps {
  toggle?: boolean
  disabled?: boolean
  as?: string | Component
  asChild?: boolean
  type?: 'button' | 'submit' | 'reset'
  class?: ClassValue
}

export function useActionButton(
  props: ActionButtonProps,
  selected: Ref<boolean>,
  emitClick: (event: MouseEvent) => void,
) {
  const primitive = useTemplateRef<ComponentPublicInstance>('primitive')
  const usesChild = computed(() => props.asChild || props.as === 'template')
  const renderedButton = ref<boolean>()

  function readElement() {
    renderedButton.value = primitive.value?.$el instanceof HTMLButtonElement
  }

  onMounted(readElement)
  onUpdated(readElement)

  const isButton = computed(() => renderedButton.value ?? (!usesChild.value && props.as === 'button'))

  function onClick(event: MouseEvent) {
    if (props.disabled) {
      event.preventDefault()
      event.stopImmediatePropagation()
      return
    }

    if (props.toggle) selected.value = !selected.value
    emitClick(event)
  }

  return { usesChild, isButton, onClick }
}
