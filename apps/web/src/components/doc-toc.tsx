/** The contents list beside a long document. Wide screens only (docs.css); on a phone the page is short sections. */
export function DocToc({ items }: { items: { id: string; label: string; note?: string }[] }) {
  return (
    <nav className="doc-toc" aria-label="On this page">
      <p>On this page</p>
      <ul>
        {items.map((it) => (
          <li key={it.id}>
            <a href={`#${it.id}`}>{it.label}</a>
            {it.note ? <span className="num">{it.note}</span> : null}
          </li>
        ))}
      </ul>
    </nav>
  );
}
