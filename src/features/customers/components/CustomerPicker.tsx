import { Building2, Search, UserRound, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useCustomerSearch } from '../hooks'
import type { CustomerSummary } from '../types'

export type PickedCustomer = Pick<CustomerSummary, 'id' | 'displayName' | 'customerNumber' | 'type'>

function TypeIcon({ type }: { type: CustomerSummary['type'] }) {
  const Icon = type === 'CORPORATE' ? Building2 : UserRound
  return <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
}

/**
 * Finds an active customer by name or customer number. Only active customers can be quoted, so
 * registered and inactive ones are not offered.
 */
export function CustomerPicker({
  id,
  value,
  onChange,
  invalid,
}: {
  id: string
  value: PickedCustomer | null
  onChange: (customer: PickedCustomer | null) => void
  invalid?: boolean
}) {
  const [text, setText] = useState('')
  const [term, setTerm] = useState('')

  // Search once typing pauses.
  useEffect(() => {
    const timer = setTimeout(() => setTerm(text.trim()), 250)
    return () => clearTimeout(timer)
  }, [text])

  const byNumber = /^CUS-/i.test(term)
  const { data, isFetching } = useCustomerSearch({
    ...(byNumber ? { customerNumber: term.toUpperCase() } : { name: term || undefined }),
    status: 'ACTIVE',
    page: 1,
    pageSize: 6,
  })

  if (value) {
    return (
      <div className="flex items-center gap-3 rounded-lg border px-3 py-2">
        <TypeIcon type={value.type} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium">{value.displayName}</div>
          <div className="font-mono text-xs text-muted-foreground">{value.customerNumber}</div>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
          <X aria-hidden />
          Change
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          id={id}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Search active customers by name or CUS- number"
          className="pl-8"
          autoComplete="off"
          aria-invalid={invalid || undefined}
        />
      </div>
      <ul className={`divide-y rounded-lg border ${isFetching ? 'opacity-60' : ''}`} aria-label="Matching customers">
        {!data &&
          Array.from({ length: 3 }, (_, i) => (
            <li key={i} className="px-3 py-2">
              <Skeleton className="h-5 w-full" />
            </li>
          ))}
        {data?.items.map((customer) => (
          <li key={customer.id}>
            <button
              type="button"
              className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-muted/50"
              onClick={() => onChange(customer)}
            >
              <TypeIcon type={customer.type} />
              <span className="min-w-0 flex-1 truncate text-sm">{customer.displayName}</span>
              <span className="font-mono text-xs text-muted-foreground">{customer.customerNumber}</span>
            </button>
          </li>
        ))}
        {data && data.items.length === 0 && (
          <li className="px-3 py-3 text-sm text-muted-foreground">No active customer matches “{term}”.</li>
        )}
      </ul>
    </div>
  )
}
