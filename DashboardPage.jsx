import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FileText,
  Sparkles,
  Bookmark,
  CalendarClock,
  ArrowRight,
  Clock,
  Activity,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from "recharts";
import Layout from "../components/Layout";
import DemoBanner from "../components/DemoBanner";
import LoadingSpinner from "../components/LoadingSpinner";
import Badge from "../components/Badge";
import api, { formatDate, formatINR, getErrorMessage } from "../services/api";

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get("/dashboard/summary");
        setData(res.data);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <Layout title="Executive Dashboard" subtitle="Your AI-powered tender intelligence overview">
        <LoadingSpinner label="Loading dashboard analytics..." />
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout title="Executive Dashboard">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {error}
        </div>
      </Layout>
    );
  }

  const stats = data?.stats || {};
  const kpis = [
    {
      label: "Total Available Tenders",
      value: stats.total_tenders ?? 0,
      icon: FileText,
      color: "bg-navy-900 text-cyan-400",
      sub: "Across 6 procurement sectors",
    },
    {
      label: "Matching Tenders (≥60%)",
      value: stats.matching_tenders ?? 0,
      icon: Sparkles,
      color: "bg-cyan-500/15 text-cyan-700",
      sub: "Aligned with your business profile",
    },
    {
      label: "Saved Tenders",
      value: stats.saved_tenders ?? 0,
      icon: Bookmark,
      color: "bg-blue-500/15 text-blue-700",
      sub: "Bookmarked for bidding",
    },
    {
      label: "Upcoming Deadlines (14d)",
      value: stats.upcoming_deadlines ?? 0,
      icon: CalendarClock,
      color: "bg-amber-500/15 text-amber-700",
      sub: "Requires timely preparation",
    },
  ];

  return (
    <Layout
      title="Executive Dashboard"
      subtitle="Discover, analyse, qualify, and track government tender opportunities"
      actions={
        <Link
          to="/analysis"
          className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
        >
          Analyze PDF
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      }
    >
      <div className="space-y-6">
        <DemoBanner />

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map(({ label, value, icon: Icon, color, sub }) => (
            <div
              key={label}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{label}</span>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 text-3xl font-extrabold text-slate-900 tabular-nums">
                {value}
              </div>
              <div className="mt-1 text-xs text-slate-400">{sub}</div>
            </div>
          ))}
        </div>

        {/* Charts */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Tender Category Distribution
                </h2>
                <p className="text-xs text-slate-500">Demo tenders grouped by sector</p>
              </div>
              <Badge variant="slate">DEMO DATA</Badge>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.category_distribution || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="category" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" height={50} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0F213E" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Monthly Tender Trend</h2>
                <p className="text-xs text-slate-500">
                  Total tenders vs profile-matched opportunities
                </p>
              </div>
              <Badge variant="cyan">6-Month View</Badge>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.monthly_trend || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="tenders"
                    name="Total Tenders"
                    stroke="#2563EB"
                    fill="#DBEAFE"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="matching"
                    name="Matching Tenders"
                    stroke="#06B6D4"
                    fill="#CFFAFE"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Bottom Lists */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Upcoming Deadlines Reminder */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Deadline Reminders</h2>
              <Link to="/deadlines" className="text-xs font-semibold text-blue-600 hover:underline">
                View Calendar
              </Link>
            </div>
            <div className="space-y-3">
              {(data?.upcoming_deadlines || []).length === 0 ? (
                <p className="text-xs text-slate-500">No urgent deadlines in the next 14 days.</p>
              ) : (
                data.upcoming_deadlines.map((t) => (
                  <Link
                    key={t.id}
                    to={`/tenders/${t.id}`}
                    className="block rounded-xl border border-slate-100 bg-slate-50 p-3 transition hover:border-cyan-300 hover:bg-cyan-50/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-navy-900">{t.reference_code}</span>
                      <Badge variant={t.days_left <= 5 ? "amber" : "blue"}>
                        <Clock className="h-3 w-3" />
                        {t.days_left}d left
                      </Badge>
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs font-semibold text-slate-800">
                      {t.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Due {formatDate(t.submission_deadline)}
                    </p>
                  </Link>
                ))
              )}
            </div>
          </div>

          {/* Recently Added Opportunities */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Recently Added Tenders</h2>
              <Link to="/tenders" className="text-xs font-semibold text-blue-600 hover:underline">
                Browse All
              </Link>
            </div>
            <div className="space-y-3">
              {(data?.recent_tenders || []).map((t) => (
                <Link
                  key={t.id}
                  to={`/tenders/${t.id}`}
                  className="block rounded-xl border border-slate-100 p-3 transition hover:border-blue-200 hover:bg-slate-50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-500">{t.category}</span>
                    <Badge variant="cyan">{t.match_score}% Match</Badge>
                  </div>
                  <p className="mt-1 line-clamp-1 text-xs font-bold text-slate-900">{t.title}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {t.state} • {formatINR(t.estimated_value)}
                  </p>
                </Link>
              ))}
            </div>
          </div>

          {/* Recent User Activity */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Activity className="h-4 w-4 text-cyan-600" />
              <h2 className="text-sm font-bold text-slate-900">Recent Activity</h2>
            </div>
            <div className="space-y-3">
              {(data?.recent_activity || []).length === 0 ? (
                <p className="text-xs text-slate-500">No recent activity logged yet.</p>
              ) : (
                data.recent_activity.map((act) => (
                  <div key={act.id} className="border-l-2 border-cyan-500 pl-3">
                    <p className="text-xs font-semibold text-slate-900">{act.action}</p>
                    <p className="text-[11px] text-slate-500">{act.detail}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
