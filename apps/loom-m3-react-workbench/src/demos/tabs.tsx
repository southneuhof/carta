import { Tabs, TabsContent, TabsList, TabsTrigger } from '@southneuhof/loom-m3-react'

export default function TabsDemo() {
  const destinations = [
    {
      name: 'Overview',
      detail: 'Activity for this project appears here.',
      icon: 'M4 4h7v7H4zm9 0h7v7h-7zm-9 9h7v7H4zm9 0h7v7h-7z',
    },
    { name: 'Files', detail: 'Project files are available to all members.', icon: 'M4 5h6l2 2h8v12H4z' },
    {
      name: 'Members',
      detail: 'Manage who can access the project.',
      icon: 'M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6m0 2c-4 0-7 2-7 4v2h14v-2c0-2-3-4-7-4',
    },
  ]
  const periods = [
    { name: 'Week', detail: 'Activity for the last seven days.' },
    { name: 'Month', detail: 'Activity for the last thirty days.' },
  ]
  const activityTabs = [
    { name: 'All activity', detail: 'Recent changes across this project.' },
    { name: 'Assignments', detail: 'Tasks assigned to project members.' },
    { name: 'Approvals', detail: 'Changes that need a decision.' },
    { name: 'Release notes', detail: 'Changes included in recent releases.' },
    { name: 'Archived items', detail: 'Items moved out of the active project.' },
  ]

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div>
        <h4 className="m3-title-medium mb-3">Primary</h4>
        <Tabs defaultValue="Overview" className="overflow-hidden rounded-m3-md border border-outline-variant">
          <TabsList aria-label="Project">
            {destinations.map(tab => (
              <TabsTrigger
                key={tab.name}
                value={tab.name}
                icon={
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d={tab.icon} />
                  </svg>
                }
              >
                {' '}
                {tab.name}
              </TabsTrigger>
            ))}
          </TabsList>
          {destinations.map(tab => (
            <TabsContent key={tab.name} value={tab.name} className="p-4 m3-body-medium">
              {tab.detail}
            </TabsContent>
          ))}
        </Tabs>
      </div>
      <div className="min-w-0 max-w-sm">
        <h4 className="m3-title-medium mb-3">Scrollable</h4>
        <Tabs
          variant="secondary"
          defaultValue="All activity"
          className="overflow-hidden rounded-m3-md border border-outline-variant"
        >
          <TabsList scrollable aria-label="Project activity">
            {activityTabs.map(tab => (
              <TabsTrigger key={tab.name} value={tab.name}>
                {tab.name}
              </TabsTrigger>
            ))}
          </TabsList>
          {activityTabs.map(tab => (
            <TabsContent key={tab.name} value={tab.name} className="p-4 m3-body-medium">
              {tab.detail}
            </TabsContent>
          ))}
        </Tabs>
      </div>
      <div>
        <h4 className="m3-title-medium mb-3">Secondary</h4>
        <Tabs
          variant="secondary"
          defaultValue="Week"
          className="overflow-hidden rounded-m3-md border border-outline-variant"
        >
          <TabsList aria-label="Activity period">
            {periods.map(period => (
              <TabsTrigger key={period.name} value={period.name}>
                {period.name}
              </TabsTrigger>
            ))}
          </TabsList>
          {periods.map(period => (
            <TabsContent key={period.name} value={period.name} className="p-4 m3-body-medium">
              {period.detail}
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </div>
  )
}
