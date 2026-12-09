import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Bot, Send, Trash2, User } from "lucide-react";
import Layout from "../components/Layout";
import LoadingSpinner from "../components/LoadingSpinner";
import api, { getErrorMessage } from "../services/api";

const QUICK_PROMPTS = [
  "What is EMD?",
  "What documents are required?",
  "Explain this tender",
  "What is the submission deadline?",
  "What are the eligibility requirements?",
];

export default function AssistantPage() {
  const [searchParams] = useSearchParams();
  const [messages, setMessages] = useState([]);
  const [tenders, setTenders] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [selectedTenderId, setSelectedTenderId] = useState(
    searchParams.get("tenderId") || ""
  );
  const [selectedAnalysisId, setSelectedAnalysisId] = useState("");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadAll = async () => {
      try {
        const [histRes, tendRes, analRes] = await Promise.all([
          api.get("/assistant/history"),
          api.get("/tenders", { params: { per_page: 50 } }),
          api.get("/analysis"),
        ]);
        setMessages(histRes.data.messages || []);
        setTenders(tendRes.data.items || []);
        setAnalyses(analRes.data.items || []);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    loadAll();
  }, []);

  const sendMessage = async (textToSend) => {
    const text = (textToSend ?? input).trim();
    if (!text) return;
    setError("");
    setSending(true);
    try {
      const res = await api.post("/assistant/chat", {
        message: text,
        tender_id: selectedTenderId ? Number(selectedTenderId) : null,
        analysis_id: selectedAnalysisId ? Number(selectedAnalysisId) : null,
      });
      setMessages((p) => [...p, res.data.user_message, res.data.assistant_message]);
      if (textToSend === undefined) setInput("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    try {
      await api.delete("/assistant/history");
      setMessages([]);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <Layout
      title="Tender AI Assistant"
      subtitle="Grounded procurement assistant powered by tender records, extracted PDFs, and tender knowledge"
      actions={
        messages.length > 0 && (
          <button
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Chat
          </button>
        )
      }
    >
      <div className="grid gap-6 lg:grid-cols-4">
        {/* Context Selector */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:h-fit">
          <h3 className="text-sm font-bold text-slate-900">Context Grounding</h3>
          <p className="text-xs text-slate-500">
            Select a tender or uploaded PDF so the assistant answers strictly from verified facts.
          </p>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Reference Tender
            </label>
            <select
              value={selectedTenderId}
              onChange={(e) => setSelectedTenderId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-cyan-500"
            >
              <option value="">None (General Knowledge)</option>
              {tenders.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.reference_code} — {t.title.slice(0, 38)}...
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Analyzed PDF Context
            </label>
            <select
              value={selectedAnalysisId}
              onChange={(e) => setSelectedAnalysisId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-cyan-500"
            >
              <option value="">None</option>
              {analyses.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.file_name}
                </option>
              ))}
            </select>
          </div>

          <div className="border-t border-slate-100 pt-3">
            <p className="mb-2 text-xs font-semibold text-slate-700">Suggested Questions</p>
            <div className="flex flex-col gap-1.5">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={sending}
                  onClick={() => sendMessage(q)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-medium text-slate-700 transition hover:border-cyan-400 hover:bg-cyan-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex h-[620px] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-3">
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {loading ? (
              <LoadingSpinner label="Loading conversation..." />
            ) : messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-cyan-400">
                  <Bot className="h-6 w-6" />
                </div>
                <h3 className="mt-3 text-base font-bold text-slate-900">
                  Ask TenderAI Assistant
                </h3>
                <p className="mt-1 max-w-md text-xs text-slate-500">
                  Choose a tender or analyzed PDF on the left and ask about EMD, submission
                  deadlines, eligibility, or required documents. I will never fabricate missing data.
                </p>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex gap-3 ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  {m.role === "assistant" && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-cyan-400">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                      m.role === "user"
                        ? "bg-blue-600 text-white"
                        : "border border-slate-200 bg-slate-50 text-slate-800"
                    }`}
                  >
                    {m.message}
                  </div>
                  {m.role === "user" && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-700">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {error && (
            <div className="mx-5 mb-2 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 border-t border-slate-100 p-4"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask e.g. 'What is the submission deadline?' or 'What is EMD?'..."
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              Send
            </button>
          </form>
        </div>
      </div>
    </Layout>
  );
}
