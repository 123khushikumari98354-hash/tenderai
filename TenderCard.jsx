import React from "react";
import { Link } from "react-router-dom";
import { Bookmark, Building, Calendar, MapPin, ArrowUpRight, CheckSquare, Square } from "lucide-react";
import Badge from "./Badge";
import { formatDate, formatINR } from "../services/api";

export default function TenderCard({
  tender,
  onToggleSave,
  selectedForCompare = false,
  onToggleCompare,
}) {
  const statusVariant =
    tender.status === "Closed"
      ? "red"
      : tender.status === "Closing Soon"
      ? "amber"
      : "green";

  const matchVariant =
    tender.match_score >= 75 ? "cyan" : tender.match_score >= 50 ? "blue" : "slate";

  return (
    <div className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="navy">{tender.reference_code}</Badge>
            <Badge variant={statusVariant}>{tender.status}</Badge>
            {tender.is_demo && <Badge variant="slate">DEMO DATA</Badge>}
          </div>
          <button
            onClick={() => onToggleSave?.(tender.id)}
            title={tender.is_saved ? "Remove from saved" : "Save tender"}
            className={`rounded-lg p-1.5 transition ${
              tender.is_saved
                ? "bg-blue-50 text-blue-600"
                : "text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            }`}
          >
            <Bookmark className={`h-4 w-4 ${tender.is_saved ? "fill-current" : ""}`} />
          </button>
        </div>

        <Link
          to={`/tenders/${tender.id}`}
          className="mt-3 block text-base font-bold leading-snug text-slate-900 transition group-hover:text-blue-700"
        >
          {tender.title}
        </Link>

        <div className="mt-2.5 space-y-1.5 text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            <Building className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{tender.department}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>
              {tender.city ? `${tender.city}, ` : ""}
              {tender.state} • {tender.category}
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
          <div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Est. Value
            </div>
            <div className="mt-0.5 font-bold text-slate-900 tabular-nums">
              {formatINR(tender.estimated_value)}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
              EMD
            </div>
            <div className="mt-0.5 font-semibold text-slate-700 tabular-nums">
              {formatINR(tender.emd_amount)}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Match Score
            </div>
            <div className="mt-0.5">
              <Badge variant={matchVariant}>{tender.match_score ?? 0}%</Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Calendar className="h-3.5 w-3.5 text-slate-400" />
          <span>Due {formatDate(tender.submission_deadline)}</span>
        </div>

        <div className="flex items-center gap-2">
          {onToggleCompare && (
            <button
              onClick={() => onToggleCompare(tender.id)}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition ${
                selectedForCompare
                  ? "bg-cyan-50 text-cyan-700 ring-1 ring-cyan-300"
                  : "text-slate-500 hover:bg-slate-100"
              }`}
            >
              {selectedForCompare ? (
                <CheckSquare className="h-3.5 w-3.5" />
              ) : (
                <Square className="h-3.5 w-3.5" />
              )}
              Compare
            </button>
          )}
          <Link
            to={`/tenders/${tender.id}`}
            className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
          >
            Details
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
