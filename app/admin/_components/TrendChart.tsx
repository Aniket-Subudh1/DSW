"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { formatShortDate } from "../_lib/format";
import { fontMono } from "./ui";

/**
 * Single-series daily bar chart. No legend (the card title names the series);
 * hover/focus/tap reveals the exact value. A screen-reader table mirrors the data.
 */
export default function TrendChart({
  data,
  unit = "lead",
}: {
  data: { date: string; count: number }[];
  /** Singular noun for the tooltip, e.g. "lead" or "visitor". */
  unit?: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.count));
  const activePoint = active !== null ? data[active] : null;

  return (
    <div className="flex h-full flex-col">
      <div className="relative flex flex-1 flex-col">
        {/* Tooltip */}
        <div
          className={cn(
            fontMono,
            "pointer-events-none absolute -top-1 right-0 rounded-lg border border-white/10 bg-[#0d0d0d] px-2.5 py-1 text-[11px] text-white/80 transition-opacity",
            activePoint ? "opacity-100" : "opacity-0"
          )}
          aria-hidden
        >
          {activePoint
            ? `${formatShortDate(activePoint.date)} · ${activePoint.count} ${unit}${activePoint.count === 1 ? "" : "s"}`
            : " "}
        </div>

        <div
          className="flex min-h-36 flex-1 items-end gap-[2px] border-b border-white/[0.08] pt-8"
          aria-hidden
        >
          {data.map((point, i) => {
            const height = point.count === 0 ? 0 : Math.max(4, (point.count / max) * 100);
            return (
              <button
                key={point.date}
                type="button"
                tabIndex={-1}
                className="group flex h-full flex-1 items-end outline-none"
                onPointerEnter={() => setActive(i)}
                onPointerLeave={() => setActive(null)}
                onClick={() => setActive(i)}
              >
                <span
                  className={cn(
                    "block w-full rounded-t-[4px] transition-colors",
                    active === i ? "bg-white" : "bg-white/40 group-hover:bg-white/70",
                    point.count === 0 && "h-px rounded-none bg-white/[0.08]"
                  )}
                  style={point.count === 0 ? undefined : { height: `${height}%` }}
                />
              </button>
            );
          })}
        </div>
      </div>

      <div className={cn(fontMono, "mt-2 flex justify-between text-[10px] text-white/35")}>
        <span>{data[0] ? formatShortDate(data[0].date) : ""}</span>
        <span>Today</span>
      </div>

      <table className="sr-only">
        <caption>{`${unit[0].toUpperCase()}${unit.slice(1)}s per day`}</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">{`${unit[0].toUpperCase()}${unit.slice(1)}s`}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((p) => (
            <tr key={p.date}>
              <td>{p.date}</td>
              <td>{p.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
