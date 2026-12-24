export type MarkdownFormat =
  "bold" | "heading" | "list" | "link" | "code" | "codeBlock";

type Edit = { text: string; start: number; end: number };

/** Applies a format to the selected part of a text, and says what to select. */
export function applyFormat(
  { text, start, end }: Edit,
  format: MarkdownFormat,
): Edit {
  const selected = text.slice(start, end);
  const replace = (
    from: number,
    to: number,
    before: string,
    body: string,
    after: string,
  ): Edit => ({
    text: text.slice(0, from) + before + body + after + text.slice(to),
    start: from + before.length,
    end: from + before.length + body.length,
  });

  if (format === "bold") {
    return replace(start, end, "**", selected || "bold text", "**");
  }
  if (format === "code") {
    return replace(start, end, "`", selected || "code", "`");
  }
  if (format === "link") {
    return selected
      ? replace(start, end, `[${selected}](`, "https://", ")")
      : replace(start, end, "[", "link text", "](https://)");
  }

  if (format === "codeBlock") {
    const before = start > 0 && text[start - 1] !== "\n" ? "\n" : "";
    const after = end < text.length && text[end] !== "\n" ? "\n" : "";
    return replace(
      start,
      end,
      `${before}\`\`\`\n`,
      selected || "code",
      `\n\`\`\`${after}`,
    );
  }

  // Headings and lists work on whole lines.
  const prefix = format === "heading" ? "## " : "- ";
  const lineStart = text.lastIndexOf("\n", start - 1) + 1;
  const nextBreak = text.indexOf("\n", end);
  const lineEnd = nextBreak === -1 ? text.length : nextBreak;
  const body = text
    .slice(lineStart, lineEnd)
    .split("\n")
    .map((line) => prefix + line)
    .join("\n");
  const edited = replace(lineStart, lineEnd, "", body, "");
  return { ...edited, start: edited.end };
}
