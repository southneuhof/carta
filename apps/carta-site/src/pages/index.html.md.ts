import type { APIRoute } from 'astro'
import { renderLlmsResponse, renderLlmsTxt } from '../lib/llms'

export const GET: APIRoute = ({ site }) => renderLlmsResponse(site, 'text/markdown', renderLlmsTxt)
