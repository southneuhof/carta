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
    description: 'Cold-storage operations with storage zones, refrigeration units, temperature logs, inspections, and alarm triage.',
    overview: 'Manage cold-storage facilities, track equipment and temperature compliance, schedule inspections, and triage excursion alarms.',
    liveUrl: 'https://coldchain.carta.southneuhof.tech/',
    sourceUrl: 'https://github.com/southneuhof/carta-sample/tree/main/coldchain-hub',
    lightImage: '/assets/demos/coldchain-hub-light.png',
    darkImage: '/assets/demos/coldchain-hub-dark.png',
    imageAlt: 'ColdChain Hub dashboard showing refrigeration unit metrics, excursion alarms, and maintenance tickets',
    highlights: [
      'Browse Storage Zones, Refrigeration Units, Temperature Readings, Inspections, Maintenance Tickets, and Alarm Triage from the sidebar.',
      'Add or edit records, then reload the page to see your changes stay saved.',
      'Open the account menu in the bottom-left corner and choose Switch account to see how access changes by role.',
      'Open /report-alarm to submit an incident from the public form, then convert or dismiss it in Alarm Triage.',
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
    description: 'Procurement and payables with department budgets, purchase approvals, and vendor bills.',
    overview: 'Track department budgets, review purchase requests with spending limits, and manage vendor bills.',
    liveUrl: 'https://spend.carta.southneuhof.tech/',
    sourceUrl: 'https://github.com/southneuhof/carta-sample/tree/main/meridian-spend',
    lightImage: '/assets/demos/meridian-spend-light.png',
    darkImage: '/assets/demos/meridian-spend-dark.png',
    imageAlt: 'Meridian Spend dashboard showing remaining budget, pending approvals, and department spend versus budget chart',
    highlights: [
      'Check spend against budget on the dashboard, then open any Department or Vendor to inspect its requests and bills.',
      'Switch account to Hannah Brooks to approve a request under $5,000. Requests over $5,000 require Kenji Sato.',
      'Convert an approved purchase request into a vendor bill, post it to lock edits, mark it paid, and export bills to CSV.',
      'Create a purchase request with multiple line items and reload to see your changes stay saved.',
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
    description: 'Courses, cohorts, class schedules, and student applications for a workshop studio.',
    overview: 'Run courses and cohorts, arrange syllabus modules, manage class sessions, and review student applications.',
    liveUrl: 'https://cohort.carta.southneuhof.tech/',
    sourceUrl: 'https://github.com/southneuhof/carta-sample/tree/main/cohort-studio',
    lightImage: '/assets/demos/cohort-studio-light.png',
    darkImage: '/assets/demos/cohort-studio-dark.png',
    imageAlt: 'Cohort Studio dashboard showing published courses, open cohorts, pending applications, and upcoming sessions',
    highlights: [
      'Open Courses to switch between table and card views, and filter by level or published status.',
      'Open a course, go to Syllabus, and drag modules to reorder the curriculum.',
      'Click Public Form in Enrollments or open /apply to submit an application as a student, then confirm or waitlist it in Enrollments.',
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
