import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Clock, List, Bookmark, ChevronLeft, ChevronRight } from "lucide-react";
import Layout from "../components/Layout";
import Badge from "../components/Badge";
import LoadingSpinner from "../components/LoadingSpinner";
import DemoBanner from "../components/DemoBanner";
import api, { formatDateTime, formatINR, getErrorMessage } from "../services/api";

export default function DeadlinesPage() {
  const [items, setItems] = useState([]);
  const [savedOnly, setSavedOnly] = useState(false);
  const [viewMode, setViewMode] = useState("list");
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.get("/tenders/deadlines", {
          params: { saved_only: savedOnly ? "true" : undefined },
        });
        setItems(res.data.items || []);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [savedOnly]);

  const calendarDays = useMemo(() => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let day = 1; day <= totalDays; day++) {
      const dayTenders = items.filter((t) => {
        const d = new Date(t.submission_deadline);
        return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day;
      });
      cells.push({ day, tenders: dayTenders });
    }
    return cells;
  }, [items, monthCursor]);

  return (
    <Layout
      title="Deadline Tracker"
      subtitle="Monitor upcoming submission cutoffs, countdown timers, and saved tender dates"
      actions={
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSavedOnly((p) => !p)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
              savedOnly
                ? "border-blue-600 bg-blue-50 text-blue-700"
                : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            {savedOnly ? "Saved Only" : "All Tenders"}
          </button>
          <div className="flex rounded-xl border border-slate-200 bg-white p-0.5">
            <button
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                viewMode === "list" ? "bg-navy-900 text-white" : "text-slate-600"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Countdown
            </button>
            <button
              onClick={() => setViewMode("calendar")}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                viewMode === "calendar" ? "bg-navy-900 text-white" : "text-slate-600"
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              Calendar
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        <DemoBanner message="Countdown timers and calendar events reflect fictional DEMO tender submission dates." />

        {error && (
          <div className="rounded-xl bg-rose-50 p-4 text-xs text-rose-700">{error}</div>
        )}

        {loading ? (
          <LoadingSpinner label="Loading deadline tracker..." />
        ) : viewMode === "list" ? (
          <div className="space-y-3">
            {items.map((t) => {
              const urgency = t.is_expired
                ? "red"
                : t.days_left <= 5
                ? "amber"
                : t.days_left <= 14
                ? "blue"
                : "green";
              return (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-cyan-300"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="navy">{t.reference_code}</Badge>
                      <Badge variant="slate">{t.category}</Badge>
                      {t.is_saved && <Badge variant="blue">Saved</Badge>}
                    </div>
                    <Link
                      to={`/tenders/${t.id}`}
                      className="mt-1.5 block text-sm font-bold text-slate-900 hover:text-blue-700"
                    >
                      {t.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {t.department} • Est. {formatINR(t.estimated_value)} • Due{" "}
                      {formatDateTime(t.submission_deadline)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <Badge variant={urgency}>
                        <Clock className="h-3 w-3" />
                        {t.is_expired
                          ? "Closed"
                          : `${t.days_left}d ${t.hours_left}h remaining`}
                      </Badge>
                    </div>
                    <Link
                      to={`/tenders/${t.id}`}
                      className="rounded-xl bg-navy-900 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      Open
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {monthCursor.toLocaleString("en-IN", { month: "long", year: "numeric" })}
              </h3>
              <div className="flex gap-2">
                <button
                  onClick={() =>
                    setMonthCursor(
                      (d) => new Date(d.getFullYear(), d.getMonth() - 1, 1)
                    )
                  }
                  className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() =>
                    setMonthCursor(
                      (d) => new Date(d.getFullYear(), d.getMonth() + 1, 1)
                    )
                  }
                  className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-slate-500">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-2">
              {calendarDays.map((cell, idx) =>
                cell === null ? (
                  <div key={`empty-${idx}`} className="min-h-[84px] rounded-xl bg-slate-50/50" />
                ) : (
                  <div
                    key={cell.day}
                    className="min-h-[84px] rounded-xl border border-slate-100 bg-slate-50/70 p-2 text-left"
                  >
                    <div className="text-xs font-bold text-slate-700">{cell.day}</div>
                    <div className="mt-1 space-y-1">
                      {cell.tenders.map((t) => (
                        <Link
                          key={t.id}
                          to={`/tenders/${t.id}`}
                          className="block truncate rounded bg-navy-900 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-300 hover:bg-blue-700"
                          title={t.title}
                        >
                          {t.reference_code}
                        </Link>
                      ))}
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
