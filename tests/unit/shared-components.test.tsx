import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ErrorState } from "@/components/shared/error-state";
import { ProgressMeter } from "@/components/shared/progress-meter";
import { AuthForm } from "@/features/auth/components/auth-form";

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
  it("cannot be submitted while accounts do not exist", async () => {
    render(<AuthForm mode="login" />);
    const submit = screen.getByRole("button", { name: "Log in" });
    expect(submit).toHaveProperty("disabled", true);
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
