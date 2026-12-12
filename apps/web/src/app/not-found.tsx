import Link from "next/link";

/** Any address that is not a page: the same header band as every page, and the ways back in. */
export default function NotFound() {
  return (
    <div className="wrap not-found">
      <header className="page-head">
        <h1>This page isn&rsquo;t here</h1>
        <p className="lede">The link may be old or mistyped. Everything in the course is a click away from here.</p>
      </header>
      <div className="not-found-links">
        <Link href="/" className="btn btn-primary">
          Go to the home page
        </Link>
        <Link href="/learn" className="btn btn-ghost">
          See the course
        </Link>
      </div>
    </div>
  );
}
