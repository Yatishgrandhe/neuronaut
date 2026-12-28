import Link from "next/link";
import { SceneHead } from "@/components/scene-head";
import "./study.css";

export const metadata = { title: "Page not found" };

/** Any address that is not a page: an empty locker, and the ways back in. */
export default function NotFound() {
  return (
    <>
      <SceneHead
        name="hallway"
        clip="hallway"
        title="This locker is empty"
        line="There&rsquo;s no page at this address. The link may be old or mistyped, and the course is just down the hall."
        action={
          <>
            <Link href="/learn" className="btn btn-primary btn-lg">
              See the course
            </Link>
            <Link href="/" className="btn-secondary">
              Go to the home page
            </Link>
          </>
        }
      />
      <div className="wrap not-found study-wrap">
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
    </>
  );
}
