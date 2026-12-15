import { compileOpenApi, type FileRouteManifest } from '@southneuhof/sprindle'

export function compileApiContract(manifest: FileRouteManifest) {
  return compileOpenApi(manifest, { title: 'Carta API', version: '0.0.0' })
}
