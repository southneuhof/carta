import { useState } from 'react'
import {
  Button,
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from '@southneuhof/loom-m3-react'

export default function MenuDemo({
  hideOutput,
  modelValue,
  onValueChange,
}: { hideOutput?: boolean } & { modelValue?: string; onValueChange?: (value: string) => void } = {}) {
  const [internal, setInternal] = useState('')
  const menuAction = modelValue ?? internal

  function setMenuAction(value: string) {
    setInternal(value)
    onValueChange?.(value)
  }
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Menu>
          <MenuTrigger asChild><Button variant="tonal">Standard menu</Button></MenuTrigger>
          <MenuContent align="start" sideOffset={4}>
            <MenuLabel>File</MenuLabel>
            <MenuItem onSelect={() => setMenuAction('Rename')}>Rename</MenuItem>
            <MenuSub>
              <MenuSubTrigger>Export as</MenuSubTrigger>
              <MenuSubContent>
                <MenuItem onSelect={() => setMenuAction('Export as PDF')}>PDF</MenuItem>
                <MenuItem onSelect={() => setMenuAction('Export as CSV')}>CSV</MenuItem>
              </MenuSubContent>
            </MenuSub>
            <MenuSeparator />
            <MenuCheckboxItem defaultChecked>Show grid</MenuCheckboxItem>
          </MenuContent>
        </Menu>
        <Menu>
          <MenuTrigger asChild><Button variant="outlined">Grouped menu</Button></MenuTrigger>
          <MenuContent layout="grouped" align="start" sideOffset={4}>
            <MenuGroup>
              <MenuItem onSelect={() => setMenuAction('Rename')}>Rename</MenuItem>
              <MenuItem onSelect={() => setMenuAction('Duplicate')}>Duplicate</MenuItem>
            </MenuGroup>
            <MenuGroup>
              <MenuItem onSelect={() => setMenuAction('Move to folder')}>Move to folder</MenuItem>
              <MenuItem onSelect={() => setMenuAction('Archive')}>Archive</MenuItem>
            </MenuGroup>
          </MenuContent>
        </Menu>
        <Menu>
          <MenuTrigger asChild><Button variant="outlined">Vibrant menu</Button></MenuTrigger>
          <MenuContent vibrant align="start" sideOffset={4}>
            <MenuItem onSelect={() => setMenuAction('Share')}>Share</MenuItem>
            <MenuItem onSelect={() => setMenuAction('Copy link')}>Copy link</MenuItem>
          </MenuContent>
        </Menu>
      </div>
      {menuAction && !hideOutput && (
        <output className="m3-body-medium text-on-surface-variant">Selected {menuAction}</output>
      )}
    </>
  )
}
