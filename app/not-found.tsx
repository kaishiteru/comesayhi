import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="container narrow">
      <h1>We couldn&apos;t find that page</h1>
      <p className="lede">It may have been cancelled, or the link may be out of date.</p>
      <p>
        <Link href="/" className="btn btn-primary">
          Back to the start
        </Link>
      </p>
    </div>
  )
}
