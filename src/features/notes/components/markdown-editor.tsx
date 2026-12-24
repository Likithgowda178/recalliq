"use client";

import { useRef } from "react";
import {
  Bold,
  Code,
  Heading2,
  Link as LinkIcon,
  List,
  SquareCode,
  type LucideIcon,
} from "lucide-react";

import type { FieldControlProps } from "@/components/shared/form-field";
import { Markdown } from "@/components/shared/markdown";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  applyFormat,
  type MarkdownFormat,
} from "@/features/notes/markdown-format";

const tools: { format: MarkdownFormat; label: string; icon: LucideIcon }[] = [
  { format: "bold", label: "Bold", icon: Bold },
  { format: "heading", label: "Heading", icon: Heading2 },
  { format: "list", label: "List", icon: List },
  { format: "link", label: "Link", icon: LinkIcon },
  { format: "code", label: "Inline code", icon: Code },
  { format: "codeBlock", label: "Code block", icon: SquareCode },
];

type MarkdownEditorProps = FieldControlProps & {
  value: string;
  onValueChange: (value: string) => void;
};

export function MarkdownEditor({
  value,
  onValueChange,
  ...control
}: MarkdownEditorProps) {
  const textarea = useRef<HTMLTextAreaElement>(null);

  function format(kind: MarkdownFormat) {
    const element = textarea.current;
    if (!element) return;
    const next = applyFormat(
      {
        text: value,
        start: element.selectionStart,
        end: element.selectionEnd,
      },
      kind,
    );
    onValueChange(next.text);
    // Wait for the new text, or the selection would be lost.
    requestAnimationFrame(() => {
      element.focus();
      element.setSelectionRange(next.start, next.end);
    });
  }

  return (
    <Tabs defaultValue="write" className="gap-2">
      <TabsList>
        <TabsTrigger value="write" className="px-3">
          Write
        </TabsTrigger>
        <TabsTrigger value="preview" className="px-3">
          Preview
        </TabsTrigger>
      </TabsList>
      <TabsContent value="write" keepMounted>
        <div
          role="group"
          aria-label="Formatting"
          className="mb-2 flex flex-wrap gap-1"
        >
          {tools.map(({ format: kind, label, icon: Icon }) => (
            <Button
              key={kind}
              variant="ghost"
              size="icon"
              aria-label={label}
              title={label}
              onClick={() => format(kind)}
            >
              <Icon aria-hidden="true" />
            </Button>
          ))}
        </div>
        <Textarea
          {...control}
          ref={textarea}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          rows={16}
          className="min-h-72 font-mono text-sm"
        />
      </TabsContent>
      <TabsContent value="preview">
        <div className="min-h-72 rounded-lg border p-4">
          {value.trim() ? (
            <Markdown>{value}</Markdown>
          ) : (
            <p className="text-muted-foreground">Nothing to preview yet.</p>
          )}
        </div>
      </TabsContent>
    </Tabs>
  );
}
