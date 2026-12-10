import { Note, RedPen, Sheet } from "../notebook";

/** Fine / Not fine pairs, from DESIGN.md. Each row is the same task done two ways. */
const ROWS: [fine: string, notFine: string][] = [
  ["Asking it to quiz you before a test.", "Pasting the test into it."],
  ["Asking it to explain step 3 again, differently.", "Copying its worked solution as your homework."],
  ["Getting feedback on a paragraph you wrote.", "Turning in a paragraph it wrote."],
  ["Checking its claims against a real source.", "Citing it as the source."],
];

export function HonorCode() {
  return (
    <section className="hc" aria-labelledby="hc-h">
      <div className="wrap">
        <h2 id="hc-h" className="t-h2 hc-h">
          Using AI isn&rsquo;t cheating. Handing it your thinking is.
        </h2>
        <Sheet className="hc-sheet">
          <table className="hc-table">
            <caption className="visually-hidden">The same task done two ways: fine, and not fine</caption>
            <thead>
              <tr>
                <th scope="col">
                  <span className="hc-col">
                    <RedPen shape="check" /> Fine
                  </span>
                </th>
                <th scope="col">
                  <span className="hc-col">
                    <RedPen shape="x" /> Not fine
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map(([fine, notFine]) => (
                <tr key={fine}>
                  <td>
                    <span className="hc-label">
                      <RedPen shape="check" draw="none" /> Fine
                    </span>
                    {fine}
                  </td>
                  <td>
                    <span className="hc-label">
                      <RedPen shape="x" draw="none" /> Not fine
                    </span>
                    {notFine}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Note tone="redpen" rotate={-1} className="hc-foot">
            Your teacher&rsquo;s rules beat ours. When in doubt, ask them.
          </Note>
        </Sheet>
      </div>
    </section>
  );
}
