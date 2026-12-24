type StepsListProps = {
  steps: { title: string; description: string }[];
};

/** A numbered explanation of a process that happens in order. */
export function StepsList({ steps }: StepsListProps) {
  return (
    <ol className="space-y-4">
      {steps.map((step, index) => (
        <li key={step.title} className="flex gap-3">
          <span
            className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground"
            aria-hidden="true"
          >
            {index + 1}
          </span>
          <div>
            <p className="font-medium">{step.title}</p>
            <p className="mt-0.5 text-pretty text-muted-foreground">
              {step.description}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
