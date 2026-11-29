import { BottomSheet } from '../../app/BottomSheet'
import type { Task } from '../../api/types'

interface Props {
  task: Task
  inLater: boolean
  first: boolean
  onEdit(): void
  onMove(): void
  onTop(): void
  onDelete(): void
  onClose(): void
}

const item = 'flex min-h-13 w-full items-center border-b border-rule text-left text-[16px] font-medium'

/** Opened by holding a task (or right-click / the menu key). Each choice closes the menu first. */
export function TaskMenu({ task, inLater, first, onEdit, onMove, onTop, onDelete, onClose }: Props) {
  const pick = (action: () => void) => () => { onClose(); action() }
  return (
    <BottomSheet title={task.text} onClose={onClose}>
      <div className="-mt-1 flex flex-col">
        <button type="button" onClick={pick(onEdit)} className={`${item} text-ink`}>Edit</button>
        <button type="button" onClick={pick(onMove)} className={`${item} text-ink`}>{inLater ? 'Do today' : 'Move to Later'}</button>
        {!first && <button type="button" onClick={pick(onTop)} className={`${item} text-ink`}>Move to top</button>}
        <button type="button" onClick={pick(onDelete)} className={`${item} text-accent`}>Delete</button>
      </div>
    </BottomSheet>
  )
}
