import type { LucideIcon } from "lucide-react";

type OptionCardsProps<TValue extends string> = {
  name: string;
  legend: string;
  options: {
    value: TValue;
    label: string;
    description: string;
    icon: LucideIcon;
  }[];
  /** Undefined until the saved choice is known. */
  value: TValue | undefined;
  onValueChange: (value: TValue) => void;
};

/** A single choice shown as cards, built on native radio buttons. */
export function OptionCards<TValue extends string>({
  name,
  legend,
  options,
  value,
  onValueChange,
}: OptionCardsProps<TValue>) {
  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <div className="grid gap-3 sm:grid-cols-3">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer gap-3 rounded-lg border p-3 transition-colors hover:bg-muted has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onValueChange(option.value)}
              className="sr-only"
            />
            <option.icon
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>
              <span className="block font-medium">{option.label}</span>
              <span className="mt-0.5 block text-muted-foreground">
                {option.description}
              </span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
