import React from "react";

const VARIANT_CLASSES = {
  navy: "bg-navy-900 text-white border-navy-800",
  blue: "bg-blue-50 text-blue-700 border-blue-200",
  cyan: "bg-cyan-50 text-cyan-700 border-cyan-200",
  green: "bg-emerald-50 text-emerald-700 border-emerald-200",
  amber: "bg-amber-50 text-amber-700 border-amber-200",
  red: "bg-rose-50 text-rose-700 border-rose-200",
  slate: "bg-slate-100 text-slate-700 border-slate-200",
};

export default function Badge({ children, variant = "slate", className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.slate
      } ${className}`}
    >
      {children}
    </span>
  );
}
