'use client'

import { Field, SelectField } from '../kit'
import {
  KIND_LABELS,
  REQUEST_KINDS,
  REQUEST_SOURCES,
  SOURCE_LABELS,
  type RequestKind,
  type RequestSource,
  UNKNOWN_TEXTER,
} from '@/lib/types'

export type RequestFormValues = {
  seniorName: string
  seniorPhone: string
  kind: RequestKind
  summary: string
  privateNotes: string
  neighborhood: string
  address: string
  preferredTime: string
  source: RequestSource
}

export const EMPTY_REQUEST: RequestFormValues = {
  seniorName: '',
  seniorPhone: '',
  kind: 'company',
  summary: '',
  privateNotes: '',
  neighborhood: '',
  address: '',
  preferredTime: '',
  source: 'phone',
}

/** The fields of a visit request. `showAddress` is off when first logging a phone message. */
export function RequestFields({
  values,
  showAddress,
}: {
  values: RequestFormValues
  showAddress: boolean
}) {
  return (
    <div className="grid items-start gap-x-5 gap-y-6 sm:grid-cols-2">
      <Field
        label="Their name"
        name="seniorName"
        isRequired
        defaultValue={values.seniorName === UNKNOWN_TEXTER ? '' : values.seniorName}
      />
      <Field label="Phone number" name="seniorPhone" type="tel" isRequired defaultValue={values.seniorPhone} />
      <SelectField
        label="What they would like"
        name="kind"
        defaultValue={values.kind}
        options={REQUEST_KINDS.map((kind) => ({ id: kind, label: KIND_LABELS[kind] }))}
      />
      <SelectField
        label="How it reached us"
        name="source"
        defaultValue={values.source}
        options={REQUEST_SOURCES.map((source) => ({ id: source, label: SOURCE_LABELS[source] }))}
      />
      <Field
        label="Neighborhood"
        name="neighborhood"
        isRequired
        defaultValue={values.neighborhood}
        description="Volunteers see this before they accept."
      />
      <Field
        label="When suits them"
        name="preferredTime"
        defaultValue={values.preferredTime}
        placeholder="e.g. Thursday morning"
      />
      <Field
        label="A line for volunteers"
        name="summary"
        isRequired
        multiline
        defaultValue={values.summary}
        description="Shown to volunteers before they accept. Leave out the surname, address and anything private."
        className="sm:col-span-2"
      />
      {showAddress ? (
        <Field
          label="Address"
          name="address"
          defaultValue={values.address}
          description="Take this on the callback. Only the volunteer who accepts sees it, and only until the visit is finished. Not needed for a phone call."
          className="sm:col-span-2"
        />
      ) : (
        <input type="hidden" name="address" value={values.address} />
      )}
      <Field
        label="Private notes"
        name="privateNotes"
        multiline
        defaultValue={values.privateNotes}
        description="Only coordinators see these."
        className="sm:col-span-2"
      />
    </div>
  )
}
