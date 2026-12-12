'use client'

import {
  Alert,
  Button,
  Description,
  Input,
  Label,
  ListBox,
  Select,
  Spinner,
  TextArea,
  TextField,
  Typography,
  buttonVariants,
  type ButtonProps,
} from '@heroui/react'
import { Link as RouterLink } from 'react-aria-components'
import { useFormStatus } from 'react-dom'
import { useApp } from './app-context'
import { formatDate, formatDateTime } from '@/lib/format'
import { lookUpNotice } from '@/lib/notices'

/** Page column. Sections inside sit 40px apart; `narrow` is for single-task and volunteer screens. */
export function Page({ narrow = false, children }: { narrow?: boolean; children: React.ReactNode }) {
  return (
    <div
      className={`mx-auto flex w-full flex-col gap-10 px-5 pt-10 pb-20 sm:px-8 ${
        narrow ? 'max-w-2xl' : 'max-w-5xl'
      }`}
    >
      {children}
    </div>
  )
}

/** Back link, title, one line of supporting text, and an optional action on the right. */
export function PageHeader({
  title,
  description,
  back,
  action,
}: {
  title: string
  description?: React.ReactNode
  back?: { href: string; label: string }
  action?: React.ReactNode
}) {
  return (
    <header className="flex flex-col gap-4">
      {back && (
        <TextLink href={back.href} className="text-sm">
          <span aria-hidden="true">←</span> {back.label}
        </TextLink>
      )}
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="flex max-w-2xl flex-col gap-2">
          <Typography type="h2" render={({ children, ...props }) => <h1 {...props}>{children}</h1>}>
            {title}
          </Typography>
          {description && (
            <Typography color="muted" className="leading-7">
              {description}
            </Typography>
          )}
        </div>
        {action}
      </div>
    </header>
  )
}

/** A titled group of content. The count, when given, is read as part of the heading. */
export function Section({
  title,
  count,
  children,
}: {
  title: string
  count?: number
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-4">
      <SectionTitle>
        {title}
        {count !== undefined && <span className="ml-2 font-normal text-muted">{count}</span>}
      </SectionTitle>
      {children}
    </section>
  )
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <Typography type="h4" render={({ children: inner, ...props }) => <h2 {...props}>{inner}</h2>}>
      {children}
    </Typography>
  )
}

/** Title for a card: larger than HeroUI's default card title, since cards here are page sections. */
export const cardTitle = 'text-lg leading-7 font-semibold'

export function Muted({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <Typography type="body-sm" color="muted" className={className}>
      {children}
    </Typography>
  )
}

/** An in-text link. Underlined so it does not rely on color alone. */
export function TextLink({
  href,
  children,
  plain = false,
  className = '',
}: {
  href: string
  children: React.ReactNode
  /** For links that are a whole heading or card title, where an underline is not needed to find them. */
  plain?: boolean
  className?: string
}) {
  return (
    <RouterLink
      href={href}
      className={`rounded-sm outline-offset-2 outline-focus data-[focus-visible]:outline-2 ${
        plain
          ? 'text-foreground hover:underline hover:underline-offset-4'
          : 'font-medium text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent'
      } ${className}`}
    >
      {children}
    </RouterLink>
  )
}

/** A link that looks like a HeroUI button, for moving to another page. */
export function ButtonLink({
  href,
  children,
  variant = 'primary',
  size = 'md',
}: {
  href: string
  children: React.ReactNode
  variant?: ButtonProps['variant']
  size?: ButtonProps['size']
}) {
  return (
    <RouterLink href={href} className={buttonVariants({ variant, size })}>
      {children}
    </RouterLink>
  )
}

/** Shows the message for a `?notice=` code after an action. */
export function Notice({ code }: { code: string | string[] | undefined | null }) {
  const notice = lookUpNotice(code ?? undefined)
  if (!notice) return null
  return (
    <Alert status={notice.tone === 'good' ? 'success' : 'danger'} role="status">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{notice.text}</Alert.Title>
      </Alert.Content>
    </Alert>
  )
}

export function Loading() {
  return (
    <div className="flex justify-center py-24" role="status">
      <Spinner aria-label="Loading" />
    </div>
  )
}

/**
 * A submit button that shows a spinner and is switched off while its form is being sent.
 * (HeroUI's `isPending` is not used: its screen-reader announcement is left behind, pointing at
 * a button that no longer exists, once the page changes.)
 */
export function SubmitButton({ children, ...props }: Omit<ButtonProps, 'type' | 'children'> & { children: React.ReactNode }) {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" {...props} isDisabled={pending || props.isDisabled}>
      {pending && <Spinner color="current" size="sm" aria-label="Sending" />}
      {children}
    </Button>
  )
}

/** A labelled text input or text area. */
export function Field({
  label,
  name,
  description,
  defaultValue,
  type = 'text',
  isRequired,
  multiline = false,
  placeholder,
  className = '',
}: {
  label: string
  name: string
  description?: string
  defaultValue?: string
  type?: 'text' | 'tel'
  isRequired?: boolean
  multiline?: boolean
  placeholder?: string
  className?: string
}) {
  return (
    <TextField
      name={name}
      type={type}
      defaultValue={defaultValue}
      isRequired={isRequired}
      autoComplete="off"
      variant="secondary"
      className={`flex flex-col gap-1.5 ${className}`}
    >
      <Label>{label}</Label>
      {multiline ? (
        <TextArea className="w-full" rows={3} placeholder={placeholder} />
      ) : (
        <Input className="w-full" placeholder={placeholder} />
      )}
      {description && <Description>{description}</Description>}
    </TextField>
  )
}

/** A labelled single-choice dropdown that submits with its form. */
export function SelectField({
  label,
  name,
  defaultValue,
  options,
}: {
  label: string
  name: string
  defaultValue: string
  options: { id: string; label: string }[]
}) {
  return (
    <Select name={name} defaultValue={defaultValue} variant="secondary" fullWidth className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {options.map((option) => (
            <ListBox.Item key={option.id} id={option.id} textValue={option.label}>
              {option.label}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  )
}

/** Label and value pairs, label on the left from tablet width up. */
export function Facts({ items }: { items: [label: string, value: React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-[9rem_1fr] sm:gap-y-3">
      {items.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="pt-2 text-sm leading-6 text-muted sm:pt-0">{label}</dt>
          <dd className="text-base leading-6">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Goodwill({ total, large = false }: { total: number; large?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 font-semibold ${large ? 'text-2xl' : 'text-base'}`}>
      <svg viewBox="0 0 24 24" className={large ? 'size-6 text-danger' : 'size-4 text-danger'} aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
        />
      </svg>
      {total} goodwill
    </span>
  )
}

/** Date helpers bound to the app's time zone, so server and browser print the same text. */
export function useFormat() {
  const { timeZone } = useApp()
  return {
    dateTime: (date: Date) => formatDateTime(date, timeZone),
    date: (date: Date) => formatDate(date, timeZone),
  }
}
