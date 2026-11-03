"use client";

import { useCallback, useEffect, useState } from "react";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function redirectToLogin() {
  const next = window.location.pathname + window.location.search;
  window.location.assign(`/admin/login?next=${encodeURIComponent(next)}`);
}

/** Fetch wrapper for the admin API: JSON in/out, readable errors, login redirect on 401. */
export async function adminFetch<T>(input: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(input, {
    ...init,
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });

  if (res.status === 401) {
    redirectToLogin();
    throw new ApiError("Your session has expired. Please sign in again.", 401);
  }

  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      data && typeof data === "object" && "error" in data && typeof data.error === "string"
        ? data.error
        : `Request failed (${res.status}).`;
    throw new ApiError(message, res.status);
  }
  return data as T;
}

interface QueryState<T> {
  key: string | null;
  data?: T;
  error?: string;
}

/**
 * Minimal data-fetching hook. Keeps the previous data while a new request is in
 * flight (so lists don't flash empty), cancels stale requests, and exposes
 * `reload` and `setData` for optimistic updates.
 */
export function useAdminQuery<T>(url: string | null) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<QueryState<T>>({ key: null });
  const key = url ? `${url}#${version}` : null;

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    const requestKey = `${url}#${version}`;

    adminFetch<T>(url, { signal: controller.signal })
      .then((data) => setState({ key: requestKey, data }))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState((prev) => ({
          key: requestKey,
          data: prev.data,
          error: err instanceof Error ? err.message : "Something went wrong.",
        }));
      });

    return () => controller.abort();
  }, [url, version]);

  const loading = key !== null && state.key !== key;
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const setData = useCallback((data: T) => setState((prev) => ({ ...prev, data })), []);

  return {
    data: state.data,
    error: loading ? undefined : state.error,
    loading,
    reload,
    setData,
  };
}
