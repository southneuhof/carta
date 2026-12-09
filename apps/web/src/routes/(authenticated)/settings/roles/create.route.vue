<script setup lang="ts">
import { FormView, useResourceRuntime } from '@southneuhof/loom'
import { roles as resource } from './roles.resource'

const roles = resource.bind(useResourceRuntime())
</script>

<template>
  <FormView v-bind="roles.create()" title="Create Role" />
</template>
