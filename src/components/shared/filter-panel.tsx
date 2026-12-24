"use client";

import { SlidersHorizontal } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export type FilterGroup = {
  id: string;
  label: string;
  options: { value: string; label: string }[];
};

/** Selected option values, keyed by filter group id. */
export type FilterValues = Record<string, string[]>;

type FilterPanelProps = {
  title: string;
  groups: FilterGroup[];
  values: FilterValues;
  onValuesChange: (values: FilterValues) => void;
};

export function countActiveFilters(values: FilterValues) {
  return Object.values(values).reduce((sum, value) => sum + value.length, 0);
}

export function FilterPanel({
  title,
  groups,
  values,
  onValuesChange,
}: FilterPanelProps) {
  const activeCount = countActiveFilters(values);

  function toggle(groupId: string, option: string, checked: boolean) {
    const current = values[groupId] ?? [];
    onValuesChange({
      ...values,
      [groupId]: checked
        ? [...current, option]
        : current.filter((value) => value !== option),
    });
  }

  return (
    <Sheet>
      <SheetTrigger render={<Button variant="outline" size="lg" />}>
        <SlidersHorizontal aria-hidden="true" />
        Filters
        {activeCount > 0 ? (
          <Badge>
            {activeCount}
            <span className="sr-only"> active</span>
          </Badge>
        ) : null}
      </SheetTrigger>
      <SheetContent>
        <SheetHeader className="border-b">
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>Results update as you choose.</SheetDescription>
        </SheetHeader>
        <div className="flex-1 space-y-6 overflow-y-auto px-4">
          {groups.map((group) => (
            <fieldset key={group.id}>
              <legend className="mb-2 font-medium">{group.label}</legend>
              {group.options.map((option) => (
                <label
                  key={option.value}
                  className="-mx-2 flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-2 hover:bg-muted"
                >
                  <Checkbox
                    checked={(values[group.id] ?? []).includes(option.value)}
                    onCheckedChange={(checked) =>
                      toggle(group.id, option.value, checked)
                    }
                  />
                  {option.label}
                </label>
              ))}
            </fieldset>
          ))}
        </div>
        <SheetFooter className="flex-row border-t">
          <Button
            variant="outline"
            size="lg"
            className="flex-1"
            disabled={activeCount === 0}
            onClick={() => onValuesChange({})}
          >
            Clear filters
          </Button>
          <SheetClose render={<Button size="lg" className="flex-1" />}>
            Show results
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
