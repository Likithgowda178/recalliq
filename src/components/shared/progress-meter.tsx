"use client";

import { useId } from "react";

import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@/components/ui/progress";

type ProgressMeterProps = {
  label: string;
  value: number;
  max: number;
};

/** Shows completed work as a count, for example "3 of 12". */
export function ProgressMeter({ label, value, max }: ProgressMeterProps) {
  const labelId = useId();
  const text = `${value} of ${max}`;

  return (
    <Progress
      aria-labelledby={labelId}
      value={value}
      max={Math.max(max, 1)}
      getAriaValueText={() => text}
      className="gap-2"
    >
      <ProgressLabel id={labelId}>{label}</ProgressLabel>
      <ProgressValue>{() => text}</ProgressValue>
    </Progress>
  );
}
