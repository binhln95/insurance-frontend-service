import { Construction } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import type { NavItem } from '@/config/navigation'

/** Placeholder for a menu section whose screens are not built yet. */
export function SectionPage({ item }: { item: NavItem }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-primary/30 dark:text-primary-foreground">
          <item.icon className="size-5" aria-hidden />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{item.title}</h1>
          <p className="text-muted-foreground">{item.description}</p>
        </div>
      </div>
      <Card>
        <CardContent className="flex flex-col items-center gap-2 py-16 text-center">
          <Construction className="size-8 text-muted-foreground" aria-hidden />
          <p className="font-medium">Coming soon</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            This section is not built yet. It will connect to its service through the
            GraphQL gateway.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
