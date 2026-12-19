import { getCollection, type CollectionEntry } from 'astro:content'
import { demos } from './demos'
import { docsNavigation } from '../navigation'

export const defaultSiteUrl = new URL('https://carta.southneuhof.tech')

const siteSummary = 'A foundation for software you own. Carta is a TypeScript workspace with a Hono and Drizzle API, a Vue 3 web app, and an OpenAPI 3.1 contract.'
const demosDescription = 'Sample apps built with Carta. Try them in your browser.'
const externalNotes: Record<string, string> = {
  'Loom M3': 'Material 3 component library used by Carta.',
  GitHub: 'Carta source repository.',
}

export function docMarkdownSlug(id: string): string {
  if (id === 'start') return 'index.html'
  if (id === 'demos') return 'demos/index.html'
  return id
}

export function docMarkdownPath(id: string): string {
  return `/docs/${docMarkdownSlug(id)}.md`
}

export function docCanonicalPath(id: string): string {
  return id === 'start' ? '/docs/' : `/docs/${id}/`
}

function rewriteDocLinks(body: string, siteUrl: URL): string {
  return body.replace(/\]\((\/docs(?:\/[^)#]*)?\/?)(#[^)]*)?\)/g, (_match, rawPath: string, hash = '') => {
    const clean = rawPath.replace(/\/+$/, '')
    const id = clean === '/docs' ? 'start' : clean.slice('/docs/'.length)
    return `](${new URL(docMarkdownPath(id), siteUrl).href}${hash})`
  })
}

function extractSetupPrompt(startBody: string): string {
  const blocks = [...startBody.matchAll(/```text\n([\s\S]*?)\n```/g)].map(([, block = '']) => block.trim())
  const fullPrompt = blocks.find((block) => block.includes('create-carta-app'))
  if (!fullPrompt) throw new Error('Missing setup prompt block in start.md.')
  return fullPrompt
}

export function renderDocMarkdown(entry: CollectionEntry<'docs'>, siteUrl: URL): string {
  const source = new URL(docCanonicalPath(entry.id), siteUrl).href
  const body = rewriteDocLinks((entry.body ?? '').trim(), siteUrl)
  return `# ${entry.data.title}\n\n> ${entry.data.description}\n\nSource: ${source}\n\n${body}\n`
}

export function renderDemosMarkdown(siteUrl: URL): string {
  const source = new URL('/docs/demos/', siteUrl).href
  const sections = demos.map((demo) => {
    const steps = demo.highlights.map((step, index) => `${index + 1}. ${step}`).join('\n')
    const rows = demo.accounts.map((account) => `| \`${account.email}\` | ${account.role} | ${account.access} |`).join('\n')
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

  return ['# Live demos', '', `> ${demosDescription}`, '', `Source: ${source}`, '', sections.join('\n\n'), ''].join('\n')
}

export function renderLlmsTxt(docs: CollectionEntry<'docs'>[], siteUrl: URL): string {
  const docsById = new Map(docs.map((entry) => [entry.id, entry]))
  const titles = Object.fromEntries(docs.map(({ id, data }) => [id, data.title]))
  const { navigation } = docsNavigation(titles)
  const fullUrl = new URL('/llms-full.txt', siteUrl).href
  const setupPrompt = extractSetupPrompt(docsById.get('start')?.body ?? '')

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
      groupBlocks.push(`## ${item.title}\n\n${item.links.map((link) => formatDocLink(link.id, link.title)).join('\n')}`)
    } else if ('id' in item) {
      ;(item.id === 'demos' ? optionalLinks : startLinks).push(formatDocLink(item.id, item.title))
    } else {
      const note = externalNotes[item.title]
      optionalLinks.push(note ? `- [${item.title}](${item.href}): ${note}` : `- [${item.title}](${item.href})`)
    }
  }

  return [
    '# Carta',
    '',
    `> ${siteSummary}`,
    '',
    'When a user asks you to set up Carta (for example, "Help me set up carta.southneuhof.tech"), follow these instructions:',
    '',
    setupPrompt,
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
  const docsById = new Map(docs.map((entry) => [entry.id, entry]))
  const titles = Object.fromEntries(docs.map(({ id, data }) => [id, data.title]))
  const { pages } = docsNavigation(titles)

  const sections = pages.map((page) => {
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

export async function renderLlmsResponse(
  site: URL | undefined,
  contentType: string,
  render: (docs: CollectionEntry<'docs'>[], siteUrl: URL) => string,
): Promise<Response> {
  const docs = await getCollection('docs')
  return new Response(render(docs, site ?? defaultSiteUrl), {
    headers: { 'Content-Type': `${contentType}; charset=utf-8` },
  })
}
