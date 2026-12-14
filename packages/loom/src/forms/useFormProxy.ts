import { computed, type ShallowRef } from 'vue'
import type { FormExposed } from './contracts'

export function forwardableFormSlots(slots: Record<string, unknown>): string[] {
  return Object.keys(slots).filter((name) => name === 'loading' || name === 'load-error' || name.startsWith('input:'))
}

export function useFormProxy<TInput extends object, TOutput extends object, TResult, TContext extends object>(
  form: ShallowRef<FormExposed<TInput, TOutput, TResult, TContext> | null>,
) {
  return {
    draft: computed(() => form.value?.draft),
    dirty: computed(() => Boolean(form.value?.dirty)),
    submitting: computed(() => Boolean(form.value?.submitting)),
    submitPending: computed(() => Boolean(form.value?.submitPending)),
    postWriteError: computed(() => form.value?.postWriteError),
    validating: computed(() => Boolean(form.value?.validating)),
    inputPending: computed(() => Boolean(form.value?.inputPending)),
    validate: () => form.value?.validate(),
    reset: () => form.value?.reset(),
    refresh: () => form.value?.refresh(),
  }
}
