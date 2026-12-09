<script setup lang="ts">
import { ListView, useResourceRuntime } from '@southneuhof/loom'
import { permissionResource as resource } from './permissions.resource'

const permissionResource = resource.bind(useResourceRuntime())
</script>
<template><ListView v-bind="permissionResource.list()" title="Permissions" /></template>
