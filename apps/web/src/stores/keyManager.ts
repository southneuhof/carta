import { ref } from 'vue'
import { defineStore } from 'pinia'

export const keyManager = defineStore('keyManager', () => {
  const value = ref<Record<string, boolean>>({})

  function triggerChange(key: string) {
    value.value[key] = value.value[key] === false
  }

  function destroy(key: string) {
    delete value.value[key]
  }

  function destroyAll() {
    value.value = {}
  }

  return { value, triggerChange, destroy, destroyAll }
})
