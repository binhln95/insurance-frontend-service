import { MoreHorizontal, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export type ItemAction = {
  label: string
  icon: LucideIcon
  onSelect: () => void
  destructive?: boolean
  hidden?: boolean
}

/** The "…" menu of a list row (a contact, a plan, a benefit…). */
export function ItemMenu({ label, actions }: { label: string; actions: ItemAction[] }) {
  const visible = actions.filter((action) => !action.hidden)
  if (visible.length === 0) return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${label}`} />}
      >
        <MoreHorizontal aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {visible.map(({ label: actionLabel, icon: Icon, onSelect, destructive }) => (
          <DropdownMenuItem
            key={actionLabel}
            onClick={onSelect}
            variant={destructive ? 'destructive' : 'default'}
          >
            <Icon aria-hidden />
            {actionLabel}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
