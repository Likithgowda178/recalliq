import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ProblemPicker } from "@/features/problems/components/problem-picker";

type ProblemFieldProps = {
  /** The title of the linked problem. */
  title: string | null;
  removeLabel: string;
  onChange: (problem: { id: string; title: string } | null) => void;
};

/** Links a record, such as a note, to one problem or to none. */
export function ProblemField({
  title,
  removeLabel,
  onChange,
}: ProblemFieldProps) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm leading-none font-medium">
        Problem (optional)
      </legend>
      {title ? (
        <div className="flex items-center gap-2 rounded-lg border py-1 pr-1 pl-3">
          <span className="min-w-0 flex-1 text-sm break-words">{title}</span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={removeLabel}
            onClick={() => onChange(null)}
          >
            <X aria-hidden="true" />
          </Button>
        </div>
      ) : (
        <ProblemPicker label="Find a problem" onPick={onChange} />
      )}
    </fieldset>
  );
}
