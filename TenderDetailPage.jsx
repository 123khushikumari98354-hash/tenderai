import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Bookmark,
  Bot,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Sparkles,
  FileCheck2,
} from "lucide-react";
import Layout from "../components/Layout";
import Badge from "../components/Badge";
import LoadingSpinner from "../components/LoadingSpinner";
import api, { formatDateTime, formatINR, getErrorMessage } from "../services/api";

export default function TenderDetailPage() {
  const { id } = useParams();
  const [tender, setTender] = useState(null);
  const [eligibility, setEligibility] = useState(null);
  const [checkingElig, setCheckingElig] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get(`/tenders/${id}`);
        setTender(res.data.tender);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleToggleSave = async () => {
    try {
      const res = await api.post(`/tenders/${id}/save`);
      setTender((p) => ({ ...p, is_saved: res.data.is_saved }));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleCheckEligibility = async () => {
    setCheckingElig(true);
    try {
      const res = await api.get(`/tenders/${id}/eligibility`);
      setEligibility(res.data.eligibility);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCheckingElig(false);
    }
  };

  if (loading) {
    return (
      <Layout title="Tender Details">
        <LoadingSpinner label="Loading tender specifications..." />
      </Layout>
    );
  }

  if (error || !tender) {
    return (
      <Layout title="Tender Details">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {error || "Tender not found."}
        </div>
      </Layout>
    );
  }

  return (
    <Layout
      title={tender.reference_code}
      subtitle={tender.department}
      actions={
        <div className="flex items-center gap-2">
          <button
            onClick={handleToggleSave}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              tender.is_saved
                ? "border-blue-600 bg-blue-50 text-blue-700"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${tender.is_saved ? "fill-current" : ""}`} />
            {tender.is_saved ? "Saved" : "Save Tender"}
          </button>
          <Link
            to={`/assistant?tenderId=${tender.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Bot className="h-3.5 w-3.5" />
            Ask AI Assistant
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        <Link
          to="/tenders"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-navy-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Tender Discovery
        </Link>

        {/* Hero Summary Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="navy">{tender.category}</Badge>
            <Badge variant={tender.status === "Closing Soon" ? "amber" : "green"}>
              {tender.status}
            </Badge>
            <Badge variant="cyan">{tender.match_score}% Profile Match</Badge>
            {tender.is_demo && <Badge variant="slate">DEMO DATA</Badge>}
          </div>

          <h2 className="mt-3 text-xl font-extrabold text-slate-900 sm:text-2xl">
            {tender.title}
          </h2>
          <p className="mt-2 text-sm text-slate-600">{tender.description}</p>

          <div className="mt-6 grid gap-4 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="text-xs text-slate-500">Estimated Project Value</div>
              <div className="mt-1 text-lg font-extrabold text-slate-900 tabular-nums">
                {formatINR(tender.estimated_value)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">EMD / Tender Fee</div>
              <div className="mt-1 text-base font-bold text-slate-800 tabular-nums">
                {formatINR(tender.emd_amount)} / {formatINR(tender.tender_fee)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Location</div>
              <div className="mt-1 text-base font-bold text-slate-800">
                {tender.city ? `${tender.city}, ` : ""}
                {tender.state}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Submission Deadline</div>
              <div className="mt-1 text-sm font-bold text-rose-700">
                {formatDateTime(tender.submission_deadline)}
              </div>
            </div>
          </div>

          {/* Why it matches */}
          <div className="mt-5 rounded-xl border border-cyan-100 bg-cyan-50/50 p-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-navy-900">
              <Sparkles className="h-4 w-4 text-cyan-600" />
              Why this tender matches your business ({tender.match_score}/100)
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-700">
              {(tender.match_reasons || []).map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* AI Eligibility Checker */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">AI Eligibility Checker</h3>
              <p className="text-xs text-slate-500">
                Compare your Business Profile and Document Vault against this tender’s requirements.
              </p>
            </div>
            <button
              onClick={handleCheckEligibility}
              disabled={checkingElig}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
            >
              <FileCheck2 className="h-4 w-4" />
              {checkingElig ? "Evaluating..." : "Run Eligibility Check"}
            </button>
          </div>

          {eligibility && (
            <div className="mt-5 space-y-4 border-t border-slate-100 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-navy-900 p-4 text-white">
                <div>
                  <div className="text-xs text-slate-300">Preliminary Assessment</div>
                  <div className="mt-0.5 text-xl font-extrabold text-cyan-300">
                    {eligibility.potential_status}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-300">Qualification Score</div>
                  <div className="text-2xl font-extrabold tabular-nums">
                    {eligibility.match_percentage}%
                  </div>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                  <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
                    <CheckCircle2 className="h-4 w-4" />
                    Requirements Met
                  </h4>
                  <ul className="mt-2.5 space-y-1.5 text-xs text-slate-700">
                    {eligibility.requirements_met.length === 0 ? (
                      <li>None met yet.</li>
                    ) : (
                      eligibility.requirements_met.map((m, i) => <li key={i}>• {m}</li>)
                    )}
                  </ul>
                </div>

                <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4">
                  <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-800">
                    <XCircle className="h-4 w-4" />
                    Requirements Not Met
                  </h4>
                  <ul className="mt-2.5 space-y-1.5 text-xs text-slate-700">
                    {eligibility.requirements_not_met.length === 0 ? (
                      <li>No major eligibility shortfalls detected.</li>
                    ) : (
                      eligibility.requirements_not_met.map((m, i) => <li key={i}>• {m}</li>)
                    )}
                  </ul>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800">
                    Missing Vault Documents ({eligibility.missing_documents.length})
                  </h4>
                  <ul className="mt-2 space-y-1 text-xs text-slate-700">
                    {eligibility.missing_documents.length === 0 ? (
                      <li>All required documents appear covered in your Document Vault!</li>
                    ) : (
                      eligibility.missing_documents.map((d, i) => <li key={i}>• {d}</li>)
                    )}
                  </ul>
                </div>

                <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-blue-800">
                    AI Suggestions
                  </h4>
                  <ul className="mt-2 space-y-1 text-xs text-slate-700">
                    {eligibility.suggestions.map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>{eligibility.disclaimer}</span>
              </div>
            </div>
          )}
        </div>

        {/* Technical, Eligibility & Document Details */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900">Eligibility Thresholds</h3>
            <dl className="mt-3 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-500">Min Experience</dt>
                <dd className="font-semibold text-slate-900">{tender.min_experience_years} Years</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Min Annual Turnover</dt>
                <dd className="font-semibold text-slate-900">₹{tender.min_turnover_lakhs} Lakhs</dd>
              </div>
              <div>
                <dt className="text-slate-500">Required Certifications</dt>
                <dd className="mt-1.5 flex flex-wrap gap-1.5">
                  {(tender.required_certifications || []).map((c) => (
                    <Badge key={c} variant="blue">
                      {c}
                    </Badge>
                  ))}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900">Technical Requirements</h3>
            <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs text-slate-700">
              {(tender.technical_requirements || []).map((req, idx) => (
                <li key={idx}>{req}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900">Required Documents & Terms</h3>
            <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-slate-700">
              {(tender.required_documents || []).map((doc, idx) => (
                <li key={idx}>{doc}</li>
              ))}
            </ul>
            {tender.important_terms && (
              <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                <strong>Important Terms:</strong> {tender.important_terms}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
