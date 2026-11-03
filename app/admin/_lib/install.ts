"use client";

import { useSyncExternalStore } from "react";

/** Chrome/Edge/Android install prompt event (not yet in TypeScript's DOM lib). */
export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface InstallState {
  promptEvent: BeforeInstallPromptEvent | null;
  installed: boolean;
}

let state: InstallState = { promptEvent: null, installed: false };
const listeners = new Set<() => void>();
let started = false;

function setState(next: Partial<InstallState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

/**
 * Starts listening for install events. The browser fires `beforeinstallprompt`
 * once per page load, so this must run from a component that is always mounted.
 */
export function startInstallListener() {
  if (started || typeof window === "undefined") return;
  started = true;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    setState({ promptEvent: e as BeforeInstallPromptEvent });
  });
  window.addEventListener("appinstalled", () => setState({ promptEvent: null, installed: true }));
}

export async function promptInstall(): Promise<void> {
  const event = state.promptEvent;
  if (!event) return;
  await event.prompt();
  const { outcome } = await event.userChoice;
  setState({ promptEvent: null, installed: state.installed || outcome === "accepted" });
}

const SERVER_STATE: InstallState = { promptEvent: null, installed: false };

export function useInstallState(): InstallState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
    () => SERVER_STATE
  );
}
