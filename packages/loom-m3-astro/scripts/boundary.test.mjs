import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { test } from 'node:test'
import ts from 'typescript'

const components = new URL('../components/', import.meta.url)
const entry = new URL('../index.ts', import.meta.url)
const forbidden = /^(?:vue|reka(?:-ui)|@(?:vue|reka(?:-ui))\/[^/]+|@southneuhof\/loom-m3(?:-vue)?)(?:\/|$)/

function imports(source, file) {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  const specifiers = []
  function visit(node) {
    let specifier
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      specifier = node.moduleSpecifier
    } else if (ts.isCallExpression(node) && (
      node.expression.kind === ts.SyntaxKind.ImportKeyword ||
      (ts.isIdentifier(node.expression) && node.expression.text === 'require')
    )) {
      specifier = node.arguments[0]
    } else if (ts.isExternalModuleReference(node)) {
      specifier = node.expression
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
      specifier = node.argument.literal
    }
    if (specifier && ts.isStringLiteralLike(specifier)) specifiers.push(specifier.text)
    ts.forEachChild(node, visit)
  }
  visit(tree)
  return specifiers
}

test('the published Astro adapter has no Vue or Reka imports', async () => {
  const files = (await readdir(components, { recursive: true }))
    .filter(file => /\.(?:astro|[cm]?[jt]sx?)$/.test(file))
    .map(file => new URL(file, components))
  for (const file of [entry, ...files]) {
    const source = await readFile(file, 'utf8')
    const sections = file.pathname.endsWith('.astro')
      ? [
        source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '',
        ...Array.from(source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g), match => match[1]),
      ]
      : [source]
    for (const section of sections) {
      for (const specifier of imports(section, file.pathname)) {
        assert.doesNotMatch(specifier, forbidden, file.pathname)
        assert.notEqual(specifier, '@ui-sdk/web', file.pathname)
      }
    }
  }
})
