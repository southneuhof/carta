import { api } from '@/framework/api'

let setupComplete = false

export async function loadSetupStatus(): Promise<boolean> {
  if (setupComplete) return false
  try {
    const status = await api.call('GET', '/api/setup/status')
    if (status?.needsSetup === false) markSetupComplete()
    return !setupComplete && status?.needsSetup === true
  } catch {
    return false
  }
}

export function markSetupComplete() {
  setupComplete = true
}

export function resetSetupStatus() {
  setupComplete = false
}
