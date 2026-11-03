import { Briefcase, Clock, Wallet, MapPin } from "lucide-react";
import { EMPLOYMENT_TYPE_LABELS, WORK_MODE_LABELS, type PublicJob } from "@/lib/hiring/types";

/** Location / mode / type / experience / salary chips for a job. */
export default function JobMeta({ job, className }: { job: PublicJob; className?: string }) {
  const items = [
    { icon: MapPin, label: `${job.location} · ${WORK_MODE_LABELS[job.workMode]}` },
    { icon: Briefcase, label: EMPLOYMENT_TYPE_LABELS[job.employmentType] },
    ...(job.experience ? [{ icon: Clock, label: job.experience }] : []),
    ...(job.salary ? [{ icon: Wallet, label: job.salary }] : []),
  ];
  return (
    <ul className={`flex flex-wrap gap-2 ${className ?? ""}`}>
      {items.map(({ icon: Icon, label }) => (
        <li
          key={label}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] tracking-wide text-white/60"
          style={{ fontFamily: "var(--font-geist-mono)" }}
        >
          <Icon className="size-3.5 text-white/40" aria-hidden />
          {label}
        </li>
      ))}
    </ul>
  );
}
