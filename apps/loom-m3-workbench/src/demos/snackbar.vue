<script setup lang="ts">
import { Button } from '@southneuhof/loom-m3-vue/components/button/index'
import { Snackbar } from '@southneuhof/loom-m3-vue/components/snackbar/index'
import { ref } from 'vue'

const notices = {
  saved: { message: 'Changes saved', duration: 4000 },
  archived: { message: 'Draft archived', actionLabel: 'Undo', duration: 0 },
  restored: { message: 'Draft restored', duration: 4000 },
}
const notice = ref<keyof typeof notices>('saved')
const snackbarOpen = ref(false)

function showNotice(next: keyof typeof notices) {
  notice.value = next
  snackbarOpen.value = true
}
</script>

<template>
  <div class="grid gap-5">
    <div class="flex flex-wrap items-center gap-3">
      <Button variant="tonal" @click="showNotice('saved')">Save changes</Button>
      <Button variant="outlined" @click="showNotice('archived')">Archive draft</Button>
    </div>
    <div class="min-h-16">
      <Snackbar
        :key="notice"
        v-model:open="snackbarOpen"
        v-bind="notices[notice]"
        closable
        @action="showNotice('restored')"
      />
    </div>
  </div>
</template>
