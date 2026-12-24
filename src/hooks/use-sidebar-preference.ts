"use client";

import { useSyncExternalStore } from "react";

export const sidebarPreferences = ["auto", "expanded", "collapsed"] as const;
export type SidebarPreference = (typeof sidebarPreferences)[number];

const STORAGE_KEY = "recalliq:sidebar";
const listeners = new Set<() => void>();

// Used when the browser blocks local storage, so the control still works.
let fallback: SidebarPreference = "auto";

function read(): SidebarPreference {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return sidebarPreferences.find((value) => value === stored) ?? "auto";
  } catch {
    return fallback;
  }
}

function write(value: SidebarPreference) {
  fallback = value;
  try {
    window.localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // The choice lasts until the page is reloaded.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** "auto" expands the sidebar on desktop and collapses it on tablets. */
export function useSidebarPreference() {
  const preference = useSyncExternalStore<SidebarPreference>(
    subscribe,
    read,
    () => "auto",
  );
  return [preference, write] as const;
}
