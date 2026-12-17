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
  {
    slug: 'meridian-spend',
    title: 'Meridian Spend',
    domain: 'Finance',
    description: 'Procurement and payables with budget rollups, $5,000 approval thresholds, Chart.js analytics, and posted vendor bills.',
    overview: 'Finance and procurement app demonstrating spend-vs-budget charts, multi-stage approval limits, routed detail tabs, table totals, and immutable posted bills in browser PGlite.',
    liveUrl: 'https://spend.carta.southneuhof.tech/',
    sourceUrl: 'https://github.com/southneuhof/carta-sample/tree/main/meridian-spend',
    lightImage: '/assets/demos/meridian-spend-light.png',
    darkImage: '/assets/demos/meridian-spend-dark.png',
    imageAlt: 'Meridian Spend dashboard showing remaining budget, pending approvals, and department spend versus budget chart',
    highlights: [
      'Explore the Spend vs. Budget chart on the Dashboard, then click any Department or Vendor to browse routed Overview, Requests, and Bills detail tabs.',
      'Switch account to Hannah Brooks (Department Manager) to approve a request under $5,000, and notice requests over $5,000 require Kenji Sato (Finance Controller).',
      'Convert an approved Purchase Request into a Vendor Bill, post it to lock edits, mark it paid, and export filtered bills to CSV.',
      'Create a new itemized Purchase Request with multiple line items and reload to verify your changes persist locally.',
    ],
    personas: [
      {
        email: 'admin@example.com',
        role: 'Administrator',
        access: 'Full access to procurement, directory, budgets, and settings',
      },
      {
        email: 'alex.rivera@meridian.local',
        role: 'Requester',
        access: 'Read departments and vendors; create and submit purchase requests',
      },
      {
        email: 'hannah.brooks@meridian.local',
        role: 'Department Manager',
        access: 'Approve purchase requests up to $5,000 and review vendor bills',
      },
      {
        email: 'kenji.sato@meridian.local',
        role: 'Finance Controller',
        access: 'Manage budgets and vendors, approve any amount, post/pay bills, export CSV',
      },
    ],
  },
  {
    slug: 'cohort-studio',
    title: 'Cohort Studio',
    domain: 'Education',
    description: 'Courses and workshops with Table/Cards catalog views, drag-and-drop syllabus ordering, cohorts, and public registration.',
    overview: 'Training academy and workshop studio app featuring visual course cards, drag-and-drop curriculum modules, seat-capacity checks, and a public /apply enrollment portal in browser PGlite.',
    liveUrl: 'https://cohort.carta.southneuhof.tech/',
    sourceUrl: 'https://github.com/southneuhof/carta-sample/tree/main/cohort-studio',
    lightImage: '/assets/demos/cohort-studio-light.png',
    darkImage: '/assets/demos/cohort-studio-dark.png',
    imageAlt: 'Cohort Studio dashboard showing published courses, open cohorts, pending applications, and upcoming sessions',
    highlights: [
      'Open Courses and toggle between Table and Cards views in the toolbar, then filter by level or published status with inline chips.',
      'Open any Course, switch to the Syllabus tab, and drag modules to reorder the curriculum sequence, then reload to confirm persistence.',
      'Open /apply (or click Public Form in Enrollments) to submit a public student registration and receive a confirmation code, then review it in Enrollments.',
      'Switch account between Claire Bennett, Tomas Silva, and Nadia Farouk to compare coordinator, instructor, and admissions reviewer access.',
    ],
    personas: [
      {
        email: 'admin@example.com',
        role: 'Administrator',
        access: 'Full access to courses, cohorts, sessions, admissions, and settings',
      },
      {
        email: 'claire.bennett@cohort.local',
        role: 'Program Coordinator',
        access: 'Manage cohorts and sessions, review enrollments, and export CSV',
      },
      {
        email: 'tomas.silva@cohort.local',
        role: 'Lead Instructor',
        access: 'Manage courses and syllabus modules, run sessions, and view rosters',
      },
      {
        email: 'nadia.farouk@cohort.local',
        role: 'Admissions Reviewer',
        access: 'Read courses and cohorts, confirm or waitlist applications, export CSV',
      },
    ],
  },
]
