"use client";

import { useEffect } from "react";
import { startInstallListener } from "../_lib/install";

/**
 * Registers the admin service worker (production only, to keep dev HMR predictable)
 * and starts capturing the browser's install prompt.
 */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    startInstallListener();
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/admin-sw.js", { scope: "/admin" }).catch((err) => {
      console.error("[admin] service worker registration failed:", err);
    });
  }, []);
  return null;
}
