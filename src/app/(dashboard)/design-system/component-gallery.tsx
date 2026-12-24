"use client";

import { useState } from "react";
import { Inbox } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  DataTable,
  dataTableColumnHelper,
} from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Notice } from "@/components/shared/notice";
import { ProgressMeter } from "@/components/shared/progress-meter";
import { SectionCard } from "@/components/shared/section-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { DifficultyBadge } from "@/features/problems/components/problem-badges";
import {
  difficulties,
  difficultyLabels,
  type Difficulty,
} from "@/features/problems/types";

const colours = [
  { name: "Primary", className: "bg-primary" },
  { name: "Accent", className: "bg-accent" },
  { name: "Muted", className: "bg-muted" },
  { name: "Border", className: "bg-border" },
  { name: "Success", className: "bg-success" },
  { name: "Warning", className: "bg-warning" },
  { name: "Info", className: "bg-info" },
  { name: "Destructive", className: "bg-destructive" },
];

type SampleRow = { id: string; name: string; difficulty: Difficulty };

// Sample rows for this page only. The product never shows them.
const sampleRows: SampleRow[] = Array.from({ length: 24 }, (_, index) => ({
  id: `sample-${index + 1}`,
  name: `Sample row ${index + 1}`,
  difficulty: difficulties[index % difficulties.length],
}));

const column = dataTableColumnHelper<SampleRow>();
const sampleColumns = column.columns([
  column.accessor("name", { header: "Name" }),
  column.accessor("difficulty", {
    header: "Difficulty",
    cell: ({ row }) => <DifficultyBadge difficulty={row.original.difficulty} />,
  }),
]);

const difficultyItems = difficulties.map((value) => ({
  value,
  label: difficultyLabels[value],
}));

export function ComponentGallery() {
  const [done, setDone] = useState(3);

  return (
    <div className="space-y-4">
      <SectionCard title="Colours">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {colours.map(({ name, className }) => (
            <li key={name}>
              <div className={`h-10 rounded-lg border ${className}`} />
              <span className="mt-1 block">{name}</span>
            </li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard title="Buttons and badges">
        <div className="flex flex-wrap gap-2">
          <Button>Default</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructive</Button>
          <Button variant="link">Link</Button>
          <Button disabled>Disabled</Button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge>Default</Badge>
          <Badge variant="secondary">Secondary</Badge>
          <Badge variant="outline">Outline</Badge>
          <Badge variant="destructive">Destructive</Badge>
        </div>
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Form controls">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="sample-input">Input</Label>
              <Input id="sample-input" placeholder="Placeholder text" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sample-select">Select</Label>
              <Select items={difficultyItems} defaultValue="easy">
                <SelectTrigger id="sample-select" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {difficultyItems.map(({ value, label }) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Dialogs and toasts">
          <div className="flex flex-wrap gap-2">
            <Dialog>
              <DialogTrigger render={<Button variant="outline" />}>
                Open dialog
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Sample dialog</DialogTitle>
                  <DialogDescription>
                    Press Escape or the close button to return.
                  </DialogDescription>
                </DialogHeader>
              </DialogContent>
            </Dialog>
            <ConfirmDialog
              trigger={<Button variant="outline">Open confirmation</Button>}
              title="Delete this sample?"
              description="Nothing is deleted. This shows the destructive style."
              confirmLabel="Delete sample"
              destructive
              onConfirm={() => {
                toast.success("Sample confirmed");
              }}
            />
            <Button
              variant="outline"
              onClick={() => toast.error("Sample error message")}
            >
              Show error toast
            </Button>
          </div>
        </SectionCard>

        <SectionCard title="Progress">
          <ProgressMeter label="Sample progress" value={done} max={8} />
          <div className="mt-4 flex gap-2">
            <Button
              variant="outline"
              disabled={done === 0}
              onClick={() => setDone(done - 1)}
            >
              Remove one
            </Button>
            <Button
              variant="outline"
              disabled={done === 8}
              onClick={() => setDone(done + 1)}
            >
              Add one
            </Button>
          </div>
        </SectionCard>

        <SectionCard title="Loading">
          <LoadingState />
          <div className="space-y-2">
            <Skeleton className="h-4" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </SectionCard>

        <SectionCard title="Empty">
          <EmptyState
            icon={Inbox}
            title="Nothing here"
            description="Says what will appear, and offers a next step."
          />
        </SectionCard>

        <SectionCard title="Error">
          <ErrorState
            className="py-4"
            onRetry={() => toast.info("Retry pressed")}
          />
        </SectionCard>
      </div>

      <Notice>A notice gives neutral information about nearby content.</Notice>

      <SectionCard title="Table and pagination">
        <DataTable
          caption="Sample rows"
          columns={sampleColumns}
          data={sampleRows}
          getRowId={(row) => row.id}
          renderListItem={(row) => (
            <div className="flex justify-between gap-3">
              {row.name}
              <DifficultyBadge difficulty={row.difficulty} />
            </div>
          )}
          emptyState={<EmptyState icon={Inbox} title="Nothing here" />}
        />
      </SectionCard>
    </div>
  );
}
