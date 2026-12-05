import { ShieldX } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

export function ForbiddenPage() {
  return (
    <div className="flex flex-col items-center gap-3 py-24 text-center">
      <ShieldX className="size-10 text-muted-foreground" aria-hidden />
      <h1 className="text-xl font-semibold">You don't have access to this page</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        Ask your administrator for a role that includes it.
      </p>
      <Button variant="outline" render={<Link to="/dashboard" />} nativeButton={false}>
        Back to dashboard
      </Button>
    </div>
  )
}
