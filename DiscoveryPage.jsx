import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, SlidersHorizontal, GitCompare, Bookmark, RotateCcw } from "lucide-react";
import Layout from "../components/Layout";
import DemoBanner from "../components/DemoBanner";
import TenderCard from "../components/TenderCard";
import LoadingSpinner from "../components/LoadingSpinner";
import EmptyState from "../components/EmptyState";
import api, { getErrorMessage } from "../services/api";

export default function DiscoveryPage() {
  const [items, setItems] = useState([]);
  const [filtersMeta, setFiltersMeta] = useState({
    states: [],
    departments: [],
    industries: [],
    categories: [],
  });
  const [pagination, setPagination] = useState({ page: 1, total_pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [compareIds, setCompareIds] = useState([]);

  const [query, setQuery] = useState({
    q: "",
    state: "",
    department: "",
    industry: "",
    category: "",
    valueRange: "",
    deadline_days: "",
    sort: "match_desc",
    saved_only: false,
    page: 1,
  });

  const navigate = useNavigate();

  const fetchTenders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {
        q: query.q || undefined,
        state: query.state || undefined,
        department: query.department || undefined,
        industry: query.industry || undefined,
        category: query.category || undefined,
        deadline_days: query.deadline_days || undefined,
        sort: query.sort,
        saved_only: query.saved_only ? "true" : undefined,
        page: query.page,
        per_page: 9,
      };
      if (query.valueRange === "under1cr") {
        params.max_value = 10000000;
      } else if (query.valueRange === "1to3cr") {
        params.min_value = 10000000;
        params.max_value = 30000000;
      } else if (query.valueRange === "above3cr") {
        params.min_value = 30000000;
      }

      const res = await api.get("/tenders", { params });
      setItems(res.data.items);
      setPagination(res.data.pagination);
      setFiltersMeta(res.data.filters);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    fetchTenders();
  }, [fetchTenders]);

  const handleToggleSave = async (tenderId) => {
    try {
      const res = await api.post(`/tenders/${tenderId}/save`);
      setItems((prev) =>
        prev.map((t) => (t.id === tenderId ? { ...t, is_saved: res.data.is_saved } : t))
      );
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleToggleCompare = (tenderId) => {
    setCompareIds((prev) => {
      if (prev.includes(tenderId)) return prev.filter((id) => id !== tenderId);
      if (prev.length >= 3) return [...prev.slice(1), tenderId];
      return [...prev, tenderId];
    });
  };

  const resetFilters = () => {
    setQuery({
      q: "",
      state: "",
      department: "",
      industry: "",
      category: "",
      valueRange: "",
      deadline_days: "",
      sort: "match_desc",
      saved_only: false,
      page: 1,
    });
  };

  return (
    <Layout
      title="Tender Discovery"
      subtitle="Search, filter, and match government procurement opportunities"
      actions={
        compareIds.length >= 2 && (
          <button
            onClick={() => navigate(`/compare?ids=${compareIds.join(",")}`)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-cyan-700"
          >
            <GitCompare className="h-4 w-4" />
            Compare ({compareIds.length})
          </button>
        )
      }
    >
      <div className="space-y-5">
        <DemoBanner message="Showing fictional DEMO tenders with live AI match scores calculated from your Business Profile." />

        {/* Search & Filters Card */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[240px] flex-1">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query.q}
                onChange={(e) => setQuery((p) => ({ ...p, q: e.target.value, page: 1 }))}
                placeholder="Search by keyword, tender title, ID, city, department..."
                className="w-full rounded-xl border border-slate-200 py-2 pl-10 pr-4 text-sm outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20"
              />
            </div>

            <button
              onClick={() =>
                setQuery((p) => ({ ...p, saved_only: !p.saved_only, page: 1 }))
              }
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                query.saved_only
                  ? "border-blue-600 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              Saved Only
            </button>

            <button
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>

          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
            <select
              value={query.category}
              onChange={(e) => setQuery((p) => ({ ...p, category: e.target.value, page: 1 }))}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-cyan-500"
            >
              <option value="">All Categories</option>
              {filtersMeta.categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={query.state}
              onChange={(e) => setQuery((p) => ({ ...p, state: e.target.value, page: 1 }))}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-cyan-500"
            >
              <option value="">All States</option>
              {filtersMeta.states.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={query.industry}
              onChange={(e) => setQuery((p) => ({ ...p, industry: e.target.value, page: 1 }))}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-cyan-500"
            >
              <option value="">All Industries</option>
              {filtersMeta.industries.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>

            <select
              value={query.department}
              onChange={(e) => setQuery((p) => ({ ...p, department: e.target.value, page: 1 }))}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-cyan-500"
            >
              <option value="">All Departments</option>
              {filtersMeta.departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              value={query.valueRange}
              onChange={(e) => setQuery((p) => ({ ...p, valueRange: e.target.value, page: 1 }))}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-cyan-500"
            >
              <option value="">Any Est. Value</option>
              <option value="under1cr">Under ₹1 Crore</option>
              <option value="1to3cr">₹1 Cr – ₹3 Crore</option>
              <option value="above3cr">Above ₹3 Crore</option>
            </select>

            <select
              value={query.deadline_days}
              onChange={(e) =>
                setQuery((p) => ({ ...p, deadline_days: e.target.value, page: 1 }))
              }
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-cyan-500"
            >
              <option value="">Any Deadline</option>
              <option value="7">Closing within 7 days</option>
              <option value="15">Closing within 15 days</option>
              <option value="30">Closing within 30 days</option>
            </select>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
            <div className="flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>
                Showing <strong>{items.length}</strong> of{" "}
                <strong>{pagination.total}</strong> tenders
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span>Sort by:</span>
              <select
                value={query.sort}
                onChange={(e) => setQuery((p) => ({ ...p, sort: e.target.value, page: 1 }))}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 outline-none"
              >
                <option value="match_desc">Highest Match Score</option>
                <option value="deadline_asc">Earliest Deadline</option>
                <option value="value_desc">Highest Project Value</option>
                <option value="newest">Recently Published</option>
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <LoadingSpinner label="Searching and matching tenders..." />
        ) : items.length === 0 ? (
          <EmptyState
            title="No matching tenders found"
            description="Try clearing a filter or broadening your search keyword."
            action={
              <button
                onClick={resetFilters}
                className="rounded-xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white"
              >
                Clear All Filters
              </button>
            }
          />
        ) : (
          <>
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {items.map((tender) => (
                <TenderCard
                  key={tender.id}
                  tender={tender}
                  onToggleSave={handleToggleSave}
                  selectedForCompare={compareIds.includes(tender.id)}
                  onToggleCompare={handleToggleCompare}
                />
              ))}
            </div>

            {/* Pagination */}
            {pagination.total_pages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => setQuery((p) => ({ ...p, page: p.page - 1 }))}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="text-xs font-medium text-slate-600">
                  Page {pagination.page} of {pagination.total_pages}
                </span>
                <button
                  disabled={pagination.page >= pagination.total_pages}
                  onClick={() => setQuery((p) => ({ ...p, page: p.page + 1 }))}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
