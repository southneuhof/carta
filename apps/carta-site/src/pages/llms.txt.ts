import type { APIRoute } from 'astro'
import { getCollection } from 'astro:content'
import { defaultSiteUrl, renderLlmsTxt } from '../lib/llms'

export const GET: APIRoute = async ({ site }) => {
  const docs = await getCollection('docs')
  return new Response(renderLlmsTxt(docs, site ?? defaultSiteUrl), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
