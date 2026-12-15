import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

/** The footer of a paged table: "12 quotations · page 1 of 2" with previous / next. */
export function Pager({
  page,
  totalPages,
  totalCount,
  noun,
  onPage,
}: {
  page: number
  totalPages: number
  totalCount: number
  /** Singular; an "s" is added for other counts. */
  noun: string
  onPage: (page: number) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-t px-4 py-3 text-sm">
      <span className="text-muted-foreground">
        {totalCount} {noun}
        {totalCount === 1 ? '' : 's'} · page {page} of {Math.max(1, totalPages)}
      </span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft aria-hidden />
          Previous
        </Button>
        <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
          Next
          <ChevronRight aria-hidden />
        </Button>
      </div>
    </div>
  )
}
