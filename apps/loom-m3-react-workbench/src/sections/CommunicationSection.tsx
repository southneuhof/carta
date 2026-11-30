import LoadingIndicatorDemo from '../demos/loading-indicator'
import ProgressDemo from '../demos/progress'
import SnackbarDemo from '../demos/snackbar'

export default function CommunicationSection() {
  return (
    <section id="communication" aria-labelledby="communication-title" className="grid gap-5 pb-12">
      <h2 id="communication-title" className="m3-headline-large-emphasized mb-1">
        Communication
      </h2>
      <section className="component-panel" aria-labelledby="loading-indicators-title">
        <h3 id="loading-indicators-title" className="m3-title-large-emphasized">
          Loading indicators
        </h3>
        <LoadingIndicatorDemo />
      </section>
      <section className="component-panel" aria-labelledby="progress-indicators-title">
        <h3 id="progress-indicators-title" className="m3-title-large-emphasized">
          Progress indicators
        </h3>
        <ProgressDemo />
      </section>
      <section className="component-panel" aria-labelledby="snackbar-title">
        <h3 id="snackbar-title" className="m3-title-large-emphasized">
          Snackbar
        </h3>
        <SnackbarDemo />
      </section>
    </section>
  )
}
