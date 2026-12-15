import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const webDir = resolve(dirname(fileURLToPath(import.meta.url)), '../apps/web')
const { ESLint } = createRequire(resolve(webDir, 'package.json'))('eslint')
const eslint = new ESLint({ cwd: webDir })
const fixturePath = resolve(webDir, 'src/components/ComponentEnforcementFixture.vue')
const lint = async (source) => (await eslint.lintText(source, { filePath: fixturePath }))[0].messages

test('app Vue lint resolves components and reports native controls and replacements', async () => {
  const rules = new Set(['vue/no-undef-components', 'vue/component-name-in-template-casing', 'vue/no-restricted-syntax'])
  const clean = await lint(`<script setup>
import { Button, DetailView } from '@southneuhof/loom'
import { RouterLink } from 'vue-router'
</script>
<template><Button /><RouterLink to="/">Home</RouterLink><button>Native</button><input type="hidden" /><DetailView><template #controls /></DetailView></template>
`)
  assert.deepEqual(clean.filter((m) => rules.has(m.ruleId) && m.severity === 2), [])
  assert.equal(clean.filter((m) => m.ruleId === 'vue/no-restricted-syntax').length, 1)

  const unimported = (await lint('<template>\n  <Button />\n</template>\n')).filter((m) => m.ruleId === 'vue/no-undef-components' && m.severity === 2)
  assert.equal(unimported.length, 1)
  assert.match(unimported[0].message, /Button/)

  const reviewSource = `<script setup>
import { Button, Button as ButtonWidget, Form, ListView, DetailView } from '@southneuhof/loom'
const inputType = 'text'
</script>
<template>
  <Button />
  <button-widget />
  <button>Native</button>
  <input type="hidden" />
  <input type="text" />
  <input :type="inputType" />
  <input />
  <select />
  <textarea />
  <table />
  <form />
  <MissingWidget />
  <Form><template #actions /></Form>
  <ListView><template #row-actions-view /></ListView>
  <DetailView><template #controls /></DetailView>
</template>
`
  const messages = await lint(reviewSource)
  const lineOf = (fragment) => reviewSource.split('\n').findIndex((l) => l.includes(fragment)) + 1
  const warnings = messages.filter((m) => m.ruleId === 'vue/no-restricted-syntax')
  const undef = messages.filter((m) => m.severity === 2 && m.ruleId === 'vue/no-undef-components')
  const casing = messages.filter((m) => m.severity === 2 && m.ruleId === 'vue/component-name-in-template-casing')
  assert.equal(undef.length, 1)
  assert.match(undef[0].message, /MissingWidget/)
  assert.equal(casing.length, 1)
  assert.match(casing[0].message, /button-widget/)
  assert.equal(warnings.length, 10)
  for (const frag of ['<input type="text"', '<input :type="inputType"', '<input />', '<select', '<table', '<form', '#actions', '#row-actions-view']) {
    assert.equal(warnings.some((m) => m.line === lineOf(frag)), true)
  }
  for (const frag of ['type="hidden"', '#controls']) {
    assert.equal(warnings.some((m) => m.line === lineOf(frag)), false)
  }
})
