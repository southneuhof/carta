<script setup lang="ts">
import { ListView, useResourceRuntime } from '@southneuhof/loom'
import { users as resource } from './users.resource'

const users = resource.bind(useResourceRuntime())
</script>

<template>
  <div>
    <ListView v-bind="users.list()" title="Users" />
  </div>
</template>
