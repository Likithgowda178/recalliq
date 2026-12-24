import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ProblemTracker } from "@/features/problems/components/problem-tracker";
import { difficulties, type ProblemListItem } from "@/features/problems/types";

const problems: ProblemListItem[] = Array.from({ length: 12 }, (_, index) => ({
  id: String(index + 1),
  title: `Problem ${String(index + 1).padStart(2, "0")}`,
  topic: "Arrays",
  difficulty: difficulties[index % 3],
  status: "todo",
}));

const bodyRows = () =>
  within(screen.getByRole("table")).getAllByRole("row").slice(1);

describe("ProblemTracker", () => {
  it("says so when there are no problems", () => {
    render(<ProblemTracker problems={[]} />);
    expect(screen.getByText("No problems yet")).toBeDefined();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("moves between pages", async () => {
    render(<ProblemTracker problems={problems} />);
    expect(bodyRows()).toHaveLength(10);
    await userEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(bodyRows()).toHaveLength(2);
    expect(screen.getByText("11 to 12 of 12")).toBeDefined();
  });

  it("sorts difficulty from easy to hard", async () => {
    render(<ProblemTracker problems={problems} />);
    const header = () =>
      screen.getByRole("columnheader", { name: "Difficulty" });
    const button = within(header()).getByRole("button");

    await userEvent.click(button);
    if (header().getAttribute("aria-sort") !== "ascending") {
      await userEvent.click(button);
    }
    expect(header().getAttribute("aria-sort")).toBe("ascending");
    expect(within(bodyRows()[0]).getByText("Easy")).toBeDefined();
    expect(within(bodyRows()[9]).getByText("Hard")).toBeDefined();
  });

  it("returns to the first page when a search narrows the list", async () => {
    render(<ProblemTracker problems={problems} />);
    await userEvent.click(screen.getByRole("button", { name: "Next page" }));
    await userEvent.type(
      screen.getByLabelText("Search problems"),
      "problem 03",
    );
    expect(bodyRows()).toHaveLength(1);
  });

  it("filters, then clears from the no-match state", async () => {
    render(<ProblemTracker problems={problems} />);
    await userEvent.click(screen.getByRole("button", { name: "Filters" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Solved" }));
    await userEvent.click(screen.getByRole("button", { name: "Show results" }));

    expect(await screen.findByText("No matching problems")).toBeDefined();
    await userEvent.click(
      screen.getByRole("button", { name: "Clear search and filters" }),
    );
    expect(bodyRows()).toHaveLength(10);
  });
});
