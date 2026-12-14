import type { ComponentProps } from 'react'
import {
  ConfirmDialog as BaseConfirmDialog,
  FormDialog as BaseFormDialog,
} from '@/components/form/dialogs'
import { productErrorMessage } from '../errors'

export { ReasonField } from '@/components/form/dialogs'

/** The shared form dialog, with product error messages. */
export function FormDialog(props: ComponentProps<typeof BaseFormDialog>) {
  return <BaseFormDialog errorMessage={productErrorMessage} {...props} />
}

/** The shared confirm dialog, with product error messages. */
export function ConfirmDialog(props: ComponentProps<typeof BaseConfirmDialog>) {
  return <BaseConfirmDialog errorMessage={productErrorMessage} {...props} />
}
