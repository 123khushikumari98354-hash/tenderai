import React, { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Users, FileText, FileSearch, FolderLock, X } from "lucide-react";
import Layout from "../components/Layout";
import Badge from "../components/Badge";
import LoadingSpinner from "../components/LoadingSpinner";
import api, { formatDate, formatINR, getErrorMessage } from "../services/api";

const EMPTY_FORM = {
  reference_code: "",
  title: "",
  department: "",
  category: "IT Services",
  industry: "Information Technology",
  state: "Maharashtra",
  city: "",
  estimated_value: 10000000,
  emd_amount: 200000,
  tender_fee: 3000,
  submission_deadline: "",
  min_experience_years: 2,
  min_turnover_lakhs: 50,
  required_certifications: "ISO 9001",
  required_documents: "GST Certificate, PAN Document, Experience Certificate",
  technical_requirements: "System supply and 1-year warranty",
  description: "",
  important_terms: "DEMO DATA tender record added by Admin.",
};

export default function AdminPage() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [tenders, setTenders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, tendersRes] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/users"),
        api.get("/tenders", { params: { per_page: 50 } }),
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data.users || []);
      setTenders(tendersRes.data.items || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const openCreateModal = () => {
    const defaultDate = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 16);
    setEditingId(null);
    setForm({ ...EMPTY_FORM, submission_deadline: defaultDate });
    setModalOpen(true);
  };

  const openEditModal = (t) => {
    setEditingId(t.id);
    setForm({
      reference_code: t.reference_code,
      title: t.title,
      department: t.department,
      category: t.category,
      industry: t.industry,
      state: t.state,
      city: t.city || "",
      estimated_value: t.estimated_value,
      emd_amount: t.emd_amount,
      tender_fee: t.tender_fee,
      submission_deadline: (t.submission_deadline || "").slice(0, 16),
      min_experience_years: t.min_experience_years,
      min_turnover_lakhs: t.min_turnover_lakhs,
      required_certifications: (t.required_certifications || []).join(", "),
      required_documents: (t.required_documents || []).join(", "),
      technical_requirements: (t.technical_requirements || []).join(", "),
      description: t.description || "",
      important_terms: t.important_terms || "",
    });
    setModalOpen(true);
  };

  const handleSaveTender = async (e) => {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      if (editingId) {
        await api.put(`/admin/tenders/${editingId}`, form);
        setMsg("Tender updated successfully.");
      } else {
        await api.post("/admin/tenders", form);
        setMsg("New demo tender created.");
      }
      setModalOpen(false);
      loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDeleteTender = async (id) => {
    try {
      await api.delete(`/admin/tenders/${id}`);
      setTenders((p) => p.filter((t) => t.id !== id));
      setMsg("Tender deleted.");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <Layout
      title="Admin Control Panel"
      subtitle="Manage demo tenders, monitor registered businesses, and view platform metrics"
      actions={
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Add Tender
        </button>
      }
    >
      <div className="space-y-6">
        {msg && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700">
            {msg}
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <LoadingSpinner label="Loading platform administration data..." />
        ) : (
          <>
            {/* Stats */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Registered Users", val: stats?.total_users, icon: Users },
                { label: "Active Tenders", val: stats?.total_tenders, icon: FileText },
                { label: "PDF Analyses Run", val: stats?.total_analyses, icon: FileSearch },
                { label: "Vault Documents", val: stats?.total_documents, icon: FolderLock },
              ].map(({ label, val, icon: Icon }) => (
                <div
                  key={label}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>{label}</span>
                    <Icon className="h-4 w-4 text-cyan-600" />
                  </div>
                  <div className="mt-2 text-2xl font-extrabold text-slate-900">{val ?? 0}</div>
                </div>
              ))}
            </div>

            {/* Tenders Table */}
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-3.5 text-sm font-bold text-slate-900">
                Manage Tenders ({tenders.length})
              </div>
              <table className="w-full min-w-[700px] text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Value</th>
                    <th className="px-4 py-3">Deadline</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tenders.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-bold text-navy-900">{t.reference_code}</td>
                      <td className="max-w-xs truncate px-4 py-3 font-medium text-slate-800">
                        {t.title}
                      </td>
                      <td className="px-4 py-3">{t.category}</td>
                      <td className="px-4 py-3 tabular-nums">{formatINR(t.estimated_value)}</td>
                      <td className="px-4 py-3">{formatDate(t.submission_deadline)}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => openEditModal(t)}
                          className="mr-2 inline-flex items-center gap-1 text-blue-700 hover:underline"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteTender(t.id)}
                          className="inline-flex items-center gap-1 text-rose-600 hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Registered Users */}
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-3.5 text-sm font-bold text-slate-900">
                Registered Users ({users.length})
              </div>
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Company</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Plan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3 font-semibold text-slate-900">{u.name}</td>
                      <td className="px-4 py-3 text-slate-600">{u.email}</td>
                      <td className="px-4 py-3 text-slate-700">{u.company_name}</td>
                      <td className="px-4 py-3">
                        <Badge variant={u.role === "admin" ? "cyan" : "slate"}>{u.role}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="blue">{u.plan}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Add/Edit Modal */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
            <form
              onSubmit={handleSaveTender}
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">
                  {editingId ? "Edit Demo Tender" : "Add New Demo Tender"}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <input
                  required
                  disabled={Boolean(editingId)}
                  placeholder="Reference Code (e.g. DEMO-IT-2026-900)"
                  value={form.reference_code}
                  onChange={(e) => setForm((p) => ({ ...p, reference_code: e.target.value }))}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs disabled:bg-slate-100"
                />
                <input
                  required
                  placeholder="Category (e.g. IT Services)"
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  required
                  placeholder="Tender Title"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs sm:col-span-2"
                />
                <input
                  required
                  placeholder="Department"
                  value={form.department}
                  onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  required
                  placeholder="State"
                  value={form.state}
                  onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  placeholder="Estimated Value (INR)"
                  value={form.estimated_value}
                  onChange={(e) => setForm((p) => ({ ...p, estimated_value: e.target.value }))}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  placeholder="EMD Amount (INR)"
                  value={form.emd_amount}
                  onChange={(e) => setForm((p) => ({ ...p, emd_amount: e.target.value }))}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  placeholder="Min Experience (Years)"
                  value={form.min_experience_years}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, min_experience_years: e.target.value }))
                  }
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  placeholder="Min Turnover (Lakhs)"
                  value={form.min_turnover_lakhs}
                  onChange={(e) => setForm((p) => ({ ...p, min_turnover_lakhs: e.target.value }))}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Submission Deadline
                  </label>
                  <input
                    required
                    type="datetime-local"
                    value={form.submission_deadline}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, submission_deadline: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Description"
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs sm:col-span-2"
                />
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  {editingId ? "Save Changes" : "Create Tender"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </Layout>
  );
}
