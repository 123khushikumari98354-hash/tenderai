import React, { useEffect, useState } from "react";
import { FolderLock, Upload, Download, Trash2, FileCheck } from "lucide-react";
import Layout from "../components/Layout";
import Badge from "../components/Badge";
import LoadingSpinner from "../components/LoadingSpinner";
import EmptyState from "../components/EmptyState";
import api, { formatDateTime, getErrorMessage } from "../services/api";

export default function VaultPage() {
  const [docs, setDocs] = useState([]);
  const [docTypes, setDocTypes] = useState([
    "GST Certificate",
    "PAN Document",
    "Company Registration",
    "Experience Certificate",
    "Turnover Certificate",
    "Technical Certification",
  ]);
  const [vaultLimit, setVaultLimit] = useState(3);
  const [plan, setPlan] = useState("FREE");
  const [docType, setDocType] = useState("GST Certificate");
  const [title, setTitle] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const loadDocs = async () => {
    try {
      const res = await api.get("/vault");
      setDocs(res.data.items || []);
      if (res.data.doc_types) setDocTypes(res.data.doc_types);
      setVaultLimit(res.data.vault_limit ?? 3);
      setPlan(res.data.plan || "FREE");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocs();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError("Please select a file to upload.");
      return;
    }
    setError("");
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("doc_type", docType);
      formData.append("title", title || file.name);
      const res = await api.post("/vault/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setDocs((p) => [res.data.document, ...p]);
      setTitle("");
      setFile(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (doc) => {
    try {
      const res = await api.get(`/vault/${doc.id}/download`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = doc.original_filename;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/vault/${id}`);
      setDocs((p) => p.filter((d) => d.id !== id));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <Layout
      title="Document Vault"
      subtitle="Securely store compliance certificates used by the AI Eligibility Checker"
      actions={
        <Badge variant="cyan">
          {docs.length} / {vaultLimit >= 999 ? "Unlimited" : vaultLimit} Files ({plan})
        </Badge>
      }
    >
      <div className="space-y-6">
        <form
          onSubmit={handleUpload}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-sm font-bold text-slate-900">Upload Compliance Document</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Accepted formats: PDF, PNG, JPG, DOC, DOCX. Stored privately per user account.
          </p>

          {error && (
            <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-cyan-500"
            >
              {docTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Document label (e.g. FY25-26 GST Certificate)"
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-cyan-500"
            />

            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs file:mr-2 file:rounded-lg file:border-0 file:bg-navy-900 file:px-2.5 file:py-1 file:text-xs file:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Upload className="h-3.5 w-3.5" />
            {uploading ? "Uploading..." : "Upload to Vault"}
          </button>
        </form>

        {loading ? (
          <LoadingSpinner label="Loading your Document Vault..." />
        ) : docs.length === 0 ? (
          <EmptyState
            icon={FolderLock}
            title="Your Document Vault is empty"
            description="Upload your GST certificate, PAN, experience certificates, and turnover statements to automatically verify tender readiness."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {docs.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <Badge variant="blue">{doc.doc_type}</Badge>
                    <FileCheck className="h-4 w-4 text-emerald-600" />
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-slate-900">{doc.title}</h3>
                  <p className="mt-1 truncate text-xs text-slate-500">{doc.original_filename}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {(doc.file_size / 1024).toFixed(1)} KB • {formatDateTime(doc.uploaded_at)}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <button
                    onClick={() => handleDownload(doc)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </button>
                  <button
                    onClick={() => handleDelete(doc.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
