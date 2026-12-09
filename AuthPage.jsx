import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Lock, Mail, User, Building2, ArrowRight, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";
import logo from "../assets/logo.svg";

export default function AuthPage({ initialMode = "login" }) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const fillDemoCredentials = (type) => {
    setMode("login");
    setError("");
    if (type === "admin") {
      setEmail("admin@tenderai.in");
      setPassword("Admin@1234");
    } else {
      setEmail("demo@tenderai.in");
      setPassword("Demo@1234");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register({ name, email, password, company_name: companyName });
      }
      navigate("/dashboard");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* Left Brand Panel */}
      <div className="flex flex-col justify-between bg-navy-900 p-8 text-white lg:w-1/2 lg:p-14">
        <div>
          <div className="flex items-center gap-3">
            <img src={logo} alt="TenderAI" className="h-10 w-10" />
            <div>
              <div className="text-xl font-extrabold tracking-tight">
                TENDER<span className="text-cyan-400">AI</span>
              </div>
              <div className="text-xs font-medium text-cyan-300/80">
                Discover. Analyse. Qualify. Win.
              </div>
            </div>
          </div>

          <h1 className="mt-10 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            AI-Powered Government Tender Intelligence for Growing Businesses
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-300">
            Stop digging through 100-page tender PDFs manually. Discover matched opportunities,
            check eligibility against your business profile, track deadlines, and organize compliance
            documents in one workspace.
          </p>

          <div className="mt-8 space-y-3 text-sm text-slate-200">
            {[
              "Instant PyMuPDF Tender Extraction & NLP Classification",
              "Transparent 0–100 Business Eligibility & Matching Engine",
              "Grounded Tender AI Assistant & Side-by-Side Comparison",
              "Document Vault, Deadline Calendar & Subscription Controls",
            ].map((item) => (
              <div key={item} className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan-400" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 rounded-2xl border border-slate-800 bg-navy-800/70 p-4 text-xs text-slate-300">
          <div className="flex items-center gap-1.5 font-semibold text-cyan-300">
            <Sparkles className="h-3.5 w-3.5" />
            Prototype Demo Mode (Zero Paid APIs Required)
          </div>
          <p className="mt-1 text-slate-400">
            All sample tenders and checkout flows are clearly labeled fictional demo data for
            evaluation and academic demonstration.
          </p>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex flex-1 items-center justify-center bg-slate-50 p-6 sm:p-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === "login"
                  ? "bg-white text-navy-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === "register"
                  ? "bg-white text-navy-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Create Account
            </button>
          </div>

          <h2 className="mt-6 text-xl font-bold text-slate-900">
            {mode === "login" ? "Welcome back to TenderAI" : "Start your free workspace"}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {mode === "login"
              ? "Sign in or use one-click demo credentials below."
              : "Register your business to check tender matches instantly."}
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === "register" && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Riya Patel"
                      className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Company / Business Name
                  </label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. Horizon Infra Tech Pvt Ltd"
                      className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.in"
                  className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting
                ? "Please wait..."
                : mode === "login"
                ? "Sign In to Dashboard"
                : "Create Account"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* One-Click Demo Logins */}
          <div className="mt-6 border-t border-slate-100 pt-5">
            <p className="mb-2.5 text-center text-xs font-semibold uppercase tracking-wider text-slate-400">
              Quick Demo Credentials
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => fillDemoCredentials("user")}
                className="rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-2 text-left text-xs transition hover:bg-cyan-100"
              >
                <div className="font-bold text-navy-900">Demo SME User</div>
                <div className="truncate text-[11px] text-slate-600">demo@tenderai.in</div>
              </button>
              <button
                type="button"
                onClick={() => fillDemoCredentials("admin")}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs transition hover:bg-slate-100"
              >
                <div className="font-bold text-navy-900">Demo Admin</div>
                <div className="truncate text-[11px] text-slate-600">admin@tenderai.in</div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
