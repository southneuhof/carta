<script setup lang="ts">
import { ListView, useResourceRuntime } from '@southneuhof/loom'
import { roles as resource } from './roles.resource'

const roles = resource.bind(useResourceRuntime())
</script>

<template>
  <ListView v-bind="roles.list()" title="Roles" />
</template>
