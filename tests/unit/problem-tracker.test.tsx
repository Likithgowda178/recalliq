import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ProblemTracker } from "@/features/problems/components/problem-tracker";
import { parseProblemListParams } from "@/features/problems/list-params";
import type { ProblemListItem } from "@/features/problems/types";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const setStatus = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/features/problems/actions", () => ({
  setProblemStatusAction: setStatus,
}));

const problem: ProblemListItem = {
  id: "one",
  title: "Two Sum",
  platform: "leetcode",
  topics: ["Arrays", "Hashing"],
  difficulty: "easy",
  status: "not_started",
};

function renderTracker(
  search = "",
  { problems = [problem], total = 45, trackedTotal = 60 } = {},
) {
  window.history.replaceState(null, "", `/problems${search}`);
  const params = Object.fromEntries(new URLSearchParams(search));
  render(
    <ProblemTracker
      problems={problems}
      total={total}
      trackedTotal={trackedTotal}
      params={parseProblemListParams(params)}
      topics={[{ id: "t", slug: "arrays", name: "Arrays" }]}
    />,
  );
}

describe("ProblemTracker", () => {
  beforeEach(() => vi.clearAllMocks());

  it("offers ways to begin when nothing is tracked", () => {
    renderTracker("", { problems: [], total: 0, trackedTotal: 0 });
    expect(screen.getByText("No problems yet")).toBeDefined();
    expect(screen.getByRole("link", { name: "Add problem" })).toBeDefined();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("asks the server for another page and keeps the filters", async () => {
    renderTracker("?status=solved");
    expect(screen.getByText("1 to 20 of 45")).toBeDefined();
    await userEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(router.replace).toHaveBeenCalledWith(
      "/problems?status=solved&page=2",
      { scroll: false },
    );
  });

  it("searches once typing pauses, from the first page", async () => {
    renderTracker("?page=2");
    await userEvent.type(screen.getByLabelText("Search problems"), "sum ");
    await waitFor(() => expect(router.replace).toHaveBeenCalledOnce());
    expect(router.replace.mock.calls[0][0]).toBe("/problems?q=sum");
  });

  it("asks the server to sort", async () => {
    renderTracker("?sort=title");
    const header = screen.getByRole("columnheader", { name: "Problem" });
    expect(header.getAttribute("aria-sort")).toBe("ascending");
    await userEvent.click(within(header).getByRole("button"));
    expect(router.replace.mock.calls[0][0]).toBe("/problems?sort=-title");
  });

  it("combines filters in the address", async () => {
    renderTracker("?difficulty=easy");
    await userEvent.click(screen.getByRole("button", { name: /^Filters/ }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Hard" }));
    const [address] = router.replace.mock.calls[0];
    expect(new URLSearchParams(address.split("?")[1]).get("difficulty")).toBe(
      "easy,hard",
    );
  });

  it("clears everything when nothing matches", async () => {
    renderTracker("?q=zzz&topic=arrays", { problems: [], total: 0 });
    await userEvent.click(
      screen.getByRole("button", { name: "Clear search and filters" }),
    );
    expect(router.replace.mock.lastCall?.[0]).toBe("/problems");
  });

  it("saves a status as soon as it is chosen", async () => {
    setStatus.mockResolvedValue({ ok: true });
    renderTracker();
    await userEvent.selectOptions(
      screen.getAllByLabelText("Status of Two Sum")[0],
      "solved",
    );
    expect(setStatus).toHaveBeenCalledWith({
      problemId: "one",
      status: "solved",
    });
  });
});
