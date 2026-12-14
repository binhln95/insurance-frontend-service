/** Reads a form's values by input name; empty strings become null. */
export function formReader(form: HTMLFormElement) {
  const data = new FormData(form)
  const text = (name: string): string | null => {
    const value = data.get(name)
    if (typeof value !== 'string') return null
    const trimmed = value.trim()
    return trimmed === '' ? null : trimmed
  }
  return {
    text,
    required: (name: string): string => text(name) ?? '',
    upper: (name: string): string | null => text(name)?.toUpperCase() ?? null,
    checked: (name: string): boolean => data.get(name) === 'on',
    /** A number input's value, or null when it is empty. */
    number: (name: string): number | null => {
      const value = text(name)
      if (value == null) return null
      const parsed = Number(value)
      return Number.isFinite(parsed) ? parsed : null
    },
    /** Every value of a repeated input, such as a group of checkboxes with the same name. */
    all: (name: string): string[] =>
      data.getAll(name).filter((value): value is string => typeof value === 'string' && value !== ''),
  }
}

export type FormReader = ReturnType<typeof formReader>
