import type { APIRoute, GetStaticPaths } from 'astro'
import { getCollection } from 'astro:content'
import { defaultSiteUrl, docMarkdownSlug, renderDemosMarkdown, renderDocMarkdown } from '../../lib/llms'

export const getStaticPaths = (async () => {
  const docs = await getCollection('docs')
  return [
    ...docs.map(entry => ({
      params: { guide: docMarkdownSlug(entry.id) },
      props: { kind: 'doc' as const, entry },
    })),
    {
      params: { guide: docMarkdownSlug('demos') },
      props: { kind: 'demos' as const },
    },
  ]
}) satisfies GetStaticPaths

export const GET: APIRoute = ({ props, site }) => {
  const siteUrl = site ?? defaultSiteUrl
  const body = props.kind === 'demos'
    ? renderDemosMarkdown(siteUrl)
    : renderDocMarkdown(props.entry, siteUrl)
  return new Response(body, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  })
}
