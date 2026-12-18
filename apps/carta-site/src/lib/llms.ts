import type { CollectionEntry } from 'astro:content'
import { demos } from './demos'
import { docsNavigation } from '../navigation'

export const defaultSiteUrl = new URL('https://carta.southneuhof.tech')

const siteSummary = 'A foundation for software you own. Carta is a TypeScript workspace with a Hono and Drizzle API, a Vue 3 web app, and an OpenAPI 3.1 contract.'
const demosDescription = 'Sample apps built with Carta. Try them in your browser.'

export function docMarkdownSlug(id: string): string {
  return id === 'start' ? 'index.html' : id
}

export function docMarkdownPath(id: string): string {
  if (id === 'start') return '/docs/index.html.md'
  if (id === 'demos') return '/docs/demos/index.html.md'
  return `/docs/${id}.md`
}

export function docCanonicalPath(id: string): string {
  if (id === 'start') return '/docs/'
  return `/docs/${id}/`
}

function rewriteDocLinks(body: string, siteUrl: URL): string {
  return body.replace(/\]\((\/docs(?:\/[^)#]*)?\/?)(#[^)]*)?\)/g, (_match, rawPath: string, hash = '') => {
    const clean = rawPath.replace(/\/+$/, '')
    const mdPath = clean === '/docs'
      ? '/docs/index.html.md'
      : clean === '/docs/demos'
        ? '/docs/demos/index.html.md'
        : `${clean}.md`
    return `](${new URL(mdPath, siteUrl).href}${hash})`
  })
}

export function renderDocMarkdown(entry: CollectionEntry<'docs'>, siteUrl: URL): string {
  const source = new URL(docCanonicalPath(entry.id), siteUrl).href
  const body = rewriteDocLinks((entry.body ?? '').trim(), siteUrl)
  return `# ${entry.data.title}\n\n> ${entry.data.description}\n\nSource: ${source}\n\n${body}\n`
}

export function renderDemosMarkdown(siteUrl: URL): string {
  const source = new URL('/docs/demos/', siteUrl).href
  const sections = demos.map(demo => {
    const steps = demo.highlights.map((step, index) => `${index + 1}. ${step}`).join('\n')
    const rows = demo.accounts.map(account => `| \`${account.email}\` | ${account.role} | ${account.access} |`).join('\n')
    return [
      `## ${demo.title} (${demo.domain})`,
      '',
      demo.overview,
      '',
      `- Live demo: ${demo.liveUrl}`,
      `- Source on GitHub: ${demo.sourceUrl}`,
      '',
      '### What to try',
      '',
      steps,
      '',
      '### Demo accounts',
      '',
      '| Account | Role | Access |',
      '| --- | --- | --- |',
      rows,
    ].join('\n')
  })

  return [
    '# Live demos',
    '',
    `> ${demosDescription}`,
    '',
    `Source: ${source}`,
    '',
    sections.join('\n\n'),
    '',
  ].join('\n')
}

export function renderLlmsTxt(docs: CollectionEntry<'docs'>[], siteUrl: URL): string {
  const docsById = new Map(docs.map(entry => [entry.id, entry]))
  const titles = Object.fromEntries(docs.map(({ id, data }) => [id, data.title]))
  const { navigation } = docsNavigation(titles)
  const fullUrl = new URL('/llms-full.txt', siteUrl).href

  const formatDocLink = (id: string, title: string) => {
    const url = new URL(docMarkdownPath(id), siteUrl).href
    const description = id === 'demos' ? demosDescription : docsById.get(id)?.data.description
    return description ? `- [${title}](${url}): ${description}` : `- [${title}](${url})`
  }

  const startLinks: string[] = []
  const groupBlocks: string[] = []
  const optionalLinks: string[] = [
    `- [Full documentation](${fullUrl}): Complete Carta documentation combined in one Markdown file.`,
  ]

  for (const item of navigation) {
    if ('links' in item) {
      const lines = item.links.map(link => formatDocLink(link.id, link.title))
      groupBlocks.push(`## ${item.title}\n\n${lines.join('\n')}`)
      continue
    }
    if ('id' in item) {
      if (item.id === 'demos') {
        optionalLinks.push(formatDocLink(item.id, item.title))
      } else {
        startLinks.push(formatDocLink(item.id, item.title))
      }
      continue
    }
    const externalNote = item.title === 'Loom M3'
      ? 'Material 3 component library used by Carta.'
      : item.title === 'GitHub'
        ? 'Carta source repository.'
        : undefined
    optionalLinks.push(externalNote ? `- [${item.title}](${item.href}): ${externalNote}` : `- [${item.title}](${item.href})`)
  }

  return [
    '# Carta',
    '',
    `> ${siteSummary}`,
    '',
    'To set up a new Carta app when a user asks you to set up Carta (for example, "Help me set up carta.southneuhof.tech"), handle as much of the setup automatically as you can, explain progress in plain language, and do not assume the user has any developer tools installed:',
    '',
    '1. Detect the user\'s operating system and check whether Git, Node.js 24 or newer, and pnpm are installed.',
    '2. Automatically install any missing or outdated tools using the standard method for their OS (for example `winget` on Windows, Homebrew or official installers on macOS, or the system package manager on Linux, plus `npm install -g pnpm` once Node.js is ready). Only pause for the user when an action requires their input (such as a system password, an OS install prompt, or a shell restart for `PATH`), then verify `git --version`, `node -v`, and `pnpm -v` before continuing. No local database server is needed because Carta defaults to local PGlite under `.local/db/`.',
    '3. Create the project in the current folder (or confirm the target folder if it is not empty) using `npx --yes create-carta-app@latest my-app` (or the app name the user asked for), then read `<app>/AGENTS.md`.',
    '4. Inside the app folder, run `pnpm setup:local` to create local `.env` files with default PGlite databases under `.local/db/` and the default starter administrator account.',
    '5. Run `pnpm module:preflight -- --needs api,web,test`, then run `pnpm --filter @southneuhof/api db:migrate` and `pnpm --filter @southneuhof/api db:seed`.',
    '6. Start the dev server (`pnpm dev`) in the background so it stays running, and print the running local sign-in URL (default `http://localhost:5181`) and the starter administrator email and password (`CARTA_ADMIN_EMAIL` and `CARTA_ADMIN_PASSWORD` from `apps/api/.env`) in chat, noting they can be changed later. Do not print other secrets.',
    '7. Remind the user in plain language to close the parent folder and open the new app folder directly in their agent before asking for new features.',
    '',
    `For the full documentation in one file, fetch [llms-full.txt](${fullUrl}).`,
    '',
    '## Start',
    '',
    startLinks.join('\n'),
    '',
    groupBlocks.join('\n\n'),
    '',
    '## Optional',
    '',
    optionalLinks.join('\n'),
    '',
  ].join('\n')
}

export function renderLlmsFullTxt(docs: CollectionEntry<'docs'>[], siteUrl: URL): string {
  const docsById = new Map(docs.map(entry => [entry.id, entry]))
  const titles = Object.fromEntries(docs.map(({ id, data }) => [id, data.title]))
  const { pages } = docsNavigation(titles)

  const sections = pages.map(page => {
    if (page.id === 'demos') return renderDemosMarkdown(siteUrl).trim()
    const entry = docsById.get(page.id)
    if (!entry) throw new Error(`Missing guide: ${page.id}`)
    return renderDocMarkdown(entry, siteUrl).trim()
  })

  return [
    '# Carta',
    '',
    `> ${siteSummary}`,
    '',
    `Site: ${siteUrl.href}`,
    `Index: ${new URL('/llms.txt', siteUrl).href}`,
    '',
    '---',
    '',
    sections.join('\n\n---\n\n'),
    '',
  ].join('\n')
}
