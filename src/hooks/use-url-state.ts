"use client";

import {
  useEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";

type Changes = Record<string, string>;

const NO_CHANGES: Changes = {};

/**
 * Keeps list filters in the address, so that they survive a reload and can be
 * bookmarked. An empty value removes the parameter.
 *
 * `pending` holds changes that the server has not answered yet, so that a
 * control can show its new value at once.
 */
export function useUrlState() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [pending, addPending] = useOptimistic(
    NO_CHANGES,
    (current, changes: Changes) => ({ ...current, ...changes }),
  );
  // The address of a change that is still loading. It is a ref because a
  // delayed search calls the `update` of an earlier render.
  const target = useRef<string>(undefined);
  useEffect(() => {
    if (!isPending) target.current = undefined;
  }, [isPending]);

  function update(changes: Changes) {
    // Build on a change that is still loading, or it would be lost.
    const url = new URL(target.current ?? window.location.href);
    // Any change of filter or order starts again from the first page.
    if (!("page" in changes)) url.searchParams.delete("page");
    for (const [name, value] of Object.entries(changes)) {
      if (value) url.searchParams.set(name, value);
      else url.searchParams.delete(name);
    }
    target.current = url.href;
    startTransition(() => {
      addPending(changes);
      router.replace(`${url.pathname}${url.search}`, { scroll: false });
    });
  }

  return { isPending, pending, update };
}

/**
 * Text for a search box that follows the address without losing letters typed
 * while an earlier search is still loading.
 */
export function useSearchText(value: string, onSearch: (text: string) => void) {
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  const [sent, setSent] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  if (value !== seen) {
    setSeen(value);
    // A value we did not send came from a link or the back button.
    if (value !== sent) {
      setSent(value);
      setText(value);
    }
  }

  /** Searches once typing pauses, or at once with `now`. */
  function change(next: string, now = false) {
    setText(next);
    clearTimeout(timer.current);
    const search = () => {
      setSent(next.trim());
      onSearch(next.trim());
    };
    if (now) search();
    else timer.current = setTimeout(search, 300);
  }

  return [text, change] as const;
}
