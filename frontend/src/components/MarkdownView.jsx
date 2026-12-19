function renderInline(text) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    return <span key={index}>{part}</span>;
  });
}

export default function MarkdownView({ text }) {
  if (!text) return null;
  const blocks = [];
  let list = null;

  const flush = () => {
    if (!list) return;
    const items = list.items;
    blocks.push(
      list.ordered ? (
        <ol key={`list-${blocks.length}`} className="list-decimal">
          {items}
        </ol>
      ) : (
        <ul key={`list-${blocks.length}`} className="list-disc">
          {items}
        </ul>
      )
    );
    list = null;
  };

  text.split("\n").forEach((raw) => {
    const line = raw.trimEnd();
    const trimmed = line.trim();
    if (!trimmed) {
      flush();
      return;
    }
    if (trimmed.startsWith("### ")) {
      flush();
      blocks.push(<h3 key={`h-${blocks.length}`}>{renderInline(trimmed.slice(4))}</h3>);
      return;
    }
    if (trimmed.startsWith("## ")) {
      flush();
      blocks.push(<h2 key={`h-${blocks.length}`}>{renderInline(trimmed.slice(3))}</h2>);
      return;
    }
    const bullet = trimmed.match(/^[-*]\s+(.*)/);
    const numbered = trimmed.match(/^\d+\.\s+(.*)/);
    if (bullet || numbered) {
      const ordered = Boolean(numbered);
      if (!list || list.ordered !== ordered) {
        flush();
        list = { ordered, items: [] };
      }
      list.items.push(<li key={list.items.length}>{renderInline((bullet || numbered)[1])}</li>);
      return;
    }
    flush();
    blocks.push(
      <p key={`p-${blocks.length}`}>{renderInline(trimmed)}</p>
    );
  });
  flush();

  return <div className="markdown text-slate-700">{blocks}</div>;
}
