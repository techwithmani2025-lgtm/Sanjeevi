import { Fragment, ReactNode } from "react";

/** Renders **bold** safely (no HTML injection). */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((chunk, i) =>
    chunk.startsWith("**") && chunk.endsWith("**") ? (
      <strong key={i}>{chunk.slice(2, -2)}</strong>
    ) : (
      <Fragment key={i}>{chunk}</Fragment>
    )
  );
}

/** Tiny renderer: paragraphs + "- " / "* " bullet lists. */
export default function MessageText({ text }: { text: string }) {
  const lines = text.split("\n").map((l) => l.trimEnd());
  const blocks: ReactNode[] = [];
  let list: string[] = [];

  const flush = () => {
    if (list.length) {
      blocks.push(
        <ul key={`ul-${blocks.length}`}>
          {list.map((item, i) => (
            <li key={i}>{inline(item)}</li>
          ))}
        </ul>
      );
      list = [];
    }
  };

  for (const line of lines) {
    const m = line.match(/^\s*(?:[-*•]|\d+\.)\s+(.*)$/);
    if (m) {
      list.push(m[1]);
    } else if (line.trim()) {
      flush();
      blocks.push(<p key={`p-${blocks.length}`}>{inline(line.replace(/^#+\s*/, ""))}</p>);
    } else {
      flush();
    }
  }
  flush();
  return <>{blocks}</>;
}
