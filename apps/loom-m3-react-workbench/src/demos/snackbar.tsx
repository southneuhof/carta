import { useState } from 'react'
import { Button, Snackbar } from '@southneuhof/loom-m3-react'

export default function SnackbarDemo() {
  const notices = {
    saved: { message: 'Changes saved', duration: 4000 },
    archived: { message: 'Draft archived', actionLabel: 'Undo', duration: 0 },
    restored: { message: 'Draft restored', duration: 4000 },
  }
  const [notice, setNotice] = useState<keyof typeof notices>()

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="tonal" onClick={() => setNotice('saved')}>
          Save changes
        </Button>
        <Button variant="outlined" onClick={() => setNotice('archived')}>
          Archive draft
        </Button>
      </div>
      <div className="min-h-16">
        {notice && (
          <Snackbar
            key={notice}
            open
            onOpenChange={open => {
              if (!open) setNotice(current => (current === notice ? undefined : current))
            }}
            {...notices[notice]}
            closable
            onAction={() => setNotice('restored')}
          />
        )}
      </div>
    </div>
  )
}
