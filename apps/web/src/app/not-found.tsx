import Link from "next/link";
import { StudyArt } from "@/components/study-art";
import "./study.css";

export const metadata = { title: "Page not found" };

/** Any address that is not a page: a bridge that stops halfway, and the ways back in. */
export default function NotFound() {
  return (
    <div className="wrap not-found study-wrap">
      <header className="page-head">
        <h1>This page isn&rsquo;t here</h1>
        <p className="lede">The link may be old or mistyped.</p>
      </header>
      <div className="st-lead">
        <div className="st-copy">
          <h2>The path stops here, but the course doesn&rsquo;t</h2>
          <div className="st-actions">
            <Link href="/learn" className="btn btn-primary btn-lg">
              See the course
            </Link>
            <Link href="/" className="btn-secondary">
              Go to the home page
            </Link>
          </div>
          <ul className="st-list nf-links">
            <li>
              <Link href="/practice">Practice</Link>
            </li>
            <li>
              <Link href="/ask">Ask Pip a question</Link>
            </li>
            <li>
              <Link href="/dashboard">My progress</Link>
            </li>
          </ul>
        </div>
        <StudyArt name="f4-limits" priority sizes="(min-width: 768px) 50vw, 100vw" />
      </div>
    </div>
  );
}
