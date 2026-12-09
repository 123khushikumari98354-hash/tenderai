import React from "react";
import { Info } from "lucide-react";

export default function DemoBanner({ message }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-cyan-200 bg-cyan-50/70 px-4 py-2.5 text-xs text-slate-700">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-700" />
      <div>
        <span className="mr-1.5 inline-block rounded bg-navy-900 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-cyan-300">
          DEMO DATA
        </span>
        {message ||
          "All preloaded tender listings, analytics, and payments in this workspace are fictional prototype records for demonstration."}
      </div>
    </div>
  );
}
