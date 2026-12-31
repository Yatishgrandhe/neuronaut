import { memo, type ReactNode } from "react";

/**
 * Draws the little markdown Pip writes: paragraphs, lists, bold, italic, inline code and code
 * blocks. Every piece becomes a React text node, so HTML in an answer shows as plain characters and
 * can never run. Links are drawn as their text only: Pip's web addresses can't be trusted.
 */
export function Markdown({ text }: { text: string }) {
  return (
    <>
      {blocks(text).map((b, i) =>
        "items" in b ? (
          <Piece key={i} kind={b.kind} text={b.items.join("\n")} start={b.start} />
        ) : (
          <Piece key={i} kind={b.kind} text={b.text} />
        ),
      )}
    </>
  );
}

type Block = { kind: "p" | "code"; text: string } | { kind: "ul" | "ol"; items: string[]; start?: number };

const ITEM = /^\s*(?:([-*•])|(\d{1,3})[.)])\s+(.*)$/;

export function blocks(text: string): Block[] {
  const out: Block[] = [];
  let code: string[] | null = null;
  let open = false; // whether the next line continues the last block
  for (const line of text.replace(/\r/g, "").split("\n")) {
    if (/^\s*```/.test(line)) {
      if (code) {
        out.push({ kind: "code", text: code.join("\n") });
        code = null;
      } else code = [];
      open = false;
      continue;
    }
    if (code) {
      code.push(line);
      continue;
    }
    if (!line.trim()) {
      open = false;
      continue;
    }
    const last = out.at(-1);
    const item = ITEM.exec(line);
    if (item) {
      const kind = item[1] ? "ul" : "ol";
      // A blank line between items is still the same list.
      if (last?.kind === kind) last.items.push(item[3]);
      else out.push({ kind, items: [item[3]], ...(item[2] ? { start: Number(item[2]) } : {}) });
      open = true;
    } else if (open && last && "items" in last) last.items[last.items.length - 1] += ` ${line.trim()}`;
    else if (open && last?.kind === "p") last.text += `\n${line.trim()}`;
    else {
      const heading = /^#{1,6}\s+(.*)$/.exec(line);
      out.push({ kind: "p", text: heading ? `**${heading[1].replace(/\*\*/g, "")}**` : line.trim() });
      open = !heading;
    }
  }
  if (code) out.push({ kind: "code", text: code.join("\n") }); // still streaming
  return out;
}

/**
 * One block of an answer. Its props are only strings and numbers, so while an answer streams the
 * blocks that have not changed are not drawn again; only the last one is.
 * List items are passed as one string joined with "\n" (an item never contains a line break).
 */
const Piece = memo(function Piece({ kind, text, start }: { kind: "p" | "code" | "ul" | "ol"; text: string; start?: number }) {
  if (kind === "code")
    return (
      <pre tabIndex={0}>
        <code>{text}</code>
      </pre>
    );
  if (kind === "p") return <p>{inline(text)}</p>;
  const items = text.split("\n").map((t, i) => <li key={i}>{inline(t)}</li>);
  return kind === "ul" ? <ul>{items}</ul> : <ol start={start}>{items}</ol>;
});

const INLINE = /`([^`\n]+)`|\*\*([^*\n](?:[^\n]*?[^*\n])?)\*\*|(?<![\w*])\*([^*\s](?:[^*\n]*[^*\s])?)\*(?![\w*])|\[([^\]\n]+)\]\((?:[^()\s]+)\)/g;

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let at = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index > at) out.push(text.slice(at, m.index));
    if (m[1] !== undefined) out.push(<code key={m.index}>{m[1]}</code>);
    else if (m[2] !== undefined) out.push(<strong key={m.index}>{inline(m[2])}</strong>);
    else if (m[3] !== undefined) out.push(<em key={m.index}>{inline(m[3])}</em>);
    else out.push(m[4]);
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

/** The same text without its marks, for screen readers. */
export const plain = (text: string) => text.replace(/```\w*|[*`]|^#+\s+/gm, "").replace(/\[([^\]\n]+)\]\([^)\s]+\)/g, "$1").trim();
