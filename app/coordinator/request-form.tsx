import {
  KIND_LABELS,
  REQUEST_KINDS,
  REQUEST_SOURCES,
  SOURCE_LABELS,
  type RequestKind,
  type RequestSource,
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
    <div className="form-grid">
      <div className="field">
        <label htmlFor="seniorName">Their name</label>
        <input id="seniorName" name="seniorName" type="text" required defaultValue={values.seniorName} autoComplete="off" />
      </div>
      <div className="field">
        <label htmlFor="seniorPhone">Phone number</label>
        <input id="seniorPhone" name="seniorPhone" type="tel" required defaultValue={values.seniorPhone} autoComplete="off" />
      </div>
      <div className="field">
        <label htmlFor="kind">What they would like</label>
        <select id="kind" name="kind" defaultValue={values.kind}>
          {REQUEST_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {KIND_LABELS[kind]}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="source">How it reached us</label>
        <select id="source" name="source" defaultValue={values.source}>
          {REQUEST_SOURCES.map((source) => (
            <option key={source} value={source}>
              {SOURCE_LABELS[source]}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="neighborhood">Neighborhood</label>
        <input id="neighborhood" name="neighborhood" type="text" required defaultValue={values.neighborhood} />
        <span className="hint">Volunteers see this before they accept.</span>
      </div>
      <div className="field">
        <label htmlFor="preferredTime">When suits them</label>
        <input id="preferredTime" name="preferredTime" type="text" defaultValue={values.preferredTime} placeholder="e.g. Thursday morning" />
      </div>
      <div className="field span-all">
        <label htmlFor="summary">A line for volunteers</label>
        <textarea id="summary" name="summary" required defaultValue={values.summary} />
        <span className="hint">
          Shown to volunteers before they accept. Leave out the surname, address and anything private.
        </span>
      </div>
      {showAddress ? (
        <div className="field span-all">
          <label htmlFor="address">Address</label>
          <input id="address" name="address" type="text" defaultValue={values.address} autoComplete="off" />
          <span className="hint">
            Take this on the callback. Only the volunteer who accepts sees it, and only until the visit is
            finished. Not needed for a phone call.
          </span>
        </div>
      ) : (
        <input type="hidden" name="address" value={values.address} />
      )}
      <div className="field span-all">
        <label htmlFor="privateNotes">Private notes</label>
        <textarea id="privateNotes" name="privateNotes" defaultValue={values.privateNotes} />
        <span className="hint">Only coordinators see these.</span>
      </div>
    </div>
  )
}
