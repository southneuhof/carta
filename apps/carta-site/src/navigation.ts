export const sections = [
  {
    title: 'Get started',
    pages: ['start', 'products', 'agents', 'concepts'],
  },
  {
    title: 'Agent workflow',
    pages: ['workflow/design', 'workflow/extend', 'workflow/verify', 'workflow/skills', 'workflow/update', 'users'],
  },
  {
    title: 'Sprindle · API',
    pages: ['sprindle/overview', 'sprindle/routes', 'sprindle/queries', 'sprindle/access', 'sprindle/openapi'],
  },
  {
    title: 'Loom · Web',
    pages: ['loom/resources', 'loom/views', 'loom/forms', 'loom/relationships', 'loom/navigation', 'loom/files', 'loom/exports'],
  },
  {
    title: 'Reference',
    pages: ['reference/cli', 'http', 'reference/endpoints', 'reference/sprindle', 'reference/loom', 'reference/spool', 'reference/glossary'],
  },
]

export const pageIds = sections.flatMap(section => section.pages)
export const docsPath = (id: string) => id === 'start' ? '/docs/' : `/docs/${id}/`
