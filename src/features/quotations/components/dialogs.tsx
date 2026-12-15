import type { ComponentProps } from 'react'
import { ConfirmDialog as BaseConfirmDialog, FormDialog as BaseFormDialog } from '@/components/form/dialogs'
import { quotationErrorMessage } from '../errors'

export { ReasonField } from '@/components/form/dialogs'

/** The shared form dialog, with quotation and application error messages. */
export function FormDialog(props: ComponentProps<typeof BaseFormDialog>) {
  return <BaseFormDialog errorMessage={quotationErrorMessage} {...props} />
}

/** The shared confirm dialog, with quotation and application error messages. */
export function ConfirmDialog(props: ComponentProps<typeof BaseConfirmDialog>) {
  return <BaseConfirmDialog errorMessage={quotationErrorMessage} {...props} />
}
