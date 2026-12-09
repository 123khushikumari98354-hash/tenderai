import React, { useEffect, useState } from "react";
import { Save, Building2, CheckCircle2, UserCheck } from "lucide-react";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import api, { getErrorMessage } from "../services/api";

const CATEGORIES = [
  "IT Services",
  "CCTV Installation",
  "Construction",
  "Electrical Works",
  "Office Supplies",
  "Infrastructure",
];

const INDIAN_STATES = [
  "Maharashtra",
  "Karnataka",
  "Delhi",
  "Gujarat",
  "Tamil Nadu",
  "Uttar Pradesh",
  "Telangana",
  "Rajasthan",
  "Madhya Pradesh",
  "Kerala",
  "West Bengal",
  "Haryana",
  "Odisha",
  "Pan India",
];

const COMMON_CERTS = [
  "ISO 9001",
  "ISO 27001",
  "ISO 14001",
  "MSME Udyam",
  "BIS Certified",
  "Class-A Contractor",
  "Class-A Electrical License",
  "MNRE Channel Partner",
  "CMMI Level 3",
];

export default function ProfilePage() {
  const { user, businessProfile, setBusinessProfile, setUser } = useAuth();
  const [form, setForm] = useState({
    company_name: "",
    business_category: "IT Services",
    state: "Maharashtra",
    years_experience: 0,
    annual_turnover_lakhs: 0,
    gst_registered: false,
    gst_number: "",
    certifications: [],
    previous_projects_text: "",
  });
  const [customCert, setCustomCert] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  // Account settings
  const [accountName, setAccountName] = useState(user?.name || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [acctMsg, setAcctMsg] = useState("");

  useEffect(() => {
    if (businessProfile) {
      setForm({
        company_name: businessProfile.company_name || "",
        business_category: businessProfile.business_category || "IT Services",
        state: businessProfile.state || "Maharashtra",
        years_experience: businessProfile.years_experience ?? 0,
        annual_turnover_lakhs: businessProfile.annual_turnover_lakhs ?? 0,
        gst_registered: Boolean(businessProfile.gst_registered),
        gst_number: businessProfile.gst_number || "",
        certifications: businessProfile.certifications || [],
        previous_projects_text: (businessProfile.previous_projects || []).join("\n"),
      });
    }
    if (user?.name) setAccountName(user.name);
  }, [businessProfile, user]);

  const toggleCert = (cert) => {
    setForm((p) => ({
      ...p,
      certifications: p.certifications.includes(cert)
        ? p.certifications.filter((c) => c !== cert)
        : [...p.certifications, cert],
    }));
  };

  const addCustomCert = () => {
    const trimmed = customCert.trim();
    if (trimmed && !form.certifications.includes(trimmed)) {
      setForm((p) => ({ ...p, certifications: [...p.certifications, trimmed] }));
      setCustomCert("");
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    setError("");
    try {
      const res = await api.put("/profile", {
        ...form,
        previous_projects: form.previous_projects_text
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setBusinessProfile(res.data.business_profile);
      setMsg("Business profile saved! Tender match scores have been updated.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAccount = async (e) => {
    e.preventDefault();
    setAcctMsg("");
    setError("");
    try {
      const res = await api.put("/auth/me", {
        name: accountName,
        current_password: currentPassword || undefined,
        new_password: newPassword || undefined,
      });
      setUser(res.data.user);
      setCurrentPassword("");
      setNewPassword("");
      setAcctMsg("Account credentials updated.");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <Layout
      title="Business Profile & Account"
      subtitle="Power the Tender Matching Engine and AI Eligibility Checker with your company credentials"
    >
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Business Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Building2 className="h-5 w-5 text-cyan-600" />
            <h2 className="text-base font-bold text-slate-900">Company & Qualification Profile</h2>
          </div>

          {msg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              {msg}
            </div>
          )}
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Registered Company Name
              </label>
              <input
                type="text"
                required
                value={form.company_name}
                onChange={(e) => setForm((p) => ({ ...p, company_name: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Primary Business Category
              </label>
              <select
                value={form.business_category}
                onChange={(e) => setForm((p) => ({ ...p, business_category: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-cyan-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Operating State
              </label>
              <select
                value={form.state}
                onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm outline-none focus:border-cyan-500"
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Years of Experience
              </label>
              <input
                type="number"
                min="0"
                value={form.years_experience}
                onChange={(e) =>
                  setForm((p) => ({ ...p, years_experience: Number(e.target.value) }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Average Annual Turnover (in ₹ Lakhs)
              </label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={form.annual_turnover_lakhs}
                onChange={(e) =>
                  setForm((p) => ({ ...p, annual_turnover_lakhs: Number(e.target.value) }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-cyan-500"
              />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <input
                id="gst_reg"
                type="checkbox"
                checked={form.gst_registered}
                onChange={(e) => setForm((p) => ({ ...p, gst_registered: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-cyan-600"
              />
              <label htmlFor="gst_reg" className="text-xs font-semibold text-slate-700">
                GST Registered Business
              </label>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                GSTIN (Optional)
              </label>
              <input
                type="text"
                value={form.gst_number}
                onChange={(e) => setForm((p) => ({ ...p, gst_number: e.target.value }))}
                placeholder="e.g. 27AABCA1234F1Z5"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm uppercase outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {/* Certifications */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-700">
              Certifications & Licenses
            </label>
            <div className="flex flex-wrap gap-2">
              {COMMON_CERTS.map((cert) => {
                const active = form.certifications.includes(cert);
                return (
                  <button
                    type="button"
                    key={cert}
                    onClick={() => toggleCert(cert)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? "border-cyan-600 bg-cyan-50 text-cyan-800"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {active ? "✓ " : "+ "}
                    {cert}
                  </button>
                );
              })}
            </div>
            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                value={customCert}
                onChange={(e) => setCustomCert(e.target.value)}
                placeholder="Add another certification..."
                className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-cyan-500"
              />
              <button
                type="button"
                onClick={addCustomCert}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Add
              </button>
            </div>
          </div>

          {/* Previous Projects */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Previous Completed Projects (one per line)
            </label>
            <textarea
              rows={4}
              value={form.previous_projects_text}
              onChange={(e) =>
                setForm((p) => ({ ...p, previous_projects_text: e.target.value }))
              }
              placeholder="e.g. Municipal CCTV Project — Pune (₹95 Lakhs, 2025)"
              className="w-full rounded-xl border border-slate-200 p-3 text-xs outline-none focus:border-cyan-500"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Business Profile"}
          </button>
        </form>

        {/* User Account Settings */}
        <form
          onSubmit={handleSaveAccount}
          className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <UserCheck className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">Account Settings</h2>
          </div>

          {acctMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
              {acctMsg}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
            <input
              type="text"
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Email Address
            </label>
            <input
              type="email"
              disabled
              value={user?.email || ""}
              className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Current Password (only to change password)
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              New Password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl border border-navy-900 bg-white py-2 text-xs font-bold text-navy-900 transition hover:bg-navy-900 hover:text-white"
          >
            Update Account
          </button>
        </form>
      </div>
    </Layout>
  );
}
