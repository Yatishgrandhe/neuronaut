import Link from "next/link";
import { PipSticker, Sheet } from "../notebook";

/** The example conversation from DESIGN.md: Pip turns down the essay and asks a question back. */
const LINES: { who: "You" | "Pip"; text: string }[] = [
  { who: "You", text: "can you write my essay on the great gatsby" },
  { who: "Pip", text: "Nope — but I’ll help you find your argument. What did you notice about the green light?" },
  { who: "You", text: "it’s like… something he can’t reach?" },
  { who: "Pip", text: "That’s a thesis starting to form. What else in the book is just out of reach?" },
];

export function AskPipSection() {
  return (
    <section id="home-pip" className="ap" aria-labelledby="ap-h">
      <div className="wrap ap-grid">
        <div className="ap-copy">
          <PipSticker size={168} pose="idle" lookAtCursor rotate={-5} className="ap-pip" />
          <h2 id="ap-h" className="t-h2">
            Pip helps. Pip won&rsquo;t do it for you.
          </h2>
          <p className="t-body ap-body">
            Pip is the course&rsquo;s AI tutor: hints and explanations, not answers to graded work. Ask Pip is optional and asks
            for your OK first. Only what you type there leaves your device. <Link href="/privacy">What Pip sees</Link>
          </p>
        </div>
        <div className="ap-side">
          <Sheet as="figure" className="ap-sheet">
            <figcaption className="ap-cap">An example conversation</figcaption>
            <dl className="ap-lines">
              {LINES.map((l) => (
                <div key={l.text} className="ap-line" data-who={l.who}>
                  <dt>{l.who}</dt>
                  <dd>{l.text}</dd>
                </div>
              ))}
            </dl>
          </Sheet>
          <Link href="/ask" className="btn btn-primary btn-lg ap-cta">
            Ask Pip a question
          </Link>
        </div>
      </div>
    </section>
  );
}
