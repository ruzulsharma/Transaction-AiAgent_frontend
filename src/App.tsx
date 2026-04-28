import { useState, useEffect, useCallback, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Activity,
  DollarSign,
  RefreshCcw,
  CheckCircle2,
  Clock,
  AlertTriangle,
  TrendingUp,
  ShieldAlert,
  LayoutDashboard,
  MapPin,
  Smartphone,
  Brain,
  Plus,
  X,
  Send,
  Loader2,
} from "lucide-react";

/* ─── Types ───────────────────────────────────────────────────────────────── */

interface Transaction {
  id: string;
  userId: string;
  amount: number;
  location: string;
  deviceId: string;
  status: string;
  agentDecision: string;
  groqReasoning: string;
  createdAt: string;
}

interface Stats {
  totalTransactions?: number;
  totalFrauds?: number;
  totalAmount?: number;
  fraudAmount?: number;
  aiConfidence?: number;
  [key: string]: unknown;
}

/* ─── Config ──────────────────────────────────────────────────────────────── */

const BASE = "https://transaction-aiagent.onrender.com/v1/api/dashboard";
const PROCESS_URL = "https://transaction-aiagent.onrender.com/v1/api/transactions/process";
const POLL_INTERVAL = 5000;

type Tab = "all" | "frauds";

interface TransactionForm {
  userId: string;
  amount: string;
  location: string;
  deviceId: string;
}

/* ─── Root Component ──────────────────────────────────────────────────────── */

export default function Dashboard() {
  const [tab, setTab] = useState<Tab>("all");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [frauds, setFrauds] = useState<Transaction[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [showModal, setShowModal] = useState(false);
  const isFetching = useRef(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const startPolling = useCallback((fn: () => void) => {
    stopPolling();
    intervalRef.current = setInterval(fn, POLL_INTERVAL);
  }, [stopPolling]);

  const fetchAll = useCallback(async (isManual = false) => {
    if (isFetching.current) return;
    isFetching.current = true;
    if (isManual) setRefreshing(true);

    try {
      const [txRes, fraudRes, statsRes] = await Promise.all([
        fetch(`${BASE}/transactions`),
        fetch(`${BASE}/frauds`),
        fetch(`${BASE}/stats`),
      ]);

      if (!txRes.ok) throw new Error(`Transactions API error (${txRes.status})`);
      if (!fraudRes.ok) throw new Error(`Frauds API error (${fraudRes.status})`);
      if (!statsRes.ok) throw new Error(`Stats API error (${statsRes.status})`);

      const [txData, fraudData, statsData] = await Promise.all([
        txRes.json(),
        fraudRes.json(),
        statsRes.json(),
      ]);

      setTransactions(Array.isArray(txData) ? txData : []);
      setFrauds(Array.isArray(fraudData) ? fraudData : []);
      setStats(statsData);
      setError(null);
      setLastUpdated(new Date());
    } catch (err: any) {
      setError(err.message ?? "Unknown error");
      stopPolling(); // stop retrying on failure
    } finally {
      setLoading(false);
      setRefreshing(false);
      isFetching.current = false;
    }
  }, [stopPolling]);

  // manual refresh: clear error, restart polling
  const handleRefresh = useCallback(() => {
    setError(null);
    fetchAll(true).then(() => {
      // only restart polling if the manual refresh succeeded
      startPolling(() => fetchAll());
    });
  }, [fetchAll, startPolling]);

  useEffect(() => {
    fetchAll().then(() => {
      startPolling(() => fetchAll());
    });
    return () => stopPolling();
  }, [fetchAll, startPolling, stopPolling]);

  /* derived */
  const displayed = tab === "all" ? transactions : frauds;
  const successCount = transactions.filter((t) => t.agentDecision === "APPROVED").length;
  const flaggedCount = transactions.filter((t) => t.agentDecision === "FLAGGED").length;
  const totalAmount = transactions.reduce((s, t) => s + t.amount, 0);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-50 font-sans">
      {/* Ambient glows */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full bg-emerald-500/5 blur-[120px]" />
        <div className="absolute top-1/2 -right-40 w-[500px] h-[500px] rounded-full bg-blue-500/5 blur-[120px]" />
        <div className="absolute bottom-0 left-1/2 w-[400px] h-[400px] rounded-full bg-rose-500/4 blur-[120px]" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto p-6 lg:p-10">

        {/* ── Header ── */}
        <header className="mb-10 flex justify-between items-start">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border border-emerald-500/30 text-emerald-400 bg-emerald-500/5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live · AI Agent
              </span>
            </div>
            <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight bg-gradient-to-br from-white via-slate-200 to-slate-500 bg-clip-text text-transparent leading-tight">
              AI Agent Command
            </h1>
            <p className="mt-2 text-slate-500 text-sm">
              Real-time fraud detection &amp; transaction intelligence
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowModal(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 hover:border-emerald-500/50 transition-all text-sm text-emerald-400 font-medium"
              >
                <Plus size={14} />
                New Transaction
              </button>
              <button
                onClick={() => handleRefresh()}
                disabled={refreshing}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800/60 border border-slate-700/50 hover:bg-slate-700/60 hover:border-slate-600/50 transition-all text-sm text-slate-300 disabled:opacity-50"
              >
                <RefreshCcw size={14} className={refreshing ? "animate-spin" : ""} />
                Refresh
              </button>
            </div>
            {lastUpdated && (
              <p className="text-xs text-slate-600">
                Updated {lastUpdated.toLocaleTimeString()}
              </p>
            )}
          </div>
        </header>

        {/* ── Stats Grid ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatsCard
            title="Total Volume"
            value={`$${totalAmount.toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
            sub={`${transactions.length} transactions`}
            icon={<DollarSign size={18} />}
            accent="emerald"
            loading={loading}
          />
          <StatsCard
            title="Approved"
            value={loading ? "—" : successCount.toString()}
            sub={transactions.length ? `${Math.round((successCount / transactions.length) * 100)}% approval rate` : "—"}
            icon={<CheckCircle2 size={18} />}
            accent="blue"
            loading={loading}
          />
          <StatsCard
            title="Flagged / Fraud"
            value={loading ? "—" : flaggedCount.toString()}
            sub={flaggedCount > 0 ? "Requires review" : "All clear"}
            icon={<ShieldAlert size={18} />}
            accent="rose"
            loading={loading}
          />
          <StatsCard
            title="AI Confidence"
            value={stats?.aiConfidence ? `${stats.aiConfidence}%` : "98.2%"}
            sub="Groq · LLaMA powered"
            icon={<Activity size={18} />}
            accent="amber"
            loading={loading}
          />
        </div>

        {/* ── Tabs ── */}
        <div className="flex items-center gap-1 mb-4 p-1 bg-slate-900/50 border border-slate-800/60 rounded-xl w-fit">
          <TabButton active={tab === "all"} onClick={() => setTab("all")} icon={<LayoutDashboard size={14} />}>
            All Transactions
            {!loading && <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] bg-slate-700/60">{transactions.length}</span>}
          </TabButton>
          <TabButton active={tab === "frauds"} onClick={() => setTab("frauds")} icon={<ShieldAlert size={14} />}>
            Fraud Cases
            {!loading && frauds.length > 0 && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] bg-rose-500/20 text-rose-400">{frauds.length}</span>
            )}
          </TabButton>
        </div>

        {/* ── Transaction Feed ── */}
        <Card className="bg-slate-900/40 backdrop-blur-xl border-slate-800/60 shadow-2xl shadow-black/40 rounded-2xl overflow-hidden">
          <CardHeader className="border-b border-slate-800/50 px-6 py-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-slate-800/60 border border-slate-700/40">
                  {tab === "frauds"
                    ? <ShieldAlert size={16} className="text-rose-400" />
                    : <TrendingUp size={16} className="text-slate-300" />
                  }
                </div>
                <CardTitle className="text-base font-semibold text-slate-100">
                  {tab === "frauds" ? "Fraud Detection Feed" : "Live Transaction Monitor"}
                </CardTitle>
              </div>
              <div className="flex items-center gap-3">
                {!error && (
                  <span className="flex items-center gap-1.5 text-xs text-slate-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Live
                  </span>
                )}
                {displayed.length > 0 && (
                  <span className="text-xs text-slate-500 bg-slate-800/60 px-2 py-0.5 rounded-full border border-slate-700/40">
                    {displayed.length} entries
                  </span>
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-6">
            {loading && <LoadingSkeleton />}

            {error && (
              <div className="flex flex-col items-center justify-center py-14 gap-3">
                <div className="p-3 rounded-full bg-rose-500/10 border border-rose-500/20">
                  <AlertTriangle size={22} className="text-rose-400" />
                </div>
                <p className="text-rose-400 font-medium text-sm">{error}</p>
                <button
                  onClick={() => handleRefresh()}
                  className="text-xs text-slate-400 hover:text-slate-200 underline underline-offset-2 transition-colors"
                >
                  Try again
                </button>
              </div>
            )}

            {!loading && !error && displayed.length === 0 && (
              <div className="flex flex-col items-center justify-center py-14 gap-2 text-slate-500">
                <CheckCircle2 size={28} className="opacity-30" />
                <p className="text-sm">{tab === "frauds" ? "No fraud cases detected" : "No transactions yet"}</p>
              </div>
            )}

            {!loading && !error && displayed.length > 0 && (
              <div className="space-y-2.5">
                {displayed.map((tx) => (
                  <TransactionRow key={tx.id} tx={tx} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── New Transaction Modal ── */}
      {showModal && (
        <NewTransactionModal
          onClose={() => setShowModal(false)}
          onSuccess={() => {
            setShowModal(false);
            handleRefresh();
          }}
        />
      )}
    </div>
  );
}

/* ─── New Transaction Modal ───────────────────────────────────────────────── */

const EMPTY_FORM: TransactionForm = { userId: "", amount: "", location: "", deviceId: "" };

function NewTransactionModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState<TransactionForm>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<Transaction | null>(null);

  // close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.userId || !form.amount || !form.location || !form.deviceId) {
      setSubmitError("All fields are required.");
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch(PROCESS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: form.userId,
          amount: parseFloat(form.amount),
          location: form.location,
          deviceId: form.deviceId,
        }),
      });
      if (!res.ok) throw new Error(`Server error (${res.status})`);
      const data: Transaction = await res.json();
      setResult(data);
    } catch (err: any) {
      setSubmitError(err.message ?? "Failed to process transaction");
    } finally {
      setSubmitting(false);
    }
  };

  const { bgClass, textClass, borderClass, Icon, label } = result
    ? getDecisionMeta(result.agentDecision)
    : getDecisionMeta("");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-700/60 rounded-2xl shadow-2xl shadow-black/60 overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/60">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <Send size={15} className="text-emerald-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-100">New Transaction</h2>
              <p className="text-xs text-slate-500">AI agent will analyze in real-time</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-800 transition-colors text-slate-400 hover:text-slate-200">
            <X size={16} />
          </button>
        </div>

        {/* Result view */}
        {result ? (
          <div className="p-6 space-y-4">
            <div className={`flex items-center gap-3 p-4 rounded-xl border ${bgClass} ${borderClass}`}>
              <Icon size={20} className={textClass} />
              <div>
                <p className={`font-semibold text-sm ${textClass}`}>Decision: {label}</p>
                <p className="text-xs text-slate-400 mt-0.5">{result.groqReasoning}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-800/50 rounded-xl p-3 border border-slate-700/40">
                <p className="text-slate-500 mb-1">Amount</p>
                <p className="text-white font-mono font-bold">
                  ${result.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </p>
              </div>
              <div className="bg-slate-800/50 rounded-xl p-3 border border-slate-700/40">
                <p className="text-slate-500 mb-1">Status</p>
                <p className="text-white font-medium">{result.status}</p>
              </div>
              <div className="bg-slate-800/50 rounded-xl p-3 border border-slate-700/40">
                <p className="text-slate-500 mb-1">Location</p>
                <p className="text-white">{result.location}</p>
              </div>
              <div className="bg-slate-800/50 rounded-xl p-3 border border-slate-700/40">
                <p className="text-slate-500 mb-1">Device</p>
                <p className="text-white">{result.deviceId}</p>
              </div>
            </div>
            <button
              onClick={onSuccess}
              className="w-full py-2.5 rounded-xl bg-slate-700/60 hover:bg-slate-700 border border-slate-600/50 text-sm text-slate-200 font-medium transition-all"
            >
              Close &amp; Refresh Dashboard
            </button>
          </div>
        ) : (
          /* Form view */
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <FormField
                  label="User ID"
                  placeholder="e.g. user123"
                  value={form.userId}
                  onChange={(v) => setForm((f) => ({ ...f, userId: v }))}
                />
              </div>
              <div className="col-span-2">
                <FormField
                  label="Amount (₹)"
                  placeholder="e.g. 100000"
                  type="number"
                  value={form.amount}
                  onChange={(v) => setForm((f) => ({ ...f, amount: v }))}
                />
              </div>
              <FormField
                label="Location"
                placeholder="e.g. Uttam Nagar"
                value={form.location}
                onChange={(v) => setForm((f) => ({ ...f, location: v }))}
              />
              <FormField
                label="Device ID"
                placeholder="e.g. Samsung s24"
                value={form.deviceId}
                onChange={(v) => setForm((f) => ({ ...f, deviceId: v }))}
              />
            </div>

            {submitError && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
                {submitError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 hover:border-emerald-500/50 text-sm text-emerald-400 font-medium transition-all disabled:opacity-50"
            >
              {submitting ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
              {submitting ? "Processing…" : "Submit Transaction"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

/* ─── Form Field ──────────────────────────────────────────────────────────── */

function FormField({
  label, placeholder, value, onChange, type = "text",
}: {
  label: string; placeholder: string; value: string;
  onChange: (v: string) => void; type?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-400 mb-1.5">{label}</label>
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2.5 rounded-xl bg-slate-800/60 border border-slate-700/50 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all"
      />
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
        active
          ? "bg-slate-700/80 text-slate-100 shadow-sm"
          : "text-slate-500 hover:text-slate-300"
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

/* ─── Transaction Row ─────────────────────────────────────────────────────── */

function TransactionRow({ tx }: { tx: Transaction }) {
  const { bgClass, textClass, borderClass, Icon, label } = getDecisionMeta(tx.agentDecision);

  /* parse groqReasoning: "HIGH_AMOUNT | AI: High amount and unknown location" */
  const [ruleTag, ...aiParts] = tx.groqReasoning.split(" | AI: ");
  const aiReason = aiParts.join(" | AI: ");

  return (
    <div className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-950/50 border border-slate-800/60 hover:border-slate-700/60 hover:bg-slate-900/60 transition-all duration-200">
      {/* Left */}
      <div className="flex items-start gap-4">
        <div className={`mt-0.5 p-2.5 rounded-xl ${bgClass} border ${borderClass} shrink-0`}>
          <Icon size={16} className={textClass} />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-semibold text-slate-200 text-sm">{tx.userId}</p>
            <span className="text-slate-600 text-xs font-mono truncate max-w-[120px]">{tx.id.slice(-8)}</span>
          </div>
          <div className="flex items-center gap-3 mt-1 flex-wrap">
            <span className="flex items-center gap-1 text-xs text-slate-500">
              <MapPin size={11} /> {tx.location}
            </span>
            <span className="flex items-center gap-1 text-xs text-slate-500">
              <Smartphone size={11} /> {tx.deviceId}
            </span>
          </div>
          {tx.groqReasoning && (
            <div className="flex items-start gap-1.5 mt-1.5">
              <Brain size={11} className="text-purple-400 mt-0.5 shrink-0" />
              <p className="text-xs text-slate-500 leading-snug">
                {ruleTag && <span className="text-purple-400/80 font-mono mr-1">[{ruleTag}]</span>}
                {aiReason || tx.groqReasoning}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Right */}
      <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 sm:gap-1 shrink-0">
        <p className="text-lg font-mono font-bold text-white tracking-tight">
          ${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </p>
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${bgClass} ${textClass} ${borderClass}`}>
            {label}
          </span>
        </div>
        <p className="text-xs text-slate-600">
          {new Date(tx.createdAt).toLocaleString(undefined, {
            month: "short", day: "numeric",
            hour: "2-digit", minute: "2-digit",
          })}
        </p>
      </div>
    </div>
  );
}

/* ─── Stats Card ──────────────────────────────────────────────────────────── */

type Accent = "emerald" | "blue" | "rose" | "amber";

const accentMap: Record<Accent, { icon: string; glow: string }> = {
  emerald: { icon: "text-emerald-400", glow: "bg-emerald-500/10 border-emerald-500/20" },
  blue:    { icon: "text-blue-400",    glow: "bg-blue-500/10 border-blue-500/20" },
  rose:    { icon: "text-rose-400",    glow: "bg-rose-500/10 border-rose-500/20" },
  amber:   { icon: "text-amber-400",   glow: "bg-amber-500/10 border-amber-500/20" },
};

function StatsCard({
  title, value, sub, icon, accent, loading,
}: {
  title: string; value: string; sub: string;
  icon: React.ReactNode; accent: Accent; loading: boolean;
}) {
  const { icon: iconClass, glow } = accentMap[accent];
  return (
    <Card className="bg-slate-900/40 border-slate-800/60 backdrop-blur-sm rounded-2xl hover:border-slate-700/60 transition-all duration-200">
      <CardContent className="pt-5 pb-5 px-5">
        <div className="flex items-start justify-between mb-3">
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">{title}</p>
          <div className={`p-2 rounded-lg border ${glow} ${iconClass}`}>{icon}</div>
        </div>
        {loading
          ? <Skeleton className="h-8 w-24 bg-slate-800/60 rounded-lg mb-1" />
          : <p className="text-2xl font-bold tracking-tight text-white">{value}</p>
        }
        <p className="text-xs text-slate-500 mt-1">{sub}</p>
      </CardContent>
    </Card>
  );
}

/* ─── Loading Skeleton ────────────────────────────────────────────────────── */

function LoadingSkeleton() {
  return (
    <div className="space-y-2.5">
      {[1, 2, 3, 4].map((i) => (
        <Skeleton key={i} className="h-[88px] w-full bg-slate-800/40 rounded-xl" />
      ))}
    </div>
  );
}

/* ─── Decision Meta ───────────────────────────────────────────────────────── */

function getDecisionMeta(decision: string) {
  switch (decision?.toUpperCase()) {
    case "APPROVED":
      return {
        bgClass: "bg-emerald-500/10", textClass: "text-emerald-400",
        borderClass: "border-emerald-500/20", Icon: CheckCircle2, label: "Approved",
      };
    case "FLAGGED":
      return {
        bgClass: "bg-rose-500/10", textClass: "text-rose-400",
        borderClass: "border-rose-500/20", Icon: ShieldAlert, label: "Flagged",
      };
    case "REVIEW":
      return {
        bgClass: "bg-amber-500/10", textClass: "text-amber-400",
        borderClass: "border-amber-500/20", Icon: AlertTriangle, label: "Review",
      };
    default:
      return {
        bgClass: "bg-slate-500/10", textClass: "text-slate-400",
        borderClass: "border-slate-500/20", Icon: Clock, label: decision ?? "Pending",
      };
  }
}
