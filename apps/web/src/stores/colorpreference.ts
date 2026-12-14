import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { storage } from '@southneuhof/utilities/storage'

type ColorMode = 'light' | 'dark'

const value = ref<ColorMode>(document.documentElement.classList.contains('dark') ? 'dark' : 'light')

watch(
  value,
  (newValue) => {
    document.documentElement.classList.toggle('dark', newValue === 'dark')
    document.documentElement.classList.toggle('light', newValue === 'light')
  },
  { immediate: true }
)

export const useColorPreference = defineStore('colorPreference', () => {
  function set(mode: ColorMode) {
    value.value = mode
    storage.localStorage.set('colorPreference', value.value)
  }

  function toggle() {
    set(value.value === 'light' ? 'dark' : 'light')
  }

  return { value, set, toggle }
})
