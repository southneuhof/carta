import { Button, IconButton, SplitButton, SplitButtonMenuItem } from '@southneuhof/loom-m3-react'
import ButtonDemo from '../demos/button'
import ButtonGroupDemo from '../demos/button-group'
import FabDemo from '../demos/fab'
import FabMenuDemo from '../demos/fab-menu'
import IconButtonDemo from '../demos/icon-button'
import SplitButtonDemo from '../demos/split-button'
import './ActionsSection.css'

export default function ActionsSection() {
  return (
    <section id="actions" aria-labelledby="actions-title" className="pb-12">
      <h1 id="actions-title" className="m3-headline-large-emphasized mb-6">
        Actions
      </h1>
      <div className="grid gap-5">
        <section className="action-panel" aria-labelledby="error-tone-title">
          <h2 id="error-tone-title" className="m3-title-large-emphasized">
            Error tone
          </h2>
          <div className="flex flex-wrap items-center gap-4">
            <Button tone="error">Delete</Button>
            <Button variant="outlined" tone="error">
              Remove access
            </Button>
            <IconButton tone="error" aria-label="Delete item">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M6 19q0 1 1 1h10q1 0 1-1V7H6zm3-9h2v7H9zm4 0h2v7h-2zM9 4h6l1 1h4v2H4V5h4z" />
              </svg>
            </IconButton>
            <SplitButton
              variant="tonal"
              tone="error"
              menuAriaLabel="More removal options"
              menu={<SplitButtonMenuItem>Remove all</SplitButtonMenuItem>}
            >
              {' '}
              Remove{' '}
            </SplitButton>
          </div>
        </section>
        <section className="action-panel" aria-labelledby="button-title">
          <h2 id="button-title" className="m3-title-large-emphasized">
            Button
          </h2>
          <ButtonDemo />
        </section>
        <section className="action-panel" aria-labelledby="icon-button-title">
          <h2 id="icon-button-title" className="m3-title-large-emphasized">
            Icon button
          </h2>
          <IconButtonDemo />
        </section>
        <section className="action-panel" aria-labelledby="button-group-title">
          <h2 id="button-group-title" className="m3-title-large-emphasized">
            Button group
          </h2>
          <ButtonGroupDemo />
        </section>
        <section className="action-panel" aria-labelledby="split-button-title">
          <h2 id="split-button-title" className="m3-title-large-emphasized">
            Split button
          </h2>
          <SplitButtonDemo />
        </section>
        <section className="action-panel" aria-labelledby="fab-title">
          <h2 id="fab-title" className="m3-title-large-emphasized">
            Floating action buttons
          </h2>
          <FabDemo />
        </section>
        <section className="action-panel" aria-labelledby="fab-menu-title">
          <h2 id="fab-menu-title" className="m3-title-large-emphasized">
            FAB menu
          </h2>
          <FabMenuDemo />
        </section>
      </div>
    </section>
  )
}
