<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { FormView, useResourceRuntime } from '@southneuhof/loom'
import { users as resource } from '../users.resource'

const users = resource.bind(useResourceRuntime())

const route = useRoute('settings-users-edit')
const userId = computed(() => route.params.userId)
const form = computed(() => {
  const page = users.update({ id: userId.value })
  return {
    ...page,
    form: {
      ...page.form,
      resolve(...args: Parameters<typeof page.form.resolve>) {
        const form = page.form.resolve(...args)
        return {
          ...form,
          submit: async (input: Parameters<typeof form.submit>[0], scope: Parameters<typeof form.submit>[1]) => {
            if (form.initialData?.statusCode === 'active' && input.statusCode && input.statusCode !== 'active' && !window.confirm('Disabling this user will end all active sessions. Continue?'))
              throw new Error('Status change cancelled.')
            return form.submit(input, scope)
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
