import React, { useEffect, useState } from "react";
import { Upload, Sparkles, FileText, Download, Trash2, AlertCircle } from "lucide-react";
import Layout from "../components/Layout";
import Badge from "../components/Badge";
import LoadingSpinner from "../components/LoadingSpinner";
import EmptyState from "../components/EmptyState";
import { useAuth } from "../context/AuthContext";
import api, { formatDateTime, getErrorMessage } from "../services/api";

const FIELD_LABELS = [
  { key: "project_title", label: "Project Title" },
  { key: "department", label: "Department" },
  { key: "estimated_value", label: "Estimated Value" },
  { key: "emd", label: "EMD (Earnest Money Deposit)" },
  { key: "tender_fee", label: "Tender Fee" },
  { key: "submission_deadline", label: "Submission Deadline" },
  { key: "experience_requirements", label: "Experience Requirements" },
  { key: "turnover_requirements", label: "Turnover Requirements" },
];

export default function AnalysisPage() {
  const [analyses, setAnalyses] = useState([]);
  const [activeReport, setActiveReport] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [showRawText, setShowRawText] = useState(false);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const { setSubscription, subscription } = useAuth();

  const loadHistory = async () => {
    try {
      const res = await api.get("/analysis");
      setAnalyses(res.data.items);
      if (res.data.subscription) setSubscription(res.data.subscription);
      if (res.data.items.length > 0 && !activeReport) {
        const detail = await api.get(`/analysis/${res.data.items[0].id}`);
        setActiveReport(detail.data.analysis);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError("Please choose a PDF tender document first.");
      return;
    }
    setError("");
    setAnalyzing(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      const res = await api.post("/analysis/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setActiveReport(res.data.analysis);
      setAnalyses((p) => [res.data.analysis, ...p]);
      if (res.data.subscription) setSubscription(res.data.subscription);
      setSelectedFile(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAnalyzeDemoSample = async () => {
    setError("");
    setAnalyzing(true);
    try {
      const res = await api.post("/analysis/demo-sample");
      setActiveReport(res.data.analysis);
      setAnalyses((p) => [res.data.analysis, ...p]);
      if (res.data.subscription) setSubscription(res.data.subscription);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDownloadSample = async () => {
    try {
      const res = await api.get("/analysis/sample-pdf", { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = "DEMO_Smart_School_CCTV_Tender.pdf";
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleSelectHistory = async (id) => {
    try {
      const res = await api.get(`/analysis/${id}`);
      setActiveReport(res.data.analysis);
      setShowRawText(false);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/analysis/${id}`);
      setAnalyses((p) => p.filter((a) => a.id !== id));
      if (activeReport?.id === id) setActiveReport(null);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const fields = activeReport?.analysis_result?.fields || {};

  return (
    <Layout
      title="AI Tender PDF Analysis"
      subtitle="Extract key clauses, eligibility terms, and required documents using PyMuPDF + NLP"
      actions={
        <Badge variant="cyan">
          Used: {subscription?.analyses_used_this_month || 0} /{" "}
          {subscription?.analyses_limit || 3} ({subscription?.plan || "FREE"})
        </Badge>
      }
    >
      <div className="space-y-6">
        {/* Upload & Demo Action Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="grid gap-6 lg:grid-cols-3">
            <form onSubmit={handleUpload} className="space-y-3 lg:col-span-2">
              <label className="block text-sm font-bold text-slate-900">
                Upload Government Tender PDF
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="block flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-navy-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                />
                <button
                  type="submit"
                  disabled={analyzing}
                  className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                >
                  <Upload className="h-4 w-4" />
                  {analyzing ? "Extracting & Analyzing..." : "Analyze PDF"}
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Rule-based + TF-IDF NLP extraction runs locally with PyMuPDF. Missing or uncertain
                fields are explicitly flagged rather than guessed.
              </p>
            </form>

            <div className="flex flex-col justify-between rounded-2xl border border-cyan-200 bg-cyan-50/60 p-4">
              <div>
                <div className="text-xs font-bold text-navy-900">Quick Evaluation Mode</div>
                <p className="mt-1 text-xs text-slate-600">
                  Don’t have a tender PDF handy? Run our built-in fictional sample PDF immediately.
                </p>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleAnalyzeDemoSample}
                  disabled={analyzing}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-cyan-600 px-3 py-2 text-xs font-semibold text-white hover:bg-cyan-700 disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Analyze Sample PDF
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSample}
                  className="inline-flex items-center gap-1 rounded-xl border border-cyan-300 bg-white px-3 py-2 text-xs font-semibold text-cyan-800 hover:bg-cyan-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  PDF
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {loading ? (
          <LoadingSpinner label="Loading previous analyses..." />
        ) : (
          <div className="grid gap-6 lg:grid-cols-4">
            {/* History List */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900">Analysis History</h3>
              <div className="mt-3 space-y-2">
                {analyses.length === 0 ? (
                  <p className="text-xs text-slate-500">No documents analyzed yet.</p>
                ) : (
                  analyses.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleSelectHistory(item.id)}
                      className={`cursor-pointer rounded-xl border p-3 transition ${
                        activeReport?.id === item.id
                          ? "border-cyan-500 bg-cyan-50/50"
                          : "border-slate-100 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900">
                            {item.file_name}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {item.detected_category}
                          </p>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(item.id);
                          }}
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Active Report */}
            <div className="lg:col-span-3">
              {!activeReport ? (
                <EmptyState
                  icon={FileText}
                  title="No AI Analysis Report Selected"
                  description="Upload a tender PDF above or click 'Analyze Sample PDF' to generate a structured intelligence report."
                />
              ) : (
                <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="navy">{activeReport.detected_category}</Badge>
                        <Badge variant="cyan">
                          NLP Confidence:{" "}
                          {Math.round(
                            (activeReport.analysis_result?.category_confidence || 0) * 100
                          )}
                          %
                        </Badge>
                        <Badge variant="amber">
                          {activeReport.uncertain_fields?.length || 0} Uncertain Field(s)
                        </Badge>
                      </div>
                      <h2 className="mt-2 text-lg font-extrabold text-slate-900">
                        {activeReport.file_name}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {activeReport.analysis_result?.summary_note} • Analyzed{" "}
                        {formatDateTime(activeReport.created_at)}
                      </p>
                    </div>
                    <button
                      onClick={() => setShowRawText((p) => !p)}
                      className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {showRawText ? "Hide Extracted Text" : "View Raw PDF Text"}
                    </button>
                  </div>

                  {showRawText && (
                    <pre className="max-h-64 overflow-auto rounded-xl bg-navy-950 p-4 text-xs leading-relaxed text-slate-200">
                      {activeReport.extracted_text || "No text extracted."}
                    </pre>
                  )}

                  {/* Core Extracted Fields */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    {FIELD_LABELS.map(({ key, label }) => {
                      const entry = fields[key] || {
                        value: "Uncertain / Not found in document",
                        confidence: "unavailable",
                      };
                      const isMissing = entry.confidence === "unavailable";
                      return (
                        <div
                          key={key}
                          className={`rounded-xl border p-3.5 ${
                            isMissing
                              ? "border-amber-200 bg-amber-50/50"
                              : "border-slate-200 bg-slate-50/70"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                              {label}
                            </span>
                            <Badge variant={isMissing ? "amber" : "green"}>
                              {isMissing ? "Uncertain" : "Extracted"}
                            </Badge>
                          </div>
                          <p className="mt-1.5 text-xs font-semibold text-slate-900">
                            {entry.value}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* List Fields */}
                  <div className="grid gap-4 md:grid-cols-3">
                    {[
                      { key: "technical_requirements", title: "Technical Requirements" },
                      { key: "required_documents", title: "Required Documents" },
                      { key: "important_terms", title: "Important Terms" },
                    ].map(({ key, title }) => {
                      const entry = fields[key] || { value: [], confidence: "unavailable" };
                      return (
                        <div key={key} className="rounded-xl border border-slate-200 p-4">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-slate-900">{title}</h4>
                            <Badge
                              variant={entry.confidence === "unavailable" ? "amber" : "blue"}
                            >
                              {entry.value?.length || 0}
                            </Badge>
                          </div>
                          {entry.value && entry.value.length > 0 ? (
                            <ul className="mt-2.5 list-disc space-y-1 pl-4 text-xs text-slate-700">
                              {entry.value.map((item, idx) => (
                                <li key={idx}>{item}</li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mt-2.5 text-xs italic text-amber-700">
                              Uncertain / Not clearly listed in extracted PDF text.
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
