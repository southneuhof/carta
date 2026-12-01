import { globSync, readFileSync } from 'node:fs'
import { basename, dirname, resolve, sep } from 'node:path'
import ts from 'typescript'
import { expect, it } from 'vitest'

const root = resolve('src')
const webRoot = resolve(root, 'web')
const forbiddenFramework = /^(?:vue|react|react-dom|reka(?:-ui)|astro|@ui-sdk\/(?:vue|react|web))(?:\/|$)/
const bridges = new Set(['tokens.css', 'theme.css', 'tailwind.css'])

it('keeps framework and Web integration imports out of neutral Core', () => {
  const imports: string[] = []

  for (const path of globSync('**/*.{ts,tsx,cts,mts,js,jsx,cjs,mjs}', { cwd: root })) {
    if (path.startsWith(`web${sep}`)) continue
    const file = ts.createSourceFile(path, readFileSync(resolve(root, path), 'utf8'), ts.ScriptTarget.Latest, true)

    function visit(node: ts.Node): void {
      let specifier: ts.Node | undefined
      if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) specifier = node.moduleSpecifier
      if (ts.isExternalModuleReference(node)) specifier = node.expression
      if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) specifier = node.argument.literal
      if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword
        || (ts.isIdentifier(node.expression) && node.expression.text === 'require'))) {
        specifier = node.arguments[0]
      }

      if (specifier && ts.isStringLiteralLike(specifier)) {
        const target = resolve(root, dirname(path), specifier.text)
        const webIntegration = specifier.text.startsWith('@southneuhof/loom-m3-core/web/')
          || (specifier.text.startsWith('.') && (target === webRoot || target.startsWith(`${webRoot}${sep}`)))
        if (webIntegration || forbiddenFramework.test(specifier.text)) imports.push(`${path} imports ${specifier.text}`)
      }
      ts.forEachChild(node, visit)
    }

    visit(file)
  }

  expect(imports).toEqual([])
})

it('keeps Tailwind directives and bridge imports out of pure CSS', () => {
  const styles = globSync('styles/**/*.css', { cwd: root })
  const pureStyles = new Set(styles.filter(path => !bridges.has(basename(path))).map(path => resolve(root, path)))
  const violations: string[] = []

  for (const path of pureStyles) {
    const css = readFileSync(path, 'utf8')
    for (const directive of css.matchAll(/@(theme|utility|apply)\b/g)) {
      violations.push(`${basename(path)} uses ${directive[0]}`)
    }
    for (const ref of css.matchAll(/@import\s+(?:url\(\s*)?["']([^"']+)["']/g)) {
      if (!pureStyles.has(resolve(dirname(path), ref[1]))) {
        violations.push(`${basename(path)} imports ${ref[1]}`)
      }
    }
  }

  expect(violations).toEqual([])
})

it('declares the cascade order before defining component rules', () => {
  const styles = globSync('styles/**/*.css', { cwd: root })
  const violations = styles.filter(path => {
    const css = readFileSync(resolve(root, path), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').trimStart()
    return /@layer\s+components\s*\{/.test(css)
      && !css.startsWith('@layer theme, base, components, utilities;')
  })

  expect(violations).toEqual([])
})
