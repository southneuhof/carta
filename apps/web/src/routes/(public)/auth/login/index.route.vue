<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { clearIdentity, refreshIdentity } from '@/framework/identity'
import Logo from '@/assets/corporate/common/Logo.vue'
import { resolvePostLoginRoute } from '@/router/navigation'
import { consumePostLoginRedirect } from '@/utils/post-login-redirect'
import { Button, Card } from '@southneuhof/loom-m3-vue'
import { Toast, Loader, TextInput, PasswordInput } from '@southneuhof/loom'
import { api, ApiError } from '@/framework/api'

const router = useRouter()
const loading = ref(false)
const formData = ref({ email: '', password: '' })
const loginError = ref('')

async function rejectLogin(message: string, signOut: boolean) {
  if (signOut) {
    clearIdentity()
    await api.call('POST', '/api/auth/sign-out').catch(() => {})
  }
  loginError.value = message
}

async function login() {
  loading.value = true
  loginError.value = ''
  let signedIn = false
  try {
    const data = await api.call('POST', '/api/auth/sign-in/email', { body: formData.value })
    if (!data?.user) return await rejectLogin('Invalid email or password.', false)
    signedIn = true
    if (!(await refreshIdentity())) return await rejectLogin('Failed to load application access. Please try again.', true)
    const destination = resolvePostLoginRoute(router, consumePostLoginRedirect())
    if (!destination) return await rejectLogin('This account has no accessible pages.', true)
    await router.push(destination)
  } catch (error) {
    const invalidCredentials = !signedIn && error instanceof ApiError && Boolean(error.status && error.status >= 400 && error.status < 500 && !error.postWrite)
    const message = invalidCredentials ? 'Invalid email or password.' : signedIn ? 'Failed to load application access. Please try again.' : 'Cannot reach the server. Please try again.'
    await rejectLogin(message, signedIn)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <Card variant="filled" class="bg-surface-container flex flex-col gap-16 p-8">
    <div class="flex flex-row items-center gap-8"><Logo class="w-16" /></div>
    <div class="flex flex-col gap-4">
      <div class="text-lg">Welcome to</div>
      <div class="text-4xl font-bold">Carta</div>
    </div>
    <form class="flex flex-col items-center gap-4" @submit.prevent="login">
      <TextInput class="w-full" :model-value="formData.email" @update:model-value="(value) => (formData.email = String(value))" label="Email" required />
      <PasswordInput class="w-full" :model-value="formData.password" @update:model-value="(value) => (formData.password = String(value))" label="Password" required />
      <Button v-if="!loading" type="submit" class="mt-6 w-full">Login</Button>
      <Button v-else disabled variant="tonal" class="mt-6 w-full"><Loader size="sm" class="size-5" /></Button>
    </form>
    <div v-if="loginError" class="flex w-full items-center justify-center">
      <Toast type="error">{{ loginError }}</Toast>
    </div>
    <div class="text-center text-muted">Company Ltd.</div>
  </Card>
</template>
