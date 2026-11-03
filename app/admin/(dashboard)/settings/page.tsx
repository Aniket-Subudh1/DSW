"use client";

import { useState, useSyncExternalStore } from "react";
import { CheckCircle2, Download, LogOut, MonitorDown, Share, SquarePlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { logout } from "../../_components/AdminShell";
import { promptInstall, useInstallState } from "../../_lib/install";
import { Button, Card, Eyebrow, fontDisplay, fontMono, fontSans } from "../../_components/ui";

const STANDALONE_QUERY = "(display-mode: standalone)";

function subscribeStandalone(callback: () => void) {
  const mql = window.matchMedia(STANDALONE_QUERY);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getStandalone() {
  return (
    window.matchMedia(STANDALONE_QUERY).matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

const noopSubscribe = () => () => {};

function getIsIos() {
  const ua = navigator.userAgent;
  // iPadOS 13+ reports itself as Mac; detect it via touch support.
  return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

export default function SettingsPage() {
  const { promptEvent, installed: justInstalled } = useInstallState();
  const isStandalone = useSyncExternalStore(subscribeStandalone, getStandalone, () => false);
  const isIos = useSyncExternalStore(noopSubscribe, getIsIos, () => false);
  const [signingOut, setSigningOut] = useState(false);

  const installed = isStandalone || justInstalled;

  return (
    <div className="space-y-6">
      <div>
        <Eyebrow>Preferences</Eyebrow>
        <h1 className={cn(fontDisplay, "mt-1 text-3xl font-bold md:text-4xl")}>Settings</h1>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card className="p-5 md:p-6">
          <div className="flex items-center gap-3">
            <MonitorDown className="size-5 text-white/60" aria-hidden />
            <h2 className={cn(fontSans, "text-base font-semibold")}>Install the app</h2>
          </div>
          <p className={cn(fontSans, "mt-2 text-sm text-white/50")}>
            Add DSW Leads to your home screen or desktop. It opens straight into the dashboard in
            its own window.
          </p>

          <div className="mt-5">
            {installed ? (
              <p
                className={cn(fontMono, "inline-flex items-center gap-2 text-sm text-emerald-300")}
              >
                <CheckCircle2 className="size-4" aria-hidden /> Installed
              </p>
            ) : promptEvent ? (
              <Button variant="primary" onClick={() => void promptInstall()}>
                <Download className="size-4" aria-hidden /> Install DSW Leads
              </Button>
            ) : isIos ? (
              <ol className={cn(fontSans, "space-y-2 text-sm text-white/70")}>
                <li className="flex items-center gap-2">
                  <span className={cn(fontMono, "text-white/35")}>1.</span> Open this page in Safari
                </li>
                <li className="flex items-center gap-2">
                  <span className={cn(fontMono, "text-white/35")}>2.</span> Tap
                  <Share className="size-4" aria-label="Share" /> Share
                </li>
                <li className="flex items-center gap-2">
                  <span className={cn(fontMono, "text-white/35")}>3.</span> Choose
                  <SquarePlus className="size-4" aria-hidden /> Add to Home Screen
                </li>
              </ol>
            ) : (
              <p className={cn(fontSans, "text-sm text-white/45")}>
                Use your browser&apos;s menu and choose{" "}
                <span className="text-white">Install app</span> or{" "}
                <span className="text-white">Add to Home screen</span>. In Chrome or Edge, an
                install button also appears in the address bar.
              </p>
            )}
          </div>
        </Card>

        <Card className="p-5 md:p-6">
          <div className="flex items-center gap-3">
            <Download className="size-5 text-white/60" aria-hidden />
            <h2 className={cn(fontSans, "text-base font-semibold")}>Export</h2>
          </div>
          <p className={cn(fontSans, "mt-2 text-sm text-white/50")}>
            Download every lead, including status and notes, as a CSV file for Excel or Google
            Sheets.
          </p>
          <a
            href="/api/admin/leads/export"
            download
            className={cn(
              fontSans,
              "mt-5 inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold transition-colors hover:bg-white/[0.08]"
            )}
          >
            <Download className="size-4" aria-hidden /> Download all leads
          </a>
        </Card>

        <Card className="p-5 md:col-span-2 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className={cn(fontSans, "text-base font-semibold")}>Session</h2>
              <p className={cn(fontSans, "mt-1 text-sm text-white/50")}>
                You stay signed in on this device for 7 days.
              </p>
            </div>
            <Button
              variant="danger"
              loading={signingOut}
              onClick={() => {
                setSigningOut(true);
                void logout();
              }}
            >
              <LogOut className="size-4" aria-hidden /> Sign out
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
