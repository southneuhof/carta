<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { FormView, useResourceRuntime } from '@southneuhof/loom'
import { users as resource } from '../users.resource'

const users = resource.bind(useResourceRuntime())

// Not listed in the parent tab array, so it is reachable from the update
// control and by URL, but is never a tab.

const route = useRoute('settings-users-edit')
const userId = computed(() => route.params.userId)
const form = computed(() => {
  const page = users.update({ id: userId.value })
  return {
    ...page,
    form: {
      ...page.form,
      resolve(record: object) {
        const form = page.form.resolve(record)
        return {
          ...form,
          submit: async (...args: Parameters<typeof form.submit>) => {
            const current = await users.detail({ id: userId.value }).detail.load({ searchParameters: {} })
            if (!current) throw new Error('User not found.')
            const [input] = args
            if (current.statusCode === 'active' && input.statusCode && input.statusCode !== 'active' && !window.confirm('Disabling this user will end all active sessions. Continue?'))
              throw new Error('Status change cancelled.')
            return form.submit(...args)
          },
        }
      },
    },
  }
})
</script>

<template>
  <FormView v-bind="form" title="Edit User" />
</template>
