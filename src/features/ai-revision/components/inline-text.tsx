/**
 * Text written by AI, with `code` between backticks. Nothing else is
 * interpreted, so a formula such as n*m*k stays as it is, and text that was
 * planted in the input cannot turn into a link or load an image.
 */
export function InlineText({ children }: { children: string }) {
  return children.split(/`([^`\n]+)`/).map((part, index) =>
    index % 2 ? (
      <code
        key={index}
        className="rounded bg-muted px-1 py-0.5 font-mono text-[0.875em]"
      >
        {part}
      </code>
    ) : (
      part
    ),
  );
}
