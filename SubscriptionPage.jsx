import React, { useEffect, useState } from "react";
import { Check, CreditCard, ShieldAlert, Sparkles, X } from "lucide-react";
import Layout from "../components/Layout";
import Badge from "../components/Badge";
import LoadingSpinner from "../components/LoadingSpinner";
import { useAuth } from "../context/AuthContext";
import api, { getErrorMessage } from "../services/api";

export default function SubscriptionPage() {
  const [plans, setPlans] = useState([]);
  const [currentSub, setCurrentSub] = useState(null);
  const [checkoutPlan, setCheckoutPlan] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("Demo UPI (Simulated)");
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const { setSubscription } = useAuth();

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get("/subscription/plans");
        setPlans(res.data.plans || []);
        setCurrentSub(res.data.current_subscription);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleCheckout = async () => {
    if (!checkoutPlan) return;
    setProcessing(true);
    setError("");
    try {
      const res = await api.post("/subscription/checkout", {
        plan: checkoutPlan.id,
        payment_method: paymentMethod,
      });
      setCurrentSub(res.data.subscription);
      setSubscription(res.data.subscription);
      setMessage(res.data.message);
      setCheckoutPlan(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Layout
      title="Subscription & Usage"
      subtitle="Manage your TenderAI SaaS plan and monthly AI quota"
    >
      <div className="space-y-6">
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div>
            <strong>DEMO / SIMULATED CHECKOUT:</strong> Plan upgrades in this prototype simulate a
            payment flow to demonstrate SaaS subscription tiers. No real money or card transaction
            is processed.
          </div>
        </div>

        {message && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700">
            {message}
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <LoadingSpinner label="Loading plans..." />
        ) : (
          <>
            {/* Usage Banner */}
            {currentSub && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-500">Current Plan:</span>
                      <Badge variant="navy">{currentSub.plan}</Badge>
                      <Badge variant="green">{currentSub.status}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      AI PDF Analyses Used:{" "}
                      <strong>
                        {currentSub.analyses_used_this_month} / {currentSub.analyses_limit}
                      </strong>{" "}
                      • Vault Capacity:{" "}
                      <strong>
                        {currentSub.vault_limit >= 999 ? "Unlimited" : currentSub.vault_limit} files
                      </strong>
                    </p>
                  </div>
                  {currentSub.last_payment_ref && (
                    <div className="text-right text-xs text-slate-500">
                      Simulated Ref: <strong>{currentSub.last_payment_ref}</strong>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Pricing Grid */}
            <div className="grid gap-6 md:grid-cols-3">
              {plans.map((p) => {
                const isActive = currentSub?.plan === p.id;
                const isPopular = p.id === "PRO";
                return (
                  <div
                    key={p.id}
                    className={`flex flex-col justify-between rounded-2xl border p-6 shadow-sm transition ${
                      isPopular
                        ? "border-cyan-500 bg-navy-900 text-white shadow-lg"
                        : "border-slate-200 bg-white text-slate-900"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold">{p.name}</span>
                        <Badge variant={isPopular ? "cyan" : "slate"}>{p.badge}</Badge>
                      </div>
                      <div className="mt-4 flex items-baseline gap-1">
                        <span className="text-3xl font-extrabold tabular-nums">
                          ₹{p.price_inr}
                        </span>
                        <span
                          className={`text-xs ${
                            isPopular ? "text-slate-300" : "text-slate-500"
                          }`}
                        >
                          /month
                        </span>
                      </div>

                      <ul className="mt-5 space-y-2.5 text-xs">
                        {p.features.map((f) => (
                          <li key={f} className="flex items-start gap-2">
                            <Check
                              className={`mt-0.5 h-4 w-4 shrink-0 ${
                                isPopular ? "text-cyan-400" : "text-emerald-600"
                              }`}
                            />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      disabled={isActive}
                      onClick={() => setCheckoutPlan(p)}
                      className={`mt-6 w-full rounded-xl py-2.5 text-xs font-bold transition ${
                        isActive
                          ? "cursor-default bg-slate-200 text-slate-500"
                          : isPopular
                          ? "bg-cyan-500 text-navy-950 hover:bg-cyan-400"
                          : "bg-navy-900 text-white hover:bg-blue-700"
                      }`}
                    >
                      {isActive ? "Current Active Plan" : `Select ${p.id} (Demo)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* Simulated Checkout Modal */}
        {checkoutPlan && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-cyan-600" />
                  <h3 className="text-base font-bold text-slate-900">
                    Simulated Demo Checkout
                  </h3>
                </div>
                <button
                  onClick={() => setCheckoutPlan(null)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 rounded-xl bg-slate-50 p-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Selected Plan</span>
                  <span className="font-bold text-slate-900">{checkoutPlan.name}</span>
                </div>
                <div className="mt-1.5 flex justify-between">
                  <span className="text-slate-500">Demo Amount</span>
                  <span className="font-extrabold text-navy-900">
                    ₹{checkoutPlan.price_inr}/month
                  </span>
                </div>
              </div>

              <div className="mt-4">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Simulated Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium outline-none"
                >
                  <option value="Demo UPI (Simulated)">Demo UPI (Simulated)</option>
                  <option value="Demo Test Card (Simulated)">Demo Test Card (Simulated)</option>
                  <option value="Demo NetBanking (Simulated)">Demo NetBanking (Simulated)</option>
                </select>
              </div>

              <p className="mt-3 text-[11px] text-amber-700">
                Disclaimer: This is a simulated prototype checkout. No actual financial charge will
                occur.
              </p>

              <div className="mt-5 flex gap-2.5">
                <button
                  onClick={() => setCheckoutPlan(null)}
                  className="flex-1 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCheckout}
                  disabled={processing}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-navy-900 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {processing ? "Simulating..." : "Confirm Demo Upgrade"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
