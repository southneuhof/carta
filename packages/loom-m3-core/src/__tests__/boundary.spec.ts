import { globSync, readFileSync } from 'node:fs'
import { basename, dirname, resolve, sep } from 'node:path'
import ts from 'typescript'
import { expect, it } from 'vitest'

const root = resolve('src')
const webRoot = resolve(root, 'web')
const forbiddenFramework = /^(?:vue|react|react-dom|reka(?:-ui)|astro|@ui-sdk\/(?:vue|react|web))(?:\/|$)/
const bridges = new Set(['tokens.css', 'theme.css', 'tailwind.css'])
const webStyles = 'web/styles.css'
const styles = [...globSync('styles/**/*.css', { cwd: root }), webStyles]
const cascadeOrder = '@layer ui-sdk, theme, base, components, utilities;'

function readCss(path: string) {
  return readFileSync(resolve(root, path), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').trimStart()
}

function* cssBlocks(css: string) {
  const parents: string[] = []
  let start = 0

  for (const token of css.matchAll(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[{};]/g)) {
    if (token[0] === '{') {
      const header = css.slice(start, token.index).trim()
      yield { header, parents }
      parents.push(header)
    } else if (token[0] === '}') {
      parents.pop()
    } else if (token[0] !== ';') {
      continue
    }
    start = token.index + 1
  }
}

function hasSelectorSpecificity(selector: string) {
  let remainder = ''
  let start = 0
  let depth = 0

  for (const token of selector.matchAll(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|:where\(|[()]/g)) {
    if (depth === 0 && token[0] === ':where(') {
      remainder += selector.slice(start, token.index)
      depth = 1
    } else if (depth > 0) {
      if (token[0].endsWith('(')) depth++
      if (token[0] === ')' && --depth === 0) start = token.index + 1
    }
  }

  return /[^\s&,>*+~|]/.test((remainder + selector.slice(start))
    .replace(/::[\w-]+/g, '')
    .replace(/:(?:has|is|not)\([\s&,>*+~|]*\)/g, ''))
}

it('keeps framework and Web integration imports out of neutral Core', () => {
  const imports: string[] = []

  for (const path of globSync('**/*.{ts,tsx,cts,mts,js,jsx,cjs,mjs}', { cwd: root })) {
    if (path.startsWith(`web${sep}`) || path.startsWith(`__tests__${sep}`)) continue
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
  const pureStyles = new Set(styles.filter(path => path !== webStyles && !bridges.has(basename(path))).map(path => resolve(root, path)))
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

it('declares the shared cascade order before imports and rules', () => {
  expect(styles.filter(path => !readCss(path).startsWith(cascadeOrder))).toEqual([])
})

it('keeps component selectors inside :where()', () => {
  const violations: string[] = []

  for (const path of styles) {
    for (const { header, parents } of cssBlocks(readCss(path))) {
      if (header.startsWith('@') || !parents.some(parent => /^@layer\s+components\b/.test(parent))) continue
      if (parents.some(parent => /^@(?:-\w+-)?keyframes\b/.test(parent))) continue
      if (hasSelectorSpecificity(header)) violations.push(`${path}: ${header}`)
    }
  }

  expect(violations).toEqual([])
})

it('keeps Web style rules in a cascade layer', () => {
  const unlayered: string[] = []
  for (const { header, parents } of cssBlocks(readCss(webStyles))) {
    if (!header.startsWith('@') && !parents.some(parent => /^@layer\b/.test(parent))) {
      unlayered.push(header)
    }
  }

  expect(unlayered).toEqual([])
})
