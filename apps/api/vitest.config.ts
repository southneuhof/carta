import { fileURLToPath } from 'node:url'
import { configDefaults, defineConfig } from 'vitest/config'

const mockedSpecs = ['src/__tests__/files.spec.ts']

export default defineConfig({
  test: {
    experimental: {
      fsModuleCache: true,
      fsModuleCachePath: fileURLToPath(new URL('./node_modules/.cache/vitest', import.meta.url)),
    },
    fileParallelism: false,
    pool: 'threads',
    testTimeout: 15000,
    projects: [
      {
        extends: true,
        test: {
          name: 'shared',
          isolate: false,
          exclude: [...configDefaults.exclude, ...mockedSpecs],
        },
      },
      {
        extends: true,
        test: {
          name: 'isolated',
          isolate: true,
          include: mockedSpecs,
        },
      },
    ],
  },
})
