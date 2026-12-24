import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  DataTable,
  dataTableColumnHelper,
} from "@/components/shared/data-table";
import { ErrorState } from "@/components/shared/error-state";
import { Markdown } from "@/components/shared/markdown";
import { ProgressMeter } from "@/components/shared/progress-meter";
import { AuthForm } from "@/features/auth/components/auth-form";

const signUp = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/client", () => ({
  authClient: { signUp: { email: signUp }, signIn: { email: vi.fn() } },
}));
vi.mock("@/features/settings/actions", () => ({
  setInitialTimeZoneAction: vi.fn(),
}));

function renderConfirm(onConfirm: () => void | Promise<void>) {
  render(
    <ConfirmDialog
      trigger={<button type="button">Open</button>}
      title="Delete note?"
      description="This cannot be undone."
      confirmLabel="Delete note"
      destructive
      onConfirm={onConfirm}
    />,
  );
}

describe("ConfirmDialog", () => {
  it("does nothing when cancelled", async () => {
    const onConfirm = vi.fn();
    renderConfirm(onConfirm);
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("stays open until the action finishes", async () => {
    let finish = () => {};
    renderConfirm(() => new Promise<void>((resolve) => (finish = resolve)));
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    const confirm = screen.getByRole("button", { name: "Delete note" });
    await userEvent.click(confirm);

    expect(confirm).toHaveProperty("disabled", true);
    expect(screen.getByRole("alertdialog")).toBeDefined();
    finish();
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });
});

describe("ErrorState", () => {
  it("offers a retry only when one is possible", async () => {
    const onRetry = vi.fn();
    const { rerender } = render(<ErrorState />);
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<ErrorState onRetry={onRetry} />);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

describe("ProgressMeter", () => {
  it("announces a count", () => {
    render(<ProgressMeter label="Arrays" value={3} max={8} />);
    const meter = screen.getByRole("progressbar", { name: "Arrays" });
    expect(meter.getAttribute("aria-valuetext")).toBe("3 of 8");
  });
});

describe("AuthForm", () => {
  it("explains what is missing instead of sending it", async () => {
    render(<AuthForm mode="register" />);
    await userEvent.type(screen.getByLabelText("Password"), "short");
    await userEvent.click(
      screen.getByRole("button", { name: "Create account" }),
    );

    expect(await screen.findByText("Enter your name.")).toBeDefined();
    expect(screen.getByText("Use at least 8 characters.")).toBeDefined();
    expect(screen.getByLabelText("Email").getAttribute("aria-invalid")).toBe(
      "true",
    );
    expect(signUp).not.toHaveBeenCalled();
  });

  it("shows and hides the password", async () => {
    render(<AuthForm mode="login" />);
    const input = screen.getByLabelText("Password");
    expect(input.getAttribute("type")).toBe("password");
    await userEvent.click(
      screen.getByRole("button", { name: "Show password" }),
    );
    expect(input.getAttribute("type")).toBe("text");
  });
});

describe("Markdown", () => {
  it("renders formatting but never HTML or script links", () => {
    const { container } = render(
      <Markdown>
        {
          "# Idea\n\n<img src=x onerror=alert(1)>\n\n[bad](javascript:alert(1))\n\n```\ncode\n```"
        }
      </Markdown>,
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Idea" }),
    ).toBeDefined();
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("a")?.getAttribute("href")).toBeFalsy();
    expect(container.querySelector("pre code")?.textContent).toContain("code");
  });
});

describe("DataTable", () => {
  type Row = { id: string; name: string; size: number };
  const column = dataTableColumnHelper<Row>();
  const columns = column.columns([
    column.accessor("name", { header: "Name" }),
    column.accessor("size", { header: "Size" }),
  ]);
  const rows: Row[] = Array.from({ length: 12 }, (_, index) => ({
    id: String(index),
    name: `Row ${index}`,
    size: 12 - index,
  }));
  const bodyRows = () =>
    within(screen.getByRole("table")).getAllByRole("row").slice(1);

  it("sorts and pages by itself", async () => {
    render(
      <DataTable
        caption="Rows"
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        renderListItem={(row) => row.name}
        emptyState="Empty"
      />,
    );
    expect(bodyRows()).toHaveLength(10);
    const header = () => screen.getByRole("columnheader", { name: "Size" });
    await userEvent.click(within(header()).getByRole("button"));
    if (header().getAttribute("aria-sort") !== "ascending") {
      await userEvent.click(within(header()).getByRole("button"));
    }
    expect(within(bodyRows()[0]).getByText("Row 11")).toBeDefined();
    await userEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(screen.getByText("11 to 12 of 12")).toBeDefined();
  });
});
