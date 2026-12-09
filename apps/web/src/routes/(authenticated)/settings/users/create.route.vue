<script setup lang="ts">
import { FormView, useResourceRuntime } from '@southneuhof/loom'
import { users as resource } from './users.resource'

const users = resource.bind(useResourceRuntime())
</script>

<template><FormView v-bind="users.create()" title="Create User" /></template>
