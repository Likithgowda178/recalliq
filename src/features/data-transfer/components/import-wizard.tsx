"use client";

import { useRef, useState, useTransition } from "react";
import { CircleCheck, CircleX, Copy, Download, Upload } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import {
  DataTable,
  dataTableColumnHelper,
} from "@/components/shared/data-table";
import { FormError, FormField } from "@/components/shared/form-field";
import { SectionCard } from "@/components/shared/section-card";
import { StatTile } from "@/components/shared/stat-tile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  previewImportAction,
  runImportAction,
} from "@/features/data-transfer/actions";
import { parseCsv, toCsv, type ParsedCsv } from "@/features/data-transfer/csv";
import {
  dateFormatLabels,
  dateFormats,
  guessMapping,
  importFields,
  type ColumnMapping,
  type DateFormat,
} from "@/features/data-transfer/import-fields";
import type {
  ImportReport,
  RowResult,
} from "@/features/data-transfer/import-service";
import { readCsvFile } from "@/features/data-transfer/read-file";

type LoadedFile = {
  name: string;
  csv: string;
  header: string[];
  rows: Extract<ParsedCsv, { ok: true }>["rows"];
};

type Step =
  | { name: "file" }
  | { name: "columns"; file: LoadedFile }
  | { name: "preview" | "done"; file: LoadedFile; report: ImportReport };

const plural = (count: number, one: string) =>
  `${count} ${count === 1 ? one : `${one}s`}`;

function download(name: string, csv: string) {
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

/** The rows that were left out, as they were in the file, and why. */
function downloadLeftOut({ header, rows }: LoadedFile, report: ImportReport) {
  const cells = new Map(rows.map((row) => [row.line, row.cells]));
  download(
    "recalliq-rows-not-imported.csv",
    toCsv(
      ["Line", "Reason", ...header],
      report.rows
        .filter(({ outcome }) => outcome !== "add")
        .map(({ line, messages }) => [
          line,
          messages.join(" "),
          ...(cells.get(line) ?? []),
        ]),
    ),
  );
}

export function ImportWizard() {
  const [step, setStep] = useState<Step>({ name: "file" });
  const [mapping, setMapping] = useState<ColumnMapping>(() => guessMapping([]));
  const [dateFormat, setDateFormat] = useState<DateFormat>("ymd");
  const [failure, setFailure] = useState<string>();
  const [isPending, startTransition] = useTransition();

  async function openFile(file: File) {
    setFailure(undefined);
    const read = await readCsvFile(file);
    if (!read.ok) return setFailure(read.error);
    const parsed = parseCsv(read.text);
    if (!parsed.ok) return setFailure(parsed.error);
    if (!parsed.rows.length) {
      return setFailure("The file has a header but no rows.");
    }
    setMapping(guessMapping(parsed.header));
    setStep({
      name: "columns",
      file: {
        name: file.name,
        csv: read.text,
        header: parsed.header,
        rows: parsed.rows,
      },
    });
  }

  function send(file: LoadedFile, next: "preview" | "done") {
    const action = next === "preview" ? previewImportAction : runImportAction;
    startTransition(async () => {
      setFailure(undefined);
      const result = await action({ csv: file.csv, mapping, dateFormat }).catch(
        () => null,
      );
      if (result?.ok) setStep({ name: next, file, report: result.data });
      else {
        setFailure(
          result?.error ??
            (next === "preview"
              ? "The file was not checked. Try again."
              : "The import did not finish. Check your list before you try again."),
        );
      }
    });
  }

  function restart() {
    setStep({ name: "file" });
    setFailure(undefined);
  }

  return (
    <div className="space-y-4" aria-busy={isPending}>
      {failure ? <FormError>{failure}</FormError> : null}
      {step.name === "file" ? <FileStep onFile={openFile} /> : null}
      {step.name === "columns" ? (
        <ColumnsStep
          file={step.file}
          mapping={mapping}
          onMappingChange={setMapping}
          dateFormat={dateFormat}
          onDateFormatChange={setDateFormat}
          isPending={isPending}
          onBack={restart}
          onCheck={() => send(step.file, "preview")}
        />
      ) : null}
      {step.name === "preview" ? (
        <>
          <SectionCard
            title="Check the rows"
            description="Nothing has been saved yet."
          >
            <Counts report={step.report} done={false} />
            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                size="lg"
                disabled={isPending || step.report.counts.add === 0}
                onClick={() => send(step.file, "done")}
              >
                {isPending
                  ? "Importing"
                  : `Import ${plural(step.report.counts.add, "problem")}`}
              </Button>
              <Button
                variant="outline"
                size="lg"
                disabled={isPending}
                onClick={() => setStep({ name: "columns", file: step.file })}
              >
                Back to columns
              </Button>
              <Button
                variant="ghost"
                size="lg"
                disabled={isPending}
                onClick={restart}
              >
                Choose another file
              </Button>
            </div>
          </SectionCard>
          <RowTable rows={step.report.rows} />
        </>
      ) : null}
      {step.name === "done" ? (
        <>
          <SectionCard
            title={
              step.report.counts.add
                ? `${plural(step.report.counts.add, "problem")} imported`
                : "Nothing was imported"
            }
            description={
              step.report.counts.add
                ? "Solved problems without a next revision can be scheduled in Daily Revision."
                : undefined
            }
          >
            <Counts report={step.report} done />
            <div className="mt-4 flex flex-wrap gap-2">
              <ButtonLink href="/problems" size="lg">
                Go to problems
              </ButtonLink>
              {step.report.counts.duplicate + step.report.counts.error ? (
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => downloadLeftOut(step.file, step.report)}
                >
                  <Download aria-hidden="true" />
                  Download rows not imported
                </Button>
              ) : null}
              <Button variant="ghost" size="lg" onClick={restart}>
                Import another file
              </Button>
            </div>
          </SectionCard>
          <RowTable rows={step.report.rows} />
        </>
      ) : null}
    </div>
  );
}

function FileStep({ onFile }: { onFile: (file: File) => void }) {
  const input = useRef<HTMLInputElement>(null);

  return (
    <SectionCard
      title="Choose a file"
      description="CSV, up to 1 MB and 2,000 rows. The first line must hold the column names."
    >
      <div className="flex flex-wrap gap-2">
        <input
          ref={input}
          type="file"
          accept=".csv,text/csv"
          aria-label="CSV file"
          tabIndex={-1}
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            // Cleared, so that the same file can be chosen again once fixed.
            event.target.value = "";
            if (file) onFile(file);
          }}
        />
        <Button size="lg" onClick={() => input.current?.click()}>
          <Upload aria-hidden="true" />
          Choose CSV file
        </Button>
        <Button
          variant="outline"
          size="lg"
          onClick={() =>
            download(
              "recalliq-import-template.csv",
              toCsv(
                importFields.map(({ label }) => label),
                [],
              ),
            )
          }
        >
          <Download aria-hidden="true" />
          Download empty template
        </Button>
      </div>
    </SectionCard>
  );
}

type ColumnsStepProps = {
  file: LoadedFile;
  mapping: ColumnMapping;
  onMappingChange: (mapping: ColumnMapping) => void;
  dateFormat: DateFormat;
  onDateFormatChange: (format: DateFormat) => void;
  isPending: boolean;
  onBack: () => void;
  onCheck: () => void;
};

function ColumnsStep({
  file,
  mapping,
  onMappingChange,
  dateFormat,
  onDateFormatChange,
  isPending,
  onBack,
  onCheck,
}: ColumnsStepProps) {
  const missing = importFields.filter(
    (field) => "required" in field && mapping[field.id] === null,
  );
  const example = (column: number | null) => {
    if (column === null) return undefined;
    const value = file.rows
      .find(({ cells }) => cells[column]?.trim())
      ?.cells[column].trim();
    if (!value) return "This column is empty.";
    return `For example: ${value.length > 60 ? `${value.slice(0, 60)}…` : value}`;
  };

  return (
    <SectionCard
      title="Match the columns"
      description={`${file.name} has ${plural(file.rows.length, "row")}. Columns you do not choose are ignored.`}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {importFields.map((field) => (
          <FormField
            key={field.id}
            id={`import-${field.id}`}
            label={
              "required" in field ? field.label : `${field.label} (optional)`
            }
            hint={example(mapping[field.id])}
            error={
              missing.some(({ id }) => id === field.id)
                ? "Choose a column."
                : undefined
            }
            className="min-w-0 [&_p]:break-words"
          >
            {(control) => (
              <NativeSelect
                {...control}
                className="w-full [&>select]:h-9"
                value={mapping[field.id] ?? ""}
                onChange={(event) =>
                  onMappingChange({
                    ...mapping,
                    [field.id]:
                      event.target.value === ""
                        ? null
                        : Number(event.target.value),
                  })
                }
              >
                <NativeSelectOption value="">
                  Not in the file
                </NativeSelectOption>
                {file.header.map((name, index) => (
                  <NativeSelectOption key={index} value={index}>
                    {name || `Column ${index + 1}`}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            )}
          </FormField>
        ))}
        <FormField
          id="import-date-format"
          label="Dates in this file"
          hint="Excel often changes dates to the format of your computer."
        >
          {(control) => (
            <NativeSelect
              {...control}
              className="w-full [&>select]:h-9"
              value={dateFormat}
              onChange={(event) =>
                onDateFormatChange(event.target.value as DateFormat)
              }
            >
              {dateFormats.map((format) => (
                <NativeSelectOption key={format} value={format}>
                  {dateFormatLabels[format]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          )}
        </FormField>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          size="lg"
          disabled={isPending || missing.length > 0}
          onClick={onCheck}
        >
          {isPending ? "Checking" : "Check rows"}
        </Button>
        <Button
          variant="outline"
          size="lg"
          disabled={isPending}
          onClick={onBack}
        >
          Choose another file
        </Button>
      </div>
    </SectionCard>
  );
}

function Counts({ report, done }: { report: ImportReport; done: boolean }) {
  const { add, duplicate, error } = report.counts;
  return (
    <dl className="grid gap-3 sm:grid-cols-3">
      <StatTile label={done ? "Imported" : "Ready to import"} value={add} />
      <StatTile
        label="Duplicates"
        value={duplicate}
        detail={done ? "skipped" : "will be skipped"}
      />
      <StatTile
        label="Rows with errors"
        value={error}
        detail={done ? "not imported" : "will not be imported"}
      />
    </dl>
  );
}

const outcomes = {
  add: {
    label: "OK",
    icon: CircleCheck,
    className: "bg-success/10 text-success",
  },
  duplicate: {
    label: "Duplicate",
    icon: Copy,
    className: "bg-warning/10 text-warning",
  },
  error: {
    label: "Error",
    icon: CircleX,
    className: "bg-destructive/10 text-destructive",
  },
};

function OutcomeBadge({ outcome }: { outcome: RowResult["outcome"] }) {
  const { label, icon: Icon, className } = outcomes[outcome];
  return (
    <Badge variant="outline" className={className}>
      <Icon aria-hidden="true" />
      {label}
    </Badge>
  );
}

function Messages({ messages }: { messages: string[] }) {
  if (!messages.length) return null;
  return (
    <ul className="space-y-1 text-sm break-words whitespace-normal text-muted-foreground">
      {messages.map((message) => (
        <li key={message}>{message}</li>
      ))}
    </ul>
  );
}

const column = dataTableColumnHelper<RowResult>();
const columns = column.columns([
  column.accessor("line", { header: "Line" }),
  column.accessor("title", {
    header: "Title",
    cell: ({ row }) => (
      <span className="block max-w-60 font-medium break-words whitespace-normal">
        {row.original.title || "No title"}
      </span>
    ),
  }),
  column.accessor("outcome", {
    header: "Result",
    cell: ({ row }) => <OutcomeBadge outcome={row.original.outcome} />,
  }),
  column.accessor("messages", {
    header: "Details",
    enableSorting: false,
    cell: ({ row }) => <Messages messages={row.original.messages} />,
  }),
]);

const order = { error: 0, duplicate: 1, add: 2 };

/** Rows that need attention come first. */
function RowTable({ rows }: { rows: RowResult[] }) {
  const [sorted] = useState(() =>
    rows.toSorted(
      (a, b) => order[a.outcome] - order[b.outcome] || a.line - b.line,
    ),
  );
  return (
    <DataTable
      caption="Rows in the file"
      columns={columns}
      data={sorted}
      getRowId={(row) => String(row.line)}
      pageSize={20}
      emptyState={null}
      renderListItem={(row) => (
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-3">
            <p className="min-w-0 font-medium break-words">
              {row.title || "No title"}
              <span className="block text-sm font-normal text-muted-foreground">
                Line {row.line}
              </span>
            </p>
            <OutcomeBadge outcome={row.outcome} />
          </div>
          <Messages messages={row.messages} />
        </div>
      )}
    />
  );
}
