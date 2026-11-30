import { CircularProgress, LinearProgress } from '@southneuhof/loom-m3-react'

export default function ProgressDemo() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="grid content-start gap-4">
        <h4 className="m3-title-medium">Linear</h4>
        <div className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-5 m3-body-medium">
          <span>Determinate</span>
          <LinearProgress value={60} ariaLabel="Linear determinate" />
          <span>Indeterminate</span>
          <LinearProgress ariaLabel="Linear indeterminate" />
          <span>Wavy</span>
          <LinearProgress value={45} wavy ariaLabel="Linear wavy" />
        </div>
      </div>
      <div className="grid content-start gap-4">
        <h4 className="m3-title-medium">Circular</h4>
        <div className="flex flex-wrap items-center gap-5">
          <CircularProgress value={65} ariaLabel="Circular determinate" />
          <CircularProgress ariaLabel="Circular indeterminate" />
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <CircularProgress value={65} wavy ariaLabel="Circular wavy determinate" />
          <CircularProgress wavy ariaLabel="Circular wavy indeterminate" />
        </div>
      </div>
    </div>
  )
}
