export interface DemoAccount {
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
  accounts: DemoAccount[]
}

export const demos: DemoEntry[] = [
  {
    slug: 'coldchain-hub',
    title: 'ColdChain Hub',
    domain: 'Operations',
    description: 'Storage zones, refrigeration units, temperature logs, inspections, and alarm triage.',
    overview: 'Cold-storage operations for tracking storage zones, equipment, temperature compliance, inspections, and excursion alarms.',
    liveUrl: 'https://coldchain.carta.southneuhof.tech/',
    sourceUrl: 'https://github.com/southneuhof/carta-sample/tree/main/coldchain-hub',
    lightImage: '/assets/demos/coldchain-hub-light.png',
    darkImage: '/assets/demos/coldchain-hub-dark.png',
    imageAlt: 'ColdChain Hub dashboard showing refrigeration unit metrics, excursion alarms, and maintenance tickets',
    highlights: [
      'Expand the Storage Zones tree to inspect parent and child zones with rolled-up pallet capacity.',
      'Open Alarm Triage to review incoming excursion reports and convert one into a maintenance ticket.',
      'Submit an incident at /report-alarm, then triage it back in Alarm Triage.',
      'Use Switch account in the bottom-left menu to see how access changes by role.',
    ],
    accounts: [
      {
        email: 'admin@example.com',
        role: 'Administrator',
        access: 'Facility, response, and user and role settings',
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
    description: 'Department budgets, purchase requests, approval limits, and vendor bills.',
    overview: 'Procurement and payables for tracking department budgets, purchase approvals, and vendor bills.',
    liveUrl: 'https://spend.carta.southneuhof.tech/',
    sourceUrl: 'https://github.com/southneuhof/carta-sample/tree/main/meridian-spend',
    lightImage: '/assets/demos/meridian-spend-light.png',
    darkImage: '/assets/demos/meridian-spend-dark.png',
    imageAlt: 'Meridian Spend dashboard showing remaining budget, pending approvals, and department spend versus budget chart',
    highlights: [
      'Open any Department or Vendor to inspect its budget, purchase requests, and bills.',
      'Switch account to Hannah Brooks to approve a request under $5,000. Requests over $5,000 require Kenji Sato.',
      'Convert an approved purchase request into a vendor bill, post it to lock edits, mark it paid, and export bills to CSV.',
      'Create a multi-line purchase request and submit it for approval.',
    ],
    accounts: [
      {
        email: 'admin@example.com',
        role: 'Administrator',
        access: 'Procurement, directory, budgets, and settings',
      },
      {
        email: 'alex.rivera@meridian.local',
        role: 'Requester',
        access: 'View departments and vendors, create and submit purchase requests',
      },
      {
        email: 'hannah.brooks@meridian.local',
        role: 'Department Manager',
        access: 'Approve purchase requests up to $5,000 and view vendor bills',
      },
      {
        email: 'kenji.sato@meridian.local',
        role: 'Finance Controller',
        access: 'Manage budgets and vendors, approve any amount, post and pay bills, export CSV',
      },
    ],
  },
  {
    slug: 'cohort-studio',
    title: 'Cohort Studio',
    domain: 'Education',
    description: 'Courses, cohorts, class schedules, and student applications.',
    overview: 'Workshop studio app for running courses, arranging syllabus modules, scheduling sessions, and reviewing student applications.',
    liveUrl: 'https://cohort.carta.southneuhof.tech/',
    sourceUrl: 'https://github.com/southneuhof/carta-sample/tree/main/cohort-studio',
    lightImage: '/assets/demos/cohort-studio-light.png',
    darkImage: '/assets/demos/cohort-studio-dark.png',
    imageAlt: 'Cohort Studio dashboard showing published courses, open cohorts, pending applications, and upcoming sessions',
    highlights: [
      'Switch Courses between table and card views, and filter by level or published status.',
      'Open a course, go to Syllabus, and drag modules to reorder the curriculum.',
      'Open /apply or click Public Form in Enrollments to submit an application, then confirm or waitlist it in Enrollments.',
      'Switch account between Claire Bennett, Tomas Silva, and Nadia Farouk to compare coordinator, instructor, and admissions access.',
    ],
    accounts: [
      {
        email: 'admin@example.com',
        role: 'Administrator',
        access: 'Courses, cohorts, sessions, admissions, and settings',
      },
      {
        email: 'claire.bennett@cohort.local',
        role: 'Program Coordinator',
        access: 'Manage cohorts and sessions, review enrollments, export CSV',
      },
      {
        email: 'tomas.silva@cohort.local',
        role: 'Lead Instructor',
        access: 'Manage courses and syllabus modules, run sessions, view rosters',
      },
      {
        email: 'nadia.farouk@cohort.local',
        role: 'Admissions Reviewer',
        access: 'View courses and cohorts, confirm or waitlist applications, export CSV',
      },
    ],
  },
]
