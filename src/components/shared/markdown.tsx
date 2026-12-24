import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

const components: Components = {
  // The page already has a first-level heading. Notes mostly start at the
  // second level, so moving only the first one keeps the levels in order.
  h1: ({ children }) => <h2 className="text-xl">{children}</h2>,
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow">
      {children}
    </a>
  ),
  // Focusable, so that wide code and tables can be scrolled with the keyboard.
  pre: ({ children }) => (
    <pre tabIndex={0} role="group" aria-label="Code">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div
      tabIndex={0}
      role="group"
      aria-label="Table"
      className="overflow-x-auto"
    >
      <table>{children}</table>
    </div>
  ),
};

/** Renders Markdown. HTML inside the text is dropped, not rendered. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={components}
        skipHtml
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
