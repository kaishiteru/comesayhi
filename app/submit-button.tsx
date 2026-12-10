'use client'

import { useFormStatus } from 'react-dom'

type Props = {
  children: React.ReactNode
  className?: string
  name?: string
  value?: string
}

/** A submit button that locks while its form is being sent, so a double tap can't send twice. */
export function SubmitButton({ children, className = 'btn btn-primary', name, value }: Props) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" className={className} name={name} value={value} disabled={pending}>
      {children}
    </button>
  )
}
