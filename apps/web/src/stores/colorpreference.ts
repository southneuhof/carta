import { reactive, watch } from 'vue'
import { storage } from '@southneuhof/utilities/storage'

type ColorMode = 'light' | 'dark'

const state = reactive({
  value: (document.documentElement.classList.contains('dark') ? 'dark' : 'light') as ColorMode,
  set(mode: ColorMode) {
    state.value = mode
    storage.localStorage.set('colorPreference', mode)
  },
  toggle() {
    state.set(state.value === 'light' ? 'dark' : 'light')
  },
})

watch(
  () => state.value,
  (mode) => {
    document.documentElement.classList.toggle('dark', mode === 'dark')
    document.documentElement.classList.toggle('light', mode === 'light')
  },
  { immediate: true }
)

export function useColorPreference() {
  return state
}
