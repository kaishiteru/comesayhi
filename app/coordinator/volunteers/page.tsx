import { Suspense } from 'react'
import { addVolunteerAction } from '@/app/actions'
import { SubmitButton } from '@/app/submit-button'
import { Loading, Notice, type PageParams } from '@/app/ui'
import { requireRole } from '@/lib/auth'
import { formatDate } from '@/lib/format'
import { listOrganizations, listVolunteers } from '@/lib/people'

async function Content({ searchParams }: PageParams) {
  const coordinator = await requireRole('coordinator')
  const [{ notice }, volunteers, organizations] = await Promise.all([
    searchParams,
    listVolunteers(coordinator.id),
    listOrganizations(),
  ])

  return (
    <div className="container stack-lg">
      <div>
        <h1>Volunteers</h1>
        <p className="lede">
          Volunteers come from partner organizations, which screen them. Nobody is offered a visit until
          their organization has confirmed that screening.
        </p>
      </div>

      <Notice code={notice} />

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Organization</th>
              <th>Neighborhood</th>
              <th>Screening</th>
              <th className="num">Visits</th>
              <th className="num">Goodwill</th>
            </tr>
          </thead>
          <tbody>
            {volunteers.map((volunteer) => (
              <tr key={volunteer.id}>
                <td>
                  <strong>{volunteer.fullName}</strong>
                  <br />
                  <span className="small muted">{volunteer.phone}</span>
                </td>
                <td>{volunteer.organizationName}</td>
                <td>{volunteer.neighborhood}</td>
                <td>
                  {!volunteer.active ? (
                    <span className="tag tag-plain">Taking a break</span>
                  ) : volunteer.vettingConfirmedOn ? (
                    <span className="tag tag-good">
                      Confirmed {formatDate(volunteer.vettingConfirmedOn)}
                    </span>
                  ) : (
                    <span className="tag tag-warn">Not confirmed yet</span>
                  )}
                </td>
                <td className="num">{volunteer.visitsCompleted}</td>
                <td className="num">{volunteer.goodwill}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="card stack">
        <h2>Add a volunteer</h2>
        <form action={addVolunteerAction} className="stack">
          <div className="form-grid">
            <div className="field">
              <label htmlFor="fullName">Full name</label>
              <input id="fullName" name="fullName" type="text" required autoComplete="off" />
            </div>
            <div className="field">
              <label htmlFor="phone">Phone number</label>
              <input id="phone" name="phone" type="tel" autoComplete="off" />
            </div>
            <div className="field">
              <label htmlFor="organizationId">Partner organization</label>
              <select id="organizationId" name="organizationId" required>
                {organizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="neighborhood">Neighborhood</label>
              <input id="neighborhood" name="neighborhood" type="text" required />
            </div>
            <label className="choice span-all">
              <input type="checkbox" name="vettingConfirmed" value="yes" />
              <span>
                <strong>Their organization has confirmed their screening</strong>
                <br />
                <span className="small muted">
                  Leave this unticked until you have it from the organization. They can&apos;t be offered
                  visits without it.
                </span>
              </span>
            </label>
          </div>
          <div>
            <SubmitButton>Add volunteer</SubmitButton>
          </div>
        </form>
      </section>
    </div>
  )
}

export default function VolunteersPage(props: PageParams) {
  return (
    <Suspense fallback={<Loading />}>
      <Content {...props} />
    </Suspense>
  )
}
