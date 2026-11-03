"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { Eyebrow, fontDisplay, fontMono } from "../../../../_components/ui";
import JobForm from "../../_components/JobForm";

export default function NewJobPage() {
  const router = useRouter();
  return (
    <div className="space-y-5">
      <Link
        href="/admin/hiring"
        className={cn(
          fontMono,
          "inline-flex items-center gap-1.5 text-[11px] tracking-widest text-white/40 uppercase transition-colors hover:text-white"
        )}
      >
        <ArrowLeft className="size-3.5" aria-hidden /> All jobs
      </Link>
      <div>
        <Eyebrow>Hiring</Eyebrow>
        <h1 className={cn(fontDisplay, "mt-1 text-3xl font-bold md:text-4xl")}>New job</h1>
      </div>
      <JobForm onSaved={(job) => router.replace(`/admin/hiring/jobs/${job.id}`)} />
    </div>
  );
}
