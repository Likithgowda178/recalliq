import { SectionCard } from "@/components/shared/section-card";
import {
  masteryComponentLabels,
  masteryComponents,
  masteryRules,
} from "@/features/intelligence/mastery";

/** Explains the score with the same rules that calculate it. */
export function MasteryGuide() {
  const { weights, minSolved, strongFrom, weakBelow } = masteryRules;

  return (
    <SectionCard title="How the score works">
      <div className="space-y-4">
        <p>
          The score goes from 0 to 100 and adds up {masteryComponents.length}{" "}
          parts of your own practice. Harder problems count for more. No AI is
          involved, so the same practice always gives the same score.
        </p>
        <dl className="space-y-3">
          {masteryComponents.map((id) => (
            <div key={id}>
              <dt className="flex justify-between gap-3 font-medium">
                {masteryComponentLabels[id].label}
                <span className="tabular-nums">{weights[id]}%</span>
              </dt>
              <dd className="mt-0.5 text-pretty text-muted-foreground">
                {masteryComponentLabels[id].description}
              </dd>
            </div>
          ))}
        </dl>
        <p>
          A part without data is left out, and the others share its percentage.
        </p>
        <p>
          You need {minSolved} solved problems with a revision rating or a
          record of how you solved them. Before that, a score would mislead you,
          so none is shown.
        </p>
        <p>
          {strongFrom} and more is strong, and less than {weakBelow} is weak.
        </p>
      </div>
    </SectionCard>
  );
}
