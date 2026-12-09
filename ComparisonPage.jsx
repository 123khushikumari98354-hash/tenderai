import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { GitCompare } from "lucide-react";
import Layout from "../components/Layout";
import Badge from "../components/Badge";
import LoadingSpinner from "../components/LoadingSpinner";
import EmptyState from "../components/EmptyState";
import api, { formatDate, formatINR, getErrorMessage } from "../services/api";

export default function ComparisonPage() {
  const [searchParams] = useSearchParams();
  const [allTenders, setAllTenders] = useState([]);
  const [selectedIds, setSelectedIds] = useState(() => {
    const raw = searchParams.get("ids");
    if (raw) {
      return raw
        .split(",")
        .map((n) => Number(n))
        .filter(Boolean)
        .slice(0, 3);
    }
    return [];
  });
  const [compared, setCompared] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const init = async () => {
      try {
        const res = await api.get("/tenders", { params: { per_page: 50 } });
        const list = res.data.items || [];
        setAllTenders(list);
        if (selectedIds.length < 2 && list.length >= 2) {
          setSelectedIds([list[0].id, list[1].id]);
        }
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  useEffect(() => {
    if (selectedIds.length >= 2 && selectedIds.length <= 3) {
      api
        .post("/tenders/compare", { tender_ids: selectedIds })
        .then((res) => {
          setCompared(res.data.tenders || []);
          setError("");
        })
        .catch((err) => setError(getErrorMessage(err)));
    } else {
      setCompared([]);
    }
  }, [selectedIds]);

  const updateSlot = (slotIdx, newId) => {
    const val = Number(newId);
    setSelectedIds((prev) => {
      const next = [...prev];
      if (!val) {
        next.splice(slotIdx, 1);
      } else {
        next[slotIdx] = val;
      }
      return Array.from(new Set(next.filter(Boolean)));
    });
  };

  return (
    <Layout
      title="Tender Comparison"
      subtitle="Compare 2 or 3 tenders side-by-side across value, EMD, eligibility, and deadlines"
    >
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="grid gap-3 md:grid-cols-3">
            {[0, 1, 2].map((slot) => (
              <div key={slot}>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Tender #{slot + 1} {slot === 2 && "(Optional)"}
                </label>
                <select
                  value={selectedIds[slot] || ""}
                  onChange={(e) => updateSlot(slot, e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium outline-none focus:border-cyan-500"
                >
                  <option value="">-- Select Tender --</option>
                  {allTenders.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.reference_code} — {t.title.slice(0, 42)}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          {error && <p className="mt-3 text-xs font-medium text-rose-600">{error}</p>}
        </div>

        {loading ? (
          <LoadingSpinner label="Preparing comparison matrix..." />
        ) : compared.length < 2 ? (
          <EmptyState
            icon={GitCompare}
            title="Select at least 2 tenders"
            description="Choose 2 or 3 tenders from the dropdowns above to view a side-by-side comparison table."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-navy-900 text-white">
                  <th className="w-48 px-4 py-3.5 font-semibold text-cyan-300">Parameter</th>
                  {compared.map((t) => (
                    <th key={t.id} className="px-4 py-3.5 font-bold">
                      <div className="text-[11px] text-cyan-300">{t.reference_code}</div>
                      <div className="mt-0.5 line-clamp-2 text-xs">{t.title}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-600">Department</td>
                  {compared.map((t) => (
                    <td key={t.id} className="px-4 py-3 text-slate-800">
                      {t.department}
                    </td>
                  ))}
                </tr>
                <tr className="bg-slate-50/60">
                  <td className="px-4 py-3 font-semibold text-slate-600">Project Value</td>
                  {compared.map((t) => (
                    <td key={t.id} className="px-4 py-3 font-bold text-slate-900 tabular-nums">
                      {formatINR(t.estimated_value)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-600">EMD Amount</td>
                  {compared.map((t) => (
                    <td key={t.id} className="px-4 py-3 font-semibold text-slate-800 tabular-nums">
                      {formatINR(t.emd_amount)}
                    </td>
                  ))}
                </tr>
                <tr className="bg-slate-50/60">
                  <td className="px-4 py-3 font-semibold text-slate-600">Match Score & Eligibility</td>
                  {compared.map((t) => (
                    <td key={t.id} className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="cyan">{t.match_score}% Match</Badge>
                        <Badge
                          variant={
                            t.eligibility_status === "Likely Eligible"
                              ? "green"
                              : t.eligibility_status === "Partially Eligible"
                              ? "amber"
                              : "red"
                          }
                        >
                          {t.eligibility_status}
                        </Badge>
                      </div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-600">Location</td>
                  {compared.map((t) => (
                    <td key={t.id} className="px-4 py-3">
                      {t.city ? `${t.city}, ` : ""}
                      {t.state}
                    </td>
                  ))}
                </tr>
                <tr className="bg-slate-50/60">
                  <td className="px-4 py-3 font-semibold text-slate-600">Experience Required</td>
                  {compared.map((t) => (
                    <td key={t.id} className="px-4 py-3 font-semibold">
                      {t.min_experience_years} Years
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-600">Min Turnover</td>
                  {compared.map((t) => (
                    <td key={t.id} className="px-4 py-3 font-semibold">
                      ₹{t.min_turnover_lakhs} Lakhs
                    </td>
                  ))}
                </tr>
                <tr className="bg-slate-50/60">
                  <td className="px-4 py-3 font-semibold text-slate-600">Submission Deadline</td>
                  {compared.map((t) => (
                    <td key={t.id} className="px-4 py-3 font-bold text-rose-700">
                      {formatDate(t.submission_deadline)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
