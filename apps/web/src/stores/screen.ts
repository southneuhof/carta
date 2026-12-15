import { ref } from 'vue'
import { defineStore } from 'pinia'

const names = ['xs', 'sm', 'md', 'lg', 'xl', '2xl']
const widths = [640, 768, 1024, 1280, 1536]

export const useScreenStore = defineStore('screen', () => {
  const state = ref(0)
  function set(value: number) {
    state.value = value
  }

  return {
    state,
    set,
    isAtLeast: (name: string) => state.value >= names.indexOf(name),
    isOrLess: (name: string) => state.value <= names.indexOf(name),
    handleResize: () => set(widths.filter((min) => window.innerWidth >= min).length),
  }
})
