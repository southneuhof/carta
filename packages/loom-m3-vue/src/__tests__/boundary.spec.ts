import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'vue/compiler-sfc'
import ts from 'typescript'
import { expect, it } from 'vitest'

const forbidden = /^(?:(?:reka(?:-ui)|react|react-dom|astro|@astrojs\/[^/]+|@ui-sdk\/(?:react|web))(?:\/|$)|astro:)/

it('keeps incompatible framework imports out of the Vue source', () => {
  const violations: string[] = []

  const files = globSync('src/**/*.{vue,ts,tsx,cts,mts,js,jsx,cjs,mjs,css}', { withFileTypes: true })

  for (const entry of files) {
    if (!entry.isFile()) continue
    const path = join(entry.parentPath, entry.name)
    const source = readFileSync(path, 'utf8')
    function checkImport(specifier: string) {
      if (forbidden.test(specifier)) violations.push(`${path} imports ${specifier}`)
    }

    function checkStyles(css: string) {
      for (const [, quoted, unquoted] of css.matchAll(/@import\s+(?:url\(\s*)?(?:["']([^"']+)["']|([^\s);]+))/g)) {
        const specifier = quoted ?? unquoted
        if (specifier) checkImport(specifier.replace(/^~/, ''))
      }
    }

    if (path.endsWith('.css')) {
      checkStyles(source)
      continue
    }

    const descriptor = path.endsWith('.vue') ? parse(source, { filename: path }).descriptor : undefined
    const scripts = descriptor
      ? [descriptor.script, descriptor.scriptSetup].flatMap(block => block ? [block.content] : [])
      : [source]

    if (descriptor) {
      for (const block of [descriptor.script, descriptor.scriptSetup, descriptor.template, ...descriptor.styles, ...descriptor.customBlocks]) {
        if (block?.src) checkImport(block.src)
      }
      for (const style of descriptor.styles) checkStyles(style.content)
    }

    for (const script of scripts) {
      const file = ts.createSourceFile(path, script, ts.ScriptTarget.Latest, true)

      function visit(node: ts.Node): void {
        let specifier: ts.Node | undefined
        if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) specifier = node.moduleSpecifier
        if (ts.isExternalModuleReference(node)) specifier = node.expression
        if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) specifier = node.argument.literal
        if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword
          || (ts.isIdentifier(node.expression) && node.expression.text === 'require'))) {
          specifier = node.arguments[0]
        }

        if (specifier && ts.isStringLiteralLike(specifier)) checkImport(specifier.text)
        ts.forEachChild(node, visit)
      }

      visit(file)
    }
  }

  expect(violations).toEqual([])
})

it('keeps incompatible framework dependencies out of the package manifest', () => {
  const manifest = JSON.parse(readFileSync('package.json', 'utf8'))
  const sections = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']
  const dependencies = sections.flatMap(section => Object.entries(manifest[section] ?? {}))
  const violations = dependencies.filter(([name, version]) =>
    forbidden.test(name) || (typeof version === 'string' && version.startsWith('npm:') && forbidden.test(version.slice(4).replace(/@[^@]+$/, ''))),
  )

  expect(violations).toEqual([])
})
