<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { Button, Card } from '@southneuhof/loom-m3-vue'
import { Loader, PasswordInput, TextInput, Toast } from '@southneuhof/loom'
import Logo from '@/assets/corporate/common/Logo.vue'
import { api, ApiError } from '@/framework/api'
import { clearIdentity, refreshIdentity } from '@/framework/identity'
import { markSetupComplete } from '@/framework/setup'
import { resolvePostLoginRoute } from '@/router/navigation'
import { consumePostLoginRedirect } from '@/utils/post-login-redirect'

const router = useRouter()
const name = ref('')
const email = ref('')
const password = ref('')
const loading = ref(false)
const message = ref('')
const setupError = 'Unable to create the administrator. Check your details and try again.'
const signInError = 'Account created. Sign in to continue.'
const loginRoute = { name: 'auth-login' } as const

async function createAdministrator() {
  if (loading.value) return
  loading.value = true
  message.value = ''
  let created = false
  let signedIn = false
  try {
    const result = await api.call('POST', '/api/setup', {
      body: { name: name.value, email: email.value, password: password.value },
    })
    markSetupComplete()
    created = true
    const session = await api.call('POST', '/api/auth/sign-in/email', {
      body: { email: result.user.email, password: password.value },
    })
    if (!session?.user) throw new Error(signInError)
    signedIn = true
    if (!(await refreshIdentity())) throw new Error(signInError)
    const destination = resolvePostLoginRoute(router, consumePostLoginRedirect())
    if (!destination) throw new Error(signInError)
    await router.replace(destination)
  } catch (error) {
    if (!created && error instanceof ApiError && error.status === 409) {
      markSetupComplete()
      await router.replace(loginRoute)
    } else {
      if (signedIn) {
        clearIdentity()
        await api.call('POST', '/api/auth/sign-out').catch(() => undefined)
      }
      message.value = created ? signInError : setupError
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <Card variant="filled" class="bg-surface-container-lowest flex flex-col gap-8 p-8">
    <Logo class="w-16" />
    <h1 class="text-3xl font-bold">Create administrator</h1>
    <form class="flex flex-col items-center gap-5" @submit.prevent="createAdministrator">
      <TextInput variant="filled" :model-value="name" @update:model-value="name = $event ?? ''" class="w-full" label="Name" autocomplete="name" required :disabled="loading" />
      <TextInput variant="filled" :model-value="email" @update:model-value="email = $event ?? ''" class="w-full" label="Email" type="email" autocomplete="email" required :disabled="loading" />
      <PasswordInput variant="filled" :model-value="password" @update:model-value="password = $event ?? ''" class="w-full" label="Password" autocomplete="new-password" required :disabled="loading" />
      <Button :disabled="loading" type="submit" class="mt-2 w-full">
        <Loader v-if="loading" size="sm" class="size-5" />
        <span :class="{ 'sr-only': loading }">Create administrator</span>
      </Button>
    </form>
    <Toast v-if="message" type="error">
      <span role="alert">
        {{ message }}
        <RouterLink v-if="message === signInError" :to="loginRoute" class="underline">Login</RouterLink>
      </span>
    </Toast>
  </Card>
</template>
