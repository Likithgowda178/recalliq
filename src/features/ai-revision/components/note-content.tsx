import { InlineText } from "@/features/ai-revision/components/inline-text";
import { sections, type AiNoteContent } from "@/features/ai-revision/content";

type Part = (typeof sections)[number]["parts"][number];

/** All sections of an AI note. Sections without text are left out. */
export function NoteContent({ content }: { content: AiNoteContent }) {
  const shown = sections
    .map(({ title, parts }) => ({
      title,
      parts: parts.filter(({ field }) => content[field].length > 0),
    }))
    .filter(({ parts }) => parts.length > 0);
  return (
    <div className="divide-y">
      {shown.map(({ title, parts }) => (
        <section key={title} className="space-y-3 py-5 first:pt-0 last:pb-0">
          <h3 className="text-base font-semibold">{title}</h3>
          {parts.map((part) => (
            <div key={part.field}>
              {part.label ? (
                <h4 className="mb-1 font-medium text-muted-foreground">
                  {part.label}
                </h4>
              ) : null}
              <PartContent part={part} content={content} />
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

function PartContent({
  part,
  content,
}: {
  part: Part;
  content: AiNoteContent;
}) {
  if (part.kind === "text") {
    return (
      <p className="leading-relaxed break-words whitespace-pre-wrap">
        <InlineText>{content[part.field]}</InlineText>
      </p>
    );
  }
  if (part.kind === "questions") {
    return (
      <ul className="space-y-2">
        {content.selfAssessment.map(({ question, answer }, index) => (
          <li key={index}>
            <details className="rounded-lg border px-3 py-2.5">
              <summary className="cursor-pointer font-medium break-words">
                <InlineText>{question}</InlineText>
              </summary>
              <p className="mt-2 break-words whitespace-pre-wrap">
                <InlineText>{answer}</InlineText>
              </p>
            </details>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <TextList items={content[part.field]} isOrdered={part.kind === "steps"} />
  );
}

export function TextList({
  items,
  isOrdered = false,
}: {
  items: string[];
  isOrdered?: boolean;
}) {
  const List = isOrdered ? "ol" : "ul";
  return (
    <List
      className={`space-y-1.5 pl-6 leading-relaxed ${isOrdered ? "list-decimal" : "list-disc"}`}
    >
      {items.map((item, index) => (
        <li key={index} className="break-words">
          <InlineText>{item}</InlineText>
        </li>
      ))}
    </List>
  );
}
