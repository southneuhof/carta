export interface DemoPersona {
  email: string
  role: string
  access: string
}

export interface DemoEntry {
  slug: string
  title: string
  domain: string
  description: string
  overview: string
  liveUrl: string
  sourceUrl: string
  lightImage: string
  darkImage: string
  imageAlt: string
  highlights: string[]
  personas: DemoPersona[]
}

export const demos: DemoEntry[] = [
  {
    slug: 'coldchain-hub',
    title: 'ColdChain Hub',
    domain: 'Operations',
    description: 'Cold-storage operations with zone hierarchies, temperature compliance logs, inspections, tickets, and alarm triage.',
    overview: 'Cold-storage facility operations app running the full Carta API, permissions, and PostgreSQL database inside your browser tab using PGlite.',
    liveUrl: 'https://coldchain.carta.southneuhof.tech/',
    sourceUrl: 'https://github.com/southneuhof/carta-sample/tree/main/coldchain-hub',
    lightImage: '/assets/demos/coldchain-hub-light.png',
    darkImage: '/assets/demos/coldchain-hub-dark.png',
    imageAlt: 'ColdChain Hub dashboard showing refrigeration unit metrics, excursion alarms, and maintenance tickets',
    highlights: [
      'Start on the operational Dashboard, then browse Storage Zones, Refrigeration Units, Temperature Readings, Inspections, Maintenance Tickets, and Alarm Triage in the sidebar.',
      'Create or edit records and reload the page to verify that changes stay saved in your browser database.',
      'Open the account menu in the bottom-left corner and choose Switch account to test role-based permissions across four built-in personas.',
      'Open /report-alarm inside the demo to submit a public excursion alarm, then return to Alarm Triage to convert or dismiss it.',
    ],
    personas: [
      {
        email: 'admin@example.com',
        role: 'Administrator',
        access: 'Full access to facility, response, and user and role settings',
      },
      {
        email: 'diego.ramos@coldchain.local',
        role: 'Facility Technician',
        access: 'Storage zones, refrigeration units, and maintenance tickets',
      },
      {
        email: 'maya.chen@coldchain.local',
        role: 'Compliance Inspector',
        access: 'Storage zones, units, temperature readings, and inspections',
      },
      {
        email: 'priya.patel@coldchain.local',
        role: 'Response Coordinator',
        access: 'Refrigeration units, alarm triage, and maintenance tickets',
      },
    ],
  },
]
