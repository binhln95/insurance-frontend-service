import type { ComponentProps } from 'react'
import {
  ConfirmDialog as BaseConfirmDialog,
  FormDialog as BaseFormDialog,
} from '@/components/form/dialogs'
import { customerErrorMessage } from '../errors'

export { ReasonField } from '@/components/form/dialogs'

/** The shared form dialog, with customer error messages. */
export function FormDialog(props: ComponentProps<typeof BaseFormDialog>) {
  return <BaseFormDialog errorMessage={customerErrorMessage} {...props} />
}

/** The shared confirm dialog, with customer error messages. */
export function ConfirmDialog(props: ComponentProps<typeof BaseConfirmDialog>) {
  return <BaseConfirmDialog errorMessage={customerErrorMessage} {...props} />
}
