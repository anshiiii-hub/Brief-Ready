export function PrintBrief({ text }: { text: string }) {
  return (
    <article className="formatted">
      {text.split("\n").map((line, i) => {
        if (line.startsWith("# ")) return <h1 key={i}>{line.slice(2)}</h1>;
        if (line.startsWith("## ")) return <h2 key={i}>{line.slice(3)}</h2>;
        if (line.startsWith("### ")) return <h3 key={i}>{line.slice(4)}</h3>;
        return line.trim() ? (
          <p key={i}>
            {line
              .replace(/^- \[x\] /i, "✓ ")
              .replace(/^- \[ \] /, "□ ")
              .replace(/^- /, "• ")}
          </p>
        ) : null;
      })}
    </article>
  );
}
