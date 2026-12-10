import { useEffect, useMemo, useState } from "react";
import { useAuth } from "./AuthGate.jsx";
import { supabase } from "./lib/supabase.js";
import { Wallet, LayoutDashboard, ArrowLeftRight, PiggyBank, ChartNoAxesCombined, Settings, Plus, Search, Bell, TrendingUp, TrendingDown, CircleDollarSign, Menu, X, ArrowUpRight, ArrowDownLeft, MoreHorizontal, CheckCheck, ChevronDown } from "lucide-react";

const navItems = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Transactions", icon: ArrowLeftRight },
  { label: "Income", icon: ArrowDownLeft },
  { label: "Budgets", icon: CircleDollarSign },
  { label: "Savings goals", icon: PiggyBank },
  { label: "Reports", icon: ChartNoAxesCombined },
  { label: "Settings", icon: Settings },
];

function AdPlaceholder({ placement }) {
  return <aside className="ad-placeholder" aria-label="Advertisement placement preview"><span className="ad-placeholder-label">ADVERTISEMENT</span><div><strong>Ad space preview</strong><p>This area is reserved for a future sponsored message. No live ads are being served yet.</p></div><span className="ad-placeholder-placement">{placement}</span></aside>;
}

const money = (amount, currency) => new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: new Intl.NumberFormat(undefined, { style: "currency", currency }).resolvedOptions().maximumFractionDigits }).format(amount);


export default function App() {
  const { user, configured } = useAuth();
  const [currency, setCurrency] = useState("USD");
  const [transactions, setTransactions] = useState([]);
  const [cloudLoading, setCloudLoading] = useState(Boolean(configured && user));
  const [cloudError, setCloudError] = useState("");
  const [saving, setSaving] = useState(false);
  const [hasAdFree, setHasAdFree] = useState(false);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [paymentNotice, setPaymentNotice] = useState("");
  const [active, setActive] = useState("Dashboard");
  const [incomeView, setIncomeView] = useState("monthly");
  const [incomeMonth, setIncomeMonth] = useState(new Date().toISOString().slice(0, 7));
  const [incomeYear, setIncomeYear] = useState(String(new Date().getFullYear()));
  const [showForm, setShowForm] = useState(false);
  const [editingTransactionId, setEditingTransactionId] = useState(null);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [reportStart, setReportStart] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10));
  const [reportEnd, setReportEnd] = useState(new Date().toISOString().slice(0, 10));
  const [showSavingsForm, setShowSavingsForm] = useState(false);
  const [savingsGoals, setSavingsGoals] = useState([]);
  const [savingForm, setSavingForm] = useState({ name: "", target: "", initial: "", date: "" });
  const [editingSavingsGoalId, setEditingSavingsGoalId] = useState(null);
  const [savingsActivity, setSavingsActivity] = useState(null);
  const [savingsActivityForm, setSavingsActivityForm] = useState({ amount: "", date: new Date().toISOString().slice(0, 10), note: "" });
  const [historyGoalId, setHistoryGoalId] = useState(null);
  const [budgets, setBudgets] = useState([]);
  const [budgetMonth, setBudgetMonth] = useState(new Date().toISOString().slice(0, 7));
  const [showBudgetForm, setShowBudgetForm] = useState(false);
  const [editingBudgetId, setEditingBudgetId] = useState(null);
  const [budgetForm, setBudgetForm] = useState({ category: "Food & groceries", amount: "" });
  const [mobileNav, setMobileNav] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationActionBusy, setNotificationActionBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState({ title: "", category: "Other", amount: "", type: "expense", date: new Date().toISOString().slice(0, 10) });

  // All financial records are loaded from Supabase under the authenticated user's RLS scope.
  useEffect(() => {
    let activeLoad = true;
    if (!configured || !user) {
      setTransactions([]);
      setSavingsGoals([]);
      setBudgets([]);
      setNotifications([]);
      setCloudLoading(false);
      return () => { activeLoad = false; };
    }
    async function loadAccountData() {
      setCloudLoading(true);
      setCloudError("");
      setTransactions([]);
      setSavingsGoals([]);
      setBudgets([]);
      setNotifications([]);
      try {
        const [txResult, goalResult, activityResult, budgetResult, settingsResult, notificationResult] = await Promise.all([
          supabase.from("transactions").select("*").order("date", { ascending: false }),
          supabase.from("savings_goals").select("*").order("created_at", { ascending: false }),
          supabase.from("savings_activities").select("*").order("date", { ascending: false }),
          supabase.from("budgets").select("*").order("month", { ascending: false }),
          supabase.from("user_settings").select("*").maybeSingle(),
          supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(30)
        ]);
        for (const result of [txResult, goalResult, activityResult, budgetResult, settingsResult, notificationResult]) {
          if (result.error) throw result.error;
        }
        if (!activeLoad) return;
        const activitiesByGoal = new Map();
        (activityResult.data || []).forEach(item => {
          if (!activitiesByGoal.has(item.goal_id)) activitiesByGoal.set(item.goal_id, []);
          activitiesByGoal.get(item.goal_id).push({ id: item.id, type: item.type, amount: Number(item.amount), date: item.date, note: item.note || "" });
        });
        setTransactions((txResult.data || []).map(item => ({
          id: item.id, title: item.title, category: item.category, date: item.date,
          amount: Number(item.amount), type: item.type
        })));
        setSavingsGoals((goalResult.data || []).map(item => ({
          id: item.id, name: item.name, target: Number(item.target), saved: Number(item.saved),
          date: item.target_date || "", history: activitiesByGoal.get(item.id) || []
        })));
        setBudgets((budgetResult.data || []).map(item => ({
          id: item.id, month: item.month, category: item.category, amount: Number(item.amount)
        })));
        setNotifications(notificationResult.data || []);
        if (settingsResult.data?.currency) setCurrency(settingsResult.data.currency);
        else {
          const { error: settingsError } = await supabase.from("user_settings").upsert({ user_id: user.id, currency: "USD" }, { onConflict: "user_id" });
          if (settingsError) throw settingsError;
        }
      } catch (error) {
        if (activeLoad) setCloudError(error.message || "Could not load your cloud data. Please refresh and try again.");
      } finally {
        if (activeLoad) setCloudLoading(false);
      }
    }
    loadAccountData();
    return () => { activeLoad = false; };
  }, [configured, user?.id]);

  useEffect(() => {
    if (!configured || !user) { setHasAdFree(false); return; }
    let alive = true;
    supabase.from("user_entitlements").select("is_active, product").eq("user_id", user.id).maybeSingle()
      .then(({ data, error }) => { if (!alive) return; if (error) setPaymentError("Unable to check your upgrade status."); else setHasAdFree(Boolean(data?.is_active && data?.product === "ad_free_lifetime")); });
    return () => { alive = false; };
  }, [configured, user?.id]);

  const startAdFreeCheckout = async () => {
    if (!user || paymentBusy || hasAdFree) return;
    setPaymentBusy(true); setPaymentError(""); setPaymentNotice("");
    try {
      const { data, error } = await supabase.functions.invoke("paypal-checkout", { body: { action: "create-order" } });
      if (error) throw error;
      if (!data?.approvalUrl) throw new Error(data?.error || "PayPal checkout could not be started.");
      window.location.assign(data.approvalUrl);
    } catch (error) {
      setPaymentError(error.message || "Unable to start PayPal checkout. Please try again.");
      setPaymentBusy(false);
    }
  };

  useEffect(() => {
    if (!configured || !user) return;
    const params = new URLSearchParams(window.location.search);
    const paymentState = params.get("paypal");
    const orderId = params.get("token");
    if (paymentState === "cancelled") {
      setPaymentNotice("Checkout was cancelled. No payment was captured.");
      window.history.replaceState({}, "", window.location.pathname);
      return;
    }
    if (paymentState !== "success" || !orderId) return;
    let alive = true;
    setPaymentBusy(true); setPaymentError(""); setPaymentNotice("Verifying your PayPal payment…");
    supabase.functions.invoke("paypal-checkout", { body: { action: "capture-order", orderId } })
      .then(async ({ data, error }) => {
        if (error) throw error;
        if (!data?.success) throw new Error(data?.error || "PayPal has not confirmed this payment.");
        const { data: entitlement, error: entitlementError } = await supabase.from("user_entitlements").select("is_active, product").eq("user_id", user.id).maybeSingle();
        if (entitlementError) throw entitlementError;
        if (!alive) return;
        setHasAdFree(Boolean(entitlement?.is_active && entitlement?.product === "ad_free_lifetime"));
        setPaymentNotice("Payment verified. Your lifetime Ad-Free upgrade is active on this account.");
        window.history.replaceState({}, "", window.location.pathname);
      })
      .catch(error => { if (alive) setPaymentError(error.message || "We couldn't verify the payment. Please contact support before trying again."); })
      .finally(() => { if (alive) setPaymentBusy(false); });
    return () => { alive = false; };
  }, [configured, user?.id]);

  useEffect(() => {
    if (!configured || !user || cloudLoading) return;
    supabase.from("user_settings").upsert({ user_id: user.id, currency }, { onConflict: "user_id" })
      .then(({ error }) => { if (error) setCloudError(error.message); });
  }, [currency, configured, user?.id, cloudLoading]);


  const totals = useMemo(() => transactions.reduce((a, t) => {
    a[t.type] += Number(t.amount); return a;
  }, { income: 0, expense: 0 }), [transactions]);
  const totalSaved = savingsGoals.reduce((sum, goal) => sum + Number(goal.saved || 0), 0);
  const savingsEntries = savingsGoals.flatMap(goal => (Array.isArray(goal.history) ? goal.history : []).map(entry => ({ ...entry, goalName: goal.name || "Savings goal" })));
  const sumSavingsActivity = (entries) => entries.reduce((acc, entry) => {
    const amount = Number(entry.amount) || 0;
    if (entry.type === "contribution") acc.contributions += amount;
    if (entry.type === "withdrawal") acc.withdrawals += amount;
    return acc;
  }, { contributions: 0, withdrawals: 0 });
  const monthTransactions = transactions.filter(t => String(t.date).slice(0, 7) === incomeMonth);
  const monthTotals = monthTransactions.reduce((acc, t) => { acc[t.type] += Number(t.amount) || 0; return acc; }, { income: 0, expense: 0 });
  const monthSavings = sumSavingsActivity(savingsEntries.filter(entry => String(entry.date || "").slice(0, 7) === incomeMonth));
  const monthNetSavings = monthSavings.contributions - monthSavings.withdrawals;
  const yearTransactions = transactions.filter(t => String(t.date).slice(0, 4) === incomeYear);
  const yearTotals = yearTransactions.reduce((acc, t) => { acc[t.type] += Number(t.amount) || 0; return acc; }, { income: 0, expense: 0 });
  const yearSavings = sumSavingsActivity(savingsEntries.filter(entry => String(entry.date || "").slice(0, 4) === incomeYear));
  const yearNetSavings = yearSavings.contributions - yearSavings.withdrawals;
  const incomeYearMonths = Array.from({ length: 12 }, (_, index) => {
    const key = incomeYear + "-" + String(index + 1).padStart(2, "0");
    const monthTx = yearTransactions.filter(t => String(t.date).slice(0, 7) === key);
    const totals = monthTx.reduce((acc, t) => { acc[t.type] += Number(t.amount) || 0; return acc; }, { income: 0, expense: 0 });
    const savings = sumSavingsActivity(savingsEntries.filter(entry => String(entry.date || "").slice(0, 7) === key));
    const netSavings = savings.contributions - savings.withdrawals;
    return { key, label: new Date(key + "-01T00:00:00").toLocaleDateString(undefined, { month: "long" }), ...totals, netSavings, remaining: totals.income - totals.expense - netSavings };
  });
  const balance = totals.income - totals.expense - totalSaved;
  const filtered = transactions.filter(t => t && (String(t.title ?? "") + " " + String(t.category ?? "")).toLowerCase().includes(query.trim().toLowerCase()));
  const reportTransactions = transactions.filter(t => t.date >= reportStart && t.date <= reportEnd);
  const reportTotals = reportTransactions.reduce((acc, t) => { acc[t.type] += Number(t.amount) || 0; return acc; }, { income: 0, expense: 0 });
  const reportCategories = Object.entries(reportTransactions.filter(t => t.type === "expense").reduce((acc, t) => { acc[t.category] = (acc[t.category] || 0) + Number(t.amount || 0); return acc; }, {})).sort((a, b) => b[1] - a[1]);
  const reportMonthly = Object.values(reportTransactions.reduce((acc, t) => {
    const key = String(t.date).slice(0, 7);
    if (!acc[key]) acc[key] = { key, income: 0, expense: 0 };
    acc[key][t.type] += Number(t.amount) || 0;
    return acc;
  }, {})).sort((a, b) => a.key.localeCompare(b.key));
  const exportReportCsv = () => {
    const rows = [["Date", "Description", "Category", "Type", "Amount"], ...reportTransactions.map(t => [t.date, t.title, t.category, t.type, t.amount])];
    const csv = rows.map(row => row.map(value => '"' + String(value ?? "").replace(/"/g, '""') + '"').join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a"); link.href = url; link.download = "cashypera-report-" + reportStart + "-to-" + reportEnd + ".csv"; link.click(); URL.revokeObjectURL(url);
  };
  const monthlyCashFlow = useMemo(() => {
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
      return { key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`, label: date.toLocaleDateString(undefined, { month: "short" }), income: 0, expense: 0 };
    });
    const byMonth = new Map(months.map(month => [month.key, month]));
    transactions.forEach(transaction => {
      const month = byMonth.get(String(transaction.date).slice(0, 7));
      if (month && (transaction.type === "income" || transaction.type === "expense")) month[transaction.type] += Number(transaction.amount) || 0;
    });
    return months;
  }, [transactions]);
  const monthlyBalanceTrend = monthlyCashFlow.map(month => {
    const today = new Date();
    const todayKey = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, "0"), String(today.getDate()).padStart(2, "0")].join("-");
    const monthDate = new Date(Number(month.key.slice(0, 4)), Number(month.key.slice(5, 7)), 0);
    const monthEnd = month.key === todayKey.slice(0, 7)
      ? todayKey
      : [monthDate.getFullYear(), String(monthDate.getMonth() + 1).padStart(2, "0"), String(monthDate.getDate()).padStart(2, "0")].join("-");
    const transactionTotals = transactions.filter(t => String(t.date) <= monthEnd).reduce((acc, t) => {
      acc[t.type] += Number(t.amount) || 0;
      return acc;
    }, { income: 0, expense: 0 });
    const historyToDate = sumSavingsActivity(savingsEntries.filter(entry => String(entry.date || "") <= monthEnd));
    const allHistory = sumSavingsActivity(savingsEntries);
    const untrackedOpeningSavings = totalSaved - (allHistory.contributions - allHistory.withdrawals);
    return transactionTotals.income - transactionTotals.expense - (historyToDate.contributions - historyToDate.withdrawals) - untrackedOpeningSavings;
  });
  const chartMax = Math.max(100, ...monthlyCashFlow.flatMap(month => [month.income, month.expense])) * 1.15;
  const compactMoney = value => new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(value);
  const renderSparkline = (values, className) => {
    const safeValues = values.length ? values : [0, 0, 0, 0, 0, 0];
    const min = Math.min(...safeValues);
    const max = Math.max(...safeValues);
    const range = max - min || 1;
    const points = safeValues.map((value, index) => {
      const x = safeValues.length === 1 ? 100 : index / (safeValues.length - 1) * 100;
      const y = 28 - ((value - min) / range) * 23;
      return x + "," + y;
    }).join(" ");
    return <svg className={"summary-sparkline " + className} viewBox="0 0 100 32" preserveAspectRatio="none" role="img" aria-label="Six-month trend"><polyline points={points} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>;
  };

  const budgetCategories = ["Food & groceries", "Bills & utilities", "Transport", "Shopping", "Health", "Entertainment", "Other"];
  const normalizeCategory = value => String(value || "").trim().toLocaleLowerCase();
  const budgetFormCategories = [...new Set([...budgetCategories, budgetForm.category].filter(Boolean))];
  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthBudgets = budgets.filter(b => b.month === budgetMonth);
  const budgetRows = monthBudgets.map(b => {
    const spent = transactions.filter(t => t.type === "expense" && normalizeCategory(t.category) === normalizeCategory(b.category) && String(t.date).slice(0, 7) === budgetMonth).reduce((sum, t) => sum + Number(t.amount || 0), 0);
    return { ...b, spent, remaining: Number(b.amount) - spent, percent: Number(b.amount) > 0 ? spent / Number(b.amount) * 100 : 0 };
  });
  const budgetTotals = budgetRows.reduce((acc, b) => ({ planned: acc.planned + Number(b.amount), spent: acc.spent + b.spent }), { planned: 0, spent: 0 });
  const unbudgetedExpenseTransactions = transactions.filter(t =>
    t.type === "expense" &&
    String(t.date).slice(0, 7) === budgetMonth &&
    !monthBudgets.some(b => normalizeCategory(b.category) === normalizeCategory(t.category))
  );
  const unbudgetedExpenseRows = Object.values(unbudgetedExpenseTransactions.reduce((acc, t) => {
    if (!acc[t.category]) acc[t.category] = { category: t.category, amount: 0, count: 0 };
    acc[t.category].amount += Number(t.amount) || 0;
    acc[t.category].count += 1;
    return acc;
  }, {})).sort((a, b) => b.amount - a.amount);
  const unbudgetedExpenseTotal = unbudgetedExpenseRows.reduce((sum, row) => sum + row.amount, 0);
  const selectedExpenseHasNoBudget = form.type === "expense" &&
    !budgets.some(b => b.month === String(form.date).slice(0, 7) && normalizeCategory(b.category) === normalizeCategory(form.category));
  const dashboardBudgetRows = budgets.filter(b => b.month === currentMonth);
  const dashboardBudgetPlanned = dashboardBudgetRows.reduce((sum, b) => sum + Number(b.amount), 0);
  const dashboardBudgetSpent = dashboardBudgetRows.reduce((sum, b) => sum + transactions.filter(t => t.type === "expense" && t.category === b.category && String(t.date).slice(0, 7) === currentMonth).reduce((n, t) => n + Number(t.amount || 0), 0), 0);
  const dashboardBudgetPercent = dashboardBudgetPlanned > 0 ? Math.min(100, dashboardBudgetSpent / dashboardBudgetPlanned * 100) : 0;
  const createBudgetThresholdNotifications = async (category, month) => {
    if (!user?.id || !category || !month) return;
    try {
      const { data: monthBudgetRows, error: budgetError } = await supabase
        .from("budgets").select("id,category,amount").eq("user_id", user.id).eq("month", month);
      if (budgetError) throw budgetError;
      const budget = (monthBudgetRows || []).find(item => normalizeCategory(item.category) === normalizeCategory(category));
      if (!budget || Number(budget.amount) <= 0) return;

      const [year, monthNumber] = month.split("-").map(Number);
      const nextMonthDate = new Date(Date.UTC(year, monthNumber, 1)).toISOString().slice(0, 10);
      const { data: expenseRows, error: expenseError } = await supabase
        .from("transactions").select("amount,category")
        .eq("user_id", user.id).eq("type", "expense")
        .gte("date", month + "-01").lt("date", nextMonthDate);
      if (expenseError) throw expenseError;
      const spent = (expenseRows || []).filter(item => normalizeCategory(item.category) === normalizeCategory(category))
        .reduce((sum, item) => sum + Number(item.amount || 0), 0);
      const limit = Number(budget.amount);
      const percent = limit > 0 ? spent / limit * 100 : 0;
      const monthLabel = new Date(month + "-01T00:00:00").toLocaleDateString(undefined, { month: "long", year: "numeric" });
      const categoryKey = normalizeCategory(category).replace(/[^a-z0-9]+/g, "-");
      const alerts = [];
      if (percent >= 80) alerts.push({
        threshold: "80",
        title: "Budget almost used",
        message: `${category} has reached ${Math.round(percent)}% of its ${monthLabel} budget. You've spent ${money(spent, currency)} of ${money(limit, currency)}.`,
        type: "warning"
      });
      if (percent > 100) alerts.push({
        threshold: "over",
        title: "Budget limit exceeded",
        message: `${category} is over its ${monthLabel} budget by ${money(spent - limit, currency)}. Total spending is ${money(spent, currency)} against a ${money(limit, currency)} limit.`,
        type: "error"
      });

      for (const alert of alerts) {
        const dedupeKey = `budget:${month}:${categoryKey}:${alert.threshold}`;
        const { data: existing, error: existingError } = await supabase.from("notifications")
          .select("id").eq("user_id", user.id).eq("dedupe_key", dedupeKey).maybeSingle();
        if (existingError) throw existingError;
        if (existing) continue;
        const { data: created, error: insertError } = await supabase.from("notifications").insert({
          user_id: user.id,
          title: alert.title,
          message: alert.message,
          type: alert.type,
          dedupe_key: dedupeKey,
          metadata: { category, month, spent, budget: limit, threshold: alert.threshold }
        }).select().single();
        if (insertError) {
          // A second tab may have created the same alert at nearly the same time.
          if (insertError.code === "23505") continue;
          throw insertError;
        }
        setNotifications(current => [created, ...current.filter(item => item.id !== created.id)].slice(0, 30));
      }
    } catch (error) {
      setCloudError(error.message || "Could not create a budget notification.");
    }
  };

  const createSavingsGoalCompletionNotification = async (goal) => {
    if (!user?.id || !goal?.id || Number(goal.target) <= 0 || Number(goal.saved || 0) < Number(goal.target)) return;
    try {
      const target = Number(goal.target);
      const dedupeKey = `savings-goal:${goal.id}:completed:${target}`;
      const { data: existing, error: existingError } = await supabase.from("notifications")
        .select("id").eq("user_id", user.id).eq("dedupe_key", dedupeKey).maybeSingle();
      if (existingError) throw existingError;
      if (existing) return;
      const { data: created, error: insertError } = await supabase.from("notifications").insert({
        user_id: user.id,
        title: "Savings goal completed!",
        message: `Congratulations! You've reached your ${goal.name || "savings"} goal with ${money(Number(goal.saved || 0), currency)} saved out of ${money(target, currency)}.`,
        type: "success",
        dedupe_key: dedupeKey,
        metadata: { goal_id: goal.id, goal_name: goal.name || "Savings goal", saved: Number(goal.saved || 0), target }
      }).select().single();
      if (insertError) {
        if (insertError.code === "23505") return;
        throw insertError;
      }
      setNotifications(current => [created, ...current.filter(item => item.id !== created.id)].slice(0, 30));
    } catch (error) {
      setCloudError(error.message || "Could not create a savings goal notification.");
    }
  };

  const saveBudget = (e) => {
    e.preventDefault();
    const category = budgetForm.category.trim();
    const duplicate = budgets.some(b => b.month === budgetMonth && normalizeCategory(b.category) === normalizeCategory(category) && b.id !== editingBudgetId);
    if (duplicate) { alert("A budget for this category already exists for the selected month. Edit the existing one instead."); return; }
    const save = async () => {
      setSaving(true); setCloudError("");
      try {
        let savedBudget;
        if (editingBudgetId) {
          const { data, error } = await supabase.from("budgets").update({ month: budgetMonth, category, amount: Number(budgetForm.amount) }).eq("id", editingBudgetId).select().single();
          if (error) throw error;
          savedBudget = data;
          setBudgets(current => current.map(b => b.id === editingBudgetId ? { id: data.id, month: data.month, category: data.category, amount: Number(data.amount) } : b));
        } else {
          const { data, error } = await supabase.from("budgets").insert({ user_id: user.id, month: budgetMonth, category, amount: Number(budgetForm.amount) }).select().single();
          if (error) throw error;
          savedBudget = data;
          setBudgets(current => [...current, { id: data.id, month: data.month, category: data.category, amount: Number(data.amount) }]);
        }
        await createBudgetThresholdNotifications(savedBudget.category, savedBudget.month);
        setBudgetForm({ category: "Food & groceries", amount: "" });
        setEditingBudgetId(null); setShowBudgetForm(false);
      } catch (error) { setCloudError(error.message); }
      finally { setSaving(false); }
    };
    save();
  };
  const editBudget = (budget) => {
    setBudgetForm({ category: budget.category, amount: String(budget.amount) });
    setEditingBudgetId(budget.id);
    setShowBudgetForm(true);
  };
  const deleteBudget = async (id) => {
    if (!window.confirm("Delete this budget?")) return;
    const { error } = await supabase.from("budgets").delete().eq("id", id);
    if (error) { setCloudError(error.message); return; }
    setBudgets(current => current.filter(b => b.id !== id));
  };
  const openEditSavingsGoal = (goal) => {
    setSavingForm({ name: goal.name || "", target: String(goal.target ?? ""), initial: "", date: goal.date || "" });
    setEditingSavingsGoalId(goal.id);
    setShowSavingsForm(true);
  };
  const saveSavingsGoal = async (e) => {
    e.preventDefault();
    const name = savingForm.name.trim(), target = Number(savingForm.target);
    if (!name || !Number.isFinite(target) || target <= 0) return;
    setSaving(true); setCloudError("");
    try {
      if (editingSavingsGoalId !== null) {
        const { data, error } = await supabase.from("savings_goals").update({ name, target, target_date: savingForm.date || null }).eq("id", editingSavingsGoalId).select().single();
        if (error) throw error;
        const updatedGoal = { ...savingsGoals.find(goal => goal.id === data.id), name: data.name, target: Number(data.target), date: data.target_date || "" };
        setSavingsGoals(current => current.map(goal => goal.id === data.id ? updatedGoal : goal));
        await createSavingsGoalCompletionNotification(updatedGoal);
      } else {
        const initial = Number(savingForm.initial || 0);
        const { data, error } = await supabase.from("savings_goals").insert({ user_id: user.id, name, target, saved: initial, target_date: savingForm.date || null }).select().single();
        if (error) throw error;
        const goal = { id: data.id, name: data.name, target: Number(data.target), saved: Number(data.saved), date: data.target_date || "", history: [] };
        if (initial > 0) {
          const { data: activity, error: activityError } = await supabase.from("savings_activities").insert({ user_id: user.id, goal_id: data.id, type: "contribution", amount: initial, date: new Date().toISOString().slice(0,10), note: "Initial savings" }).select().single();
          if (activityError) { await supabase.from("savings_goals").delete().eq("id", data.id); throw activityError; }
          goal.history = [{ id: activity.id, type: activity.type, amount: Number(activity.amount), date: activity.date, note: activity.note || "" }];
        }
        setSavingsGoals(current => [goal, ...current]);
        await createSavingsGoalCompletionNotification(goal);
      }
      setSavingForm({ name: "", target: "", initial: "", date: "" }); setEditingSavingsGoalId(null); setShowSavingsForm(false);
    } catch (error) { setCloudError(error.message); }
    finally { setSaving(false); }
  };
  const openSavingsActivity = (goal, type) => {
    setSavingsActivity({ goalId: goal.id, type });
    setSavingsActivityForm({ amount: "", date: new Date().toISOString().slice(0, 10), note: "" });
  };
  const openEditSavingsActivity = (goal, entry) => {
    setSavingsActivity({ goalId: goal.id, type: entry.type, entryId: entry.id });
    setSavingsActivityForm({ amount: String(entry.amount), date: entry.date || new Date().toISOString().slice(0, 10), note: entry.note || "" });
  };
  const saveSavingsActivity = async (e) => {
    e.preventDefault();
    const amount = Number(savingsActivityForm.amount);
    const goal = savingsGoals.find(item => item.id === savingsActivity.goalId);
    if (!goal || !Number.isFinite(amount) || amount <= 0) return;
    const history = Array.isArray(goal.history) ? goal.history : [];
    const editingEntry = savingsActivity.entryId !== undefined ? history.find(entry => entry.id === savingsActivity.entryId) : null;
    let nextSaved = Number(goal.saved || 0);
    if (editingEntry) {
      const difference = amount - Number(editingEntry.amount || 0);
      nextSaved += editingEntry.type === "contribution" ? difference : -difference;
      if (nextSaved < -0.0000001) {
        window.alert("This edit would make the goal balance negative. Reduce the withdrawal amount or add savings first.");
        return;
      }
    } else {
      if (savingsActivity.type === "withdrawal" && amount > nextSaved) {
        window.alert("Withdrawal cannot be greater than the amount currently saved.");
        return;
      }
      nextSaved += savingsActivity.type === "contribution" ? amount : -amount;
    }
    setSaving(true); setCloudError("");
    try {
      const entryPayload = { type: savingsActivity.type, amount, date: savingsActivityForm.date, note: savingsActivityForm.note.trim() };
      let entry;
      if (editingEntry) {
        const { data, error } = await supabase.from("savings_activities").update(entryPayload).eq("id", editingEntry.id).select().single();
        if (error) throw error;
        entry = { id: data.id, type: data.type, amount: Number(data.amount), date: data.date, note: data.note || "" };
      } else {
        const { data, error } = await supabase.from("savings_activities").insert({ ...entryPayload, user_id: user.id, goal_id: goal.id }).select().single();
        if (error) throw error;
        entry = { id: data.id, type: data.type, amount: Number(data.amount), date: data.date, note: data.note || "" };
      }
      const { error: goalError } = await supabase.from("savings_goals").update({ saved: Math.max(0, nextSaved) }).eq("id", goal.id);
      if (goalError) throw goalError;
      const updatedGoal = { ...goal, saved: Math.max(0, nextSaved) };
      setSavingsGoals(current => current.map(item => item.id === goal.id ? {
        ...item, saved: Math.max(0, nextSaved),
        history: editingEntry ? history.map(oldEntry => oldEntry.id === editingEntry.id ? entry : oldEntry) : [...history, entry]
      } : item));
      await createSavingsGoalCompletionNotification(updatedGoal);
      setSavingsActivity(null);
      setSavingsActivityForm({ amount: "", date: new Date().toISOString().slice(0, 10), note: "" });
    } catch (error) { setCloudError(error.message); }
    finally { setSaving(false); }
  };
  const deleteSavingsActivity = async (goal, entry) => {
    if (!window.confirm("Delete this savings activity? The goal balance will be adjusted automatically.")) return;
    const adjustedSaved = Number(goal.saved || 0) + (entry.type === "contribution" ? -Number(entry.amount || 0) : Number(entry.amount || 0));
    const { error: activityError } = await supabase.from("savings_activities").delete().eq("id", entry.id);
    if (activityError) { setCloudError(activityError.message); return; }
    const { error: goalError } = await supabase.from("savings_goals").update({ saved: Math.max(0, adjustedSaved) }).eq("id", goal.id);
    if (goalError) { setCloudError(goalError.message); return; }
    setSavingsGoals(current => current.map(item => item.id === goal.id ? { ...item, saved: Math.max(0, adjustedSaved), history: item.history.filter(oldEntry => oldEntry.id !== entry.id) } : item));
  };
  const resetAllData = async () => {
    const confirmed = window.confirm("Permanently delete all transactions, savings goals, savings activities, budgets, and notifications from your account? This action cannot be undone.");
    if (!confirmed) return;
    setSaving(true); setCloudError("");
    try {
      for (const table of ["notifications", "savings_activities", "savings_goals", "transactions", "budgets"]) {
        const { error } = await supabase.from(table).delete().eq("user_id", user.id);
        if (error) throw error;
      }
      setTransactions([]); setSavingsGoals([]); setBudgets([]); setNotifications([]);
    setBudgetMonth(new Date().toISOString().slice(0, 7));
    setQuery("");
    setActive("Dashboard");
    setShowForm(false);
    setShowSavingsForm(false);
    setShowBudgetForm(false);
    setEditingBudgetId(null);
    setForm({ title: "", category: "Other", amount: "", type: "expense", date: new Date().toISOString().slice(0, 10) });
    setSavingForm({ name: "", target: "", initial: "", date: "" });
    setBudgetForm({ category: "Food & groceries", amount: "" });
    } catch (error) { setCloudError(error.message); }
    finally { setSaving(false); }
  };
  const unreadNotificationCount = notifications.filter(item => !item.read_at).length;
  const markNotificationRead = async (notification) => {
    if (notification.read_at || !user?.id) return;
    setNotificationActionBusy(true);
    try {
      const readAt = new Date().toISOString();
      const { data, error } = await supabase.from("notifications").update({ read_at: readAt })
        .eq("id", notification.id).eq("user_id", user.id).select().single();
      if (error) throw error;
      setNotifications(current => current.map(item => item.id === data.id ? data : item));
    } catch (error) {
      setCloudError(error.message || "Could not update this notification.");
    } finally {
      setNotificationActionBusy(false);
    }
  };
  const markAllNotificationsRead = async () => {
    if (!user?.id || unreadNotificationCount === 0) return;
    setNotificationActionBusy(true);
    try {
      const readAt = new Date().toISOString();
      const { error } = await supabase.from("notifications").update({ read_at: readAt })
        .eq("user_id", user.id).is("read_at", null);
      if (error) throw error;
      setNotifications(current => current.map(item => item.read_at ? item : { ...item, read_at: readAt }));
    } catch (error) {
      setCloudError(error.message || "Could not mark notifications as read.");
    } finally {
      setNotificationActionBusy(false);
    }
  };

  const openEditTransaction = (transaction) => {
    setForm({ title: transaction.title || "", category: transaction.category || "Other", amount: String(transaction.amount ?? ""), type: transaction.type || "expense", date: transaction.date || new Date().toISOString().slice(0, 10) });
    setEditingTransactionId(transaction.id);
    setShowForm(true);
  };
  const closeTransactionForm = () => {
    setShowForm(false);
    setEditingTransactionId(null);
    setForm({ title: "", category: "Other", amount: "", type: "expense", date: new Date().toISOString().slice(0, 10) });
  };
  const deleteTransaction = async (id) => {
    if (!window.confirm("Delete this transaction? This will update your balance, budgets, and reports.")) return;
    const { error } = await supabase.from("transactions").delete().eq("id", id);
    if (error) { setCloudError(error.message); return; }
    setTransactions(current => current.filter(transaction => transaction.id !== id));
  };
  const save = async (e) => {
    e.preventDefault();
    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) return;
    setSaving(true); setCloudError("");
    try {
      const payload = { title: form.title.trim(), category: form.category, amount, type: form.type, date: form.date };
      if (editingTransactionId !== null) {
        const { data, error } = await supabase.from("transactions").update(payload).eq("id", editingTransactionId).select().single();
        if (error) throw error;
        setTransactions(current => current.map(transaction => transaction.id === data.id ? { ...payload, id: data.id } : transaction));
      } else {
        const { data, error } = await supabase.from("transactions").insert({ ...payload, user_id: user.id }).select().single();
        if (error) throw error;
        setTransactions(current => [{ ...payload, id: data.id }, ...current]);
      }
      if (payload.type === "expense") await createBudgetThresholdNotifications(payload.category, String(payload.date).slice(0, 7));
      closeTransactionForm();
    } catch (error) { setCloudError(error.message); }
    finally { setSaving(false); }
  };

  if (cloudLoading) return <main className="auth-screen"><div className="auth-loading">Loading your private CashyPera data...</div></main>;
  if (cloudError && !transactions.length && !savingsGoals.length && !budgets.length) return <main className="auth-screen"><section className="auth-card"><h1>We couldn't load your account data</h1><p className="auth-message error">{cloudError}</p><button className="primary-button" onClick={() => window.location.reload()}>Try again</button></section></main>;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
      <div className="brand"><div className="brand-mark"><Wallet size={22}/></div><div><strong>CashyPera</strong><small>by Kris Creatives</small></div><button className="mobile-close" onClick={() => setMobileNav(false)}><X/></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{navItems.map(item => <button key={item.label} className={active === item.label ? "nav-item active" : "nav-item"} onClick={() => {setActive(item.label);setMobileNav(false);}}><item.icon size={18}/><span>{item.label}</span>{item.label === "Transactions" && <span className="nav-count">{transactions.length}</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="upgrade-card"><div className="upgrade-icon">✦</div><strong>{hasAdFree ? "Ad-Free is active" : "Make room for more"}</strong><p>{hasAdFree ? "Your lifetime upgrade is linked to this account." : "Lifetime Ad-Free access · one-time $2 USD payment."}</p><button disabled={hasAdFree || paymentBusy} onClick={startAdFreeCheckout}>{hasAdFree ? "Upgrade active" : paymentBusy ? "Please wait…" : "Upgrade for $2"} <ArrowUpRight size={14}/></button>{paymentError && <small role="alert">{paymentError}</small>}{paymentNotice && <small role="status">{paymentNotice}</small>}</div><div className="profile"><div className="avatar">KC</div><div><strong>Kris Creatives</strong><small>Personal workspace</small></div><MoreHorizontal size={19}/></div></div>
    </aside>
    {mobileNav && <button className="scrim" aria-label="Close menu" onClick={() => setMobileNav(false)}/>}
    <main className="main-content">
      <header className="topbar"><div className="topbar-left"><button className="mobile-menu" onClick={() => setMobileNav(true)}><Menu/></button><div><span className="eyebrow">YOUR MONEY, MADE CLEAR</span><h1>{active}</h1></div></div><div className="top-actions"><div className="notification-center">
        <button className="icon-button notification-trigger" type="button" aria-label={`Notifications, ${unreadNotificationCount} unread`} aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen(open => !open)}>
          <Bell size={18}/>{unreadNotificationCount > 0 && <span className="notification-count">{unreadNotificationCount > 99 ? "99+" : unreadNotificationCount}</span>}
        </button>
        {notificationsOpen && <section className="notification-popover" aria-label="Notification center">
          <div className="notification-popover-heading">
            <div><strong>Notifications</strong><span>{unreadNotificationCount ? `${unreadNotificationCount} unread` : "You're all caught up"}</span></div>
            <button type="button" className="notification-mark-all" onClick={markAllNotificationsRead} disabled={notificationActionBusy || unreadNotificationCount === 0}><CheckCheck size={14}/> Mark all read</button>
          </div>
          <div className="notification-list">
            {notifications.length === 0 ? <div className="notification-empty"><Bell size={22}/><strong>No notifications yet</strong><span>Updates about your budgets and savings will appear here.</span></div> : notifications.map(item => <button type="button" key={item.id} className={`notification-item ${item.read_at ? "read" : "unread"}`} onClick={() => markNotificationRead(item)} disabled={notificationActionBusy}>
              <span className={`notification-type-dot ${item.type || "info"}`}/>
              <span className="notification-item-copy"><strong>{item.title}</strong><span>{item.message}</span><small>{item.created_at ? new Date(item.created_at).toLocaleString() : "Recently"}</small></span>
              {!item.read_at && <i className="notification-unread-dot"/>}
            </button>)}
          </div>
          <div className="notification-popover-footer">Showing your 30 most recent notifications</div>
        </section>}
      </div><div className="avatar top-avatar">KC</div></div></header>
      {cloudError && <div role="alert" className="auth-message error" style={{margin:"12px 24px"}}>{cloudError}</div>}

      <section className="welcome-row"><div><p className="muted">{active === "Dashboard" ? "Here's what's happening with your money." : active === "Transactions" ? "Review and manage your income and expenses." : active === "Income" ? "Track your monthly earnings and yearly financial picture." : active === "Reports" ? "Understand your cash flow and spending patterns." : "Manage your money with clarity."}</p></div>{active === "Transactions" && <div className="add-menu-wrap"><button className="primary-button" onClick={() => setShowAddMenu(!showAddMenu)}><Plus size={17}/> Add <ChevronDown size={14}/></button>{showAddMenu && <div className="add-menu"><button onClick={() => {setEditingTransactionId(null);setForm({ title: "", category: "Other", amount: "", type: "expense", date: new Date().toISOString().slice(0, 10) });setShowForm(true);setShowAddMenu(false);}}><ArrowLeftRight size={16}/> Transaction</button><button onClick={() => {setShowBudgetForm(true);setEditingBudgetId(null);setBudgetForm({category:budgetCategories[0],amount:""});setShowAddMenu(false);}}><CircleDollarSign size={16}/> Budget</button><button onClick={() => {setShowSavingsForm(true);setShowAddMenu(false);}}><PiggyBank size={16}/> Savings goal</button></div>}</div>}</section>
      {active === "Dashboard" ? <>
        <section className="summary-grid">
          <article className="summary-card balance-card"><div className="card-top"><span>Total balance</span><span className="card-icon navy"><Wallet size={18}/></span></div><strong>{money(balance, currency)}</strong>{renderSparkline(monthlyBalanceTrend, "sparkline-balance")}<div className="card-foot"><span className="positive"><TrendingUp size={14}/> Balance trend</span><span className="subtle">Last 6 months</span></div></article>
          <article className="summary-card"><div className="card-top"><span>Total income</span><span className="card-icon green"><ArrowDownLeft size={18}/></span></div><strong>{money(totals.income, currency)}</strong>{renderSparkline(monthlyCashFlow.map(month => month.income), "sparkline-income")}<div className="card-foot"><span className="positive"><TrendingUp size={14}/> Money in</span><span className="subtle">Last 6 months</span></div></article>
          <article className="summary-card"><div className="card-top"><span>Total expenses</span><span className="card-icon coral"><ArrowUpRight size={18}/></span></div><strong>{money(totals.expense, currency)}</strong>{renderSparkline(monthlyCashFlow.map(month => month.expense), "sparkline-expense")}<div className="card-foot"><span className="negative"><TrendingDown size={14}/> Money out</span><span className="subtle">Last 6 months</span></div></article>
        </section>
        {!hasAdFree && <AdPlaceholder placement="Dashboard" />}
        <section className="content-grid"><section className="panel cashflow-panel">
          <div className="panel-heading"><div><h2>Income vs. expenses</h2><p>Your monthly cash flow over the last 6 months</p></div><span className="soft-pill">6-month view</span></div>
          <div className="chart-legend"><span><i className="dot income-dot"/>Income</span><span><i className="dot expense-dot"/>Expenses</span></div>
          <div className="cashflow-chart">
            <svg viewBox="0 0 720 220" role="img" aria-label="Bar chart comparing monthly income and expenses for the last six months">
              {[0, 1, 2, 3].map(step => {
                const y = 170 - step * 50;
                const value = chartMax * step / 3;
                return <g key={step}><line x1="48" y1={y} x2="705" y2={y} className="chart-gridline"/><text x="39" y={y + 4} textAnchor="end" className="chart-axis-label">{compactMoney(value)}</text></g>;
              })}
              {monthlyCashFlow.map((month, index) => {
                const center = 101 + index * 109;
                const incomeHeight = month.income / chartMax * 150;
                const expenseHeight = month.expense / chartMax * 150;
                return <g key={month.key}>
                  <rect x={center - 25} y={170 - incomeHeight} width="21" height={incomeHeight} rx="5" className="chart-income-bar"><title>{month.label}: income {money(month.income, currency)}</title></rect>
                  <rect x={center + 4} y={170 - expenseHeight} width="21" height={expenseHeight} rx="5" className="chart-expense-bar"><title>{month.label}: expenses {money(month.expense, currency)}</title></rect>
                  <text x={center} y="198" textAnchor="middle" className="chart-month-label">{month.label}</text>
                </g>;
              })}
            </svg>
          </div>
          <p className="chart-footnote">Based on transactions saved in this browser. Add transactions to build your monthly picture.</p>
        </section>
        <article className="panel budget-panel"><div className="panel-heading"><div><h2>Monthly budget</h2><p>Based on this month's category limits</p></div><span className="soft-pill">This month</span></div>{dashboardBudgetPlanned > 0 ? <><div className="budget-doughnut-wrap"><div className="budget-doughnut"><svg viewBox="0 0 120 120" role="img" aria-label="Monthly budget spent versus remaining"><circle cx="60" cy="60" r="44" className="budget-doughnut-track"/><circle cx="60" cy="60" r="44" className={"budget-doughnut-value " + (dashboardBudgetPercent >= 100 ? "over" : dashboardBudgetPercent >= 80 ? "warning" : "")} style={{strokeDasharray: (Math.min(100, dashboardBudgetPercent) / 100 * 276.46) + " 276.46"}}/></svg><div className="budget-doughnut-center"><strong>{dashboardBudgetPercent.toFixed(0)}%</strong><span>used</span></div></div><div className="budget-doughnut-details"><span><i className="dot coral-dot"/>Spent</span><strong>{money(dashboardBudgetSpent, currency)}</strong><span><i className="dot remaining-dot"/>Remaining</span><strong>{money(Math.max(0, dashboardBudgetPlanned-dashboardBudgetSpent), currency)}</strong><small>of {money(dashboardBudgetPlanned, currency)} planned</small></div></div><div className="budget-note"><PiggyBank size={18}/><span>{dashboardBudgetSpent > dashboardBudgetPlanned ? <><strong>{money(dashboardBudgetSpent-dashboardBudgetPlanned,currency)}</strong> over your monthly plan.</> : <>You have <strong>{money(dashboardBudgetPlanned-dashboardBudgetSpent,currency)}</strong> left in your monthly plan.</>}</span></div></> : <div className="budget-empty-note">No category budgets set for this month yet.</div>}<button className="outline-button" onClick={() => setActive("Budgets")}>Manage budgets <ArrowUpRight size={14}/></button></article></section>
        <section className="panel dashboard-savings-panel"><div className="panel-heading"><div><h2>Savings goals</h2><p>Track your progress toward the things that matter.</p></div><button className="text-button" onClick={() => setActive("Savings goals")}>View all <ArrowUpRight size={14}/></button></div>{savingsGoals.length ? <><div className="dashboard-savings-total"><span>Total saved across goals</span><strong>{money(totalSaved,currency)}</strong></div><div className="dashboard-goals-list">{savingsGoals.slice(0,4).map(goal => { const progress = Math.min(100, goal.target > 0 ? Number(goal.saved || 0) / Number(goal.target) * 100 : 0); return <div className="dashboard-goal-row" key={goal.id}><div className="dashboard-goal-heading"><strong>{goal.name}</strong><span>{money(goal.saved || 0,currency)} of {money(goal.target,currency)}</span></div><div className="progress-track"><div className="progress-fill savings-progress" style={{width: progress + "%"}}/></div><div className="dashboard-goal-foot"><span>{progress.toFixed(0)}% saved</span><span>{money(Math.max(0,Number(goal.target)-Number(goal.saved || 0)),currency)} to go</span></div></div>; })}</div></> : <div className="budget-empty-note">No savings goals yet. Create one to start tracking your progress.</div>}<button className="outline-button" onClick={() => setShowSavingsForm(true)}><Plus size={14}/> New savings goal</button></section>
        <section className="panel recent-transactions-panel"><div className="panel-heading"><div><h2>Recent transactions</h2><p>Your latest money movements</p></div><button className="text-button" onClick={() => setActive("Transactions")}>View all <ArrowUpRight size={14}/></button></div><div className="transaction-list">{transactions.slice(0,5).map(t => <div className="transaction-row" key={t.id}><div className={t.type === "income" ? "transaction-icon income-bg" : "transaction-icon expense-bg"}>{t.type === "income" ? <ArrowDownLeft size={17}/> : <ArrowUpRight size={17}/>}</div><div className="transaction-info"><strong>{t.title}</strong><span>{t.category} · {new Date(t.date + "T00:00:00").toLocaleDateString()}</span></div><strong className={t.type === "income" ? "amount-in" : "amount-out"}>{t.type === "income" ? "+" : "−"}{money(t.amount, currency)}</strong></div>)}</div></section>
        <section className="panel insight-panel"><div className="insight-icon"><ChartNoAxesCombined size={19}/></div><div><strong>Your financial picture is taking shape</strong><p>Add your real transactions to see useful spending insights and reports here.</p></div><span className="insight-tag">A fresh start</span></section>
      </> : active === "Income" ? <section className="income-page">
        <div className="income-page-intro"><div><h2>Your income overview</h2><p>See how much money comes in, alongside expenses and savings activity.</p></div><div className="income-view-toggle"><button className={incomeView === "monthly" ? "selected" : ""} onClick={() => setIncomeView("monthly")}>Monthly</button><button className={incomeView === "yearly" ? "selected" : ""} onClick={() => setIncomeView("yearly")}>Yearly</button></div></div>
        {incomeView === "monthly" ? <>
          <div className="income-period-control"><label>Select month<input type="month" value={incomeMonth} onChange={e => setIncomeMonth(e.target.value)}/></label></div>
          <div className="income-summary-grid">
            <article className="summary-card"><div className="card-top"><span>Income received</span><span className="card-icon green"><ArrowDownLeft size={18}/></span></div><strong className="report-income">{money(monthTotals.income,currency)}</strong><div className="card-foot"><span className="positive">Money in</span><span className="subtle">{monthTransactions.filter(t => t.type === "income").length} income records</span></div></article>
            <article className="summary-card"><div className="card-top"><span>Expenses</span><span className="card-icon coral"><ArrowUpRight size={18}/></span></div><strong className="report-expense">{money(monthTotals.expense,currency)}</strong><div className="card-foot"><span className="negative">Money out</span><span className="subtle">{monthTransactions.filter(t => t.type === "expense").length} expense records</span></div></article>
            <article className="summary-card"><div className="card-top"><span>Net savings added</span><span className="card-icon navy"><PiggyBank size={18}/></span></div><strong>{money(monthNetSavings,currency)}</strong><div className="card-foot"><span className="subtle">Contributions − withdrawals</span><span className="subtle">Savings activity</span></div></article>
            <article className="summary-card"><div className="card-top"><span>Remaining cash flow</span><span className="card-icon navy"><Wallet size={18}/></span></div><strong>{money(monthTotals.income-monthTotals.expense-monthNetSavings,currency)}</strong><div className="card-foot"><span className="subtle">Income − expenses − net savings</span></div></article>
          </div>
          <div className="panel income-transactions-panel"><div className="panel-heading"><div><h2>Income transactions</h2><p>{monthTransactions.filter(t => t.type === "income").length} income records for {new Date(incomeMonth + "-01T00:00:00").toLocaleDateString(undefined,{month:"long",year:"numeric"})}</p></div><button className="primary-button small" onClick={() => {setForm({ title: "", category: "Salary", amount: "", type: "income", date: incomeMonth === new Date().toISOString().slice(0, 7) ? new Date().toISOString().slice(0, 10) : incomeMonth + "-01" });setEditingTransactionId(null);setShowForm(true);}}><Plus size={14}/> Add income</button></div>
            {monthTransactions.filter(t => t.type === "income").length ? monthTransactions.filter(t => t.type === "income").slice().sort((a,b) => b.date.localeCompare(a.date)).map(t => <div className="transaction-row" key={t.id}><div className="transaction-icon income-bg"><ArrowDownLeft size={17}/></div><div className="transaction-info"><strong>{t.title}</strong><span>{t.category} · {new Date(t.date + "T00:00:00").toLocaleDateString()}</span></div><div className="transaction-row-actions"><strong className="amount-in">+{money(t.amount,currency)}</strong><button type="button" className="text-button" onClick={() => openEditTransaction(t)}>Edit</button><button type="button" className="text-button delete-transaction-button" onClick={() => deleteTransaction(t.id)}>Delete</button></div></div>) : <p className="empty-state">No income recorded for this month. Add an income transaction to get started.</p>}
          </div>
          <div className="panel income-savings-panel"><div className="panel-heading"><div><h2>Savings activity this month</h2><p>Contributions and withdrawals recorded in your savings goals.</p></div></div><div className="income-savings-breakdown"><span>Contributions <strong className="amount-in">+{money(monthSavings.contributions,currency)}</strong></span><span>Withdrawals <strong className="amount-out">−{money(monthSavings.withdrawals,currency)}</strong></span></div><p className="privacy-note">Savings activity is counted from dated entries in your savings goal history. It is separate from income transactions.</p></div>
        </> : <>
          <div className="income-period-control"><label>Choose year<input type="number" min="2000" max="2100" value={incomeYear} onChange={e => setIncomeYear(e.target.value)} /></label></div>
          <div className="income-summary-grid">
            <article className="summary-card"><div className="card-top"><span>Total income</span><span className="card-icon green"><ArrowDownLeft size={18}/></span></div><strong className="report-income">{money(yearTotals.income,currency)}</strong><div className="card-foot"><span className="positive">Money received</span><span className="subtle">{incomeYear}</span></div></article>
            <article className="summary-card"><div className="card-top"><span>Total expenses</span><span className="card-icon coral"><ArrowUpRight size={18}/></span></div><strong className="report-expense">{money(yearTotals.expense,currency)}</strong><div className="card-foot"><span className="negative">Money spent</span><span className="subtle">{incomeYear}</span></div></article>
            <article className="summary-card"><div className="card-top"><span>Net savings added</span><span className="card-icon navy"><PiggyBank size={18}/></span></div><strong>{money(yearNetSavings,currency)}</strong><div className="card-foot"><span className="subtle">Contributions − withdrawals</span></div></article>
            <article className="summary-card"><div className="card-top"><span>Remaining cash flow</span><span className="card-icon navy"><Wallet size={18}/></span></div><strong>{money(yearTotals.income-yearTotals.expense-yearNetSavings,currency)}</strong><div className="card-foot"><span className="subtle">Income − expenses − net savings</span></div></article>
          </div>
          <div className="panel income-year-chart-panel"><div className="panel-heading"><div><h2>{incomeYear} at a glance</h2><p>Monthly income compared with expenses.</p></div><span className="soft-pill">12-month view</span></div><div className="chart-legend"><span><i className="dot income-dot"/>Income</span><span><i className="dot expense-dot"/>Expenses</span></div><div className="yearly-bars-chart"><svg viewBox="0 0 720 205" role="img" aria-label={"Monthly income and expense comparison for " + incomeYear}>{incomeYearMonths.map((month, index) => { const max = Math.max(1, ...incomeYearMonths.flatMap(item => [item.income, item.expense])) * 1.12; const center = 42 + index * 57.5; const incomeHeight = month.income / max * 130; const expenseHeight = month.expense / max * 130; return <g key={month.key}><rect x={center} y={155-incomeHeight} width="17" height={incomeHeight} rx="4" className="chart-income-bar"><title>{month.label}: income {money(month.income,currency)}</title></rect><rect x={center+20} y={155-expenseHeight} width="17" height={expenseHeight} rx="4" className="chart-expense-bar"><title>{month.label}: expenses {money(month.expense,currency)}</title></rect><text x={center+18} y="178" textAnchor="middle" className="chart-month-label">{month.label.slice(0,3)}</text></g>; })}<line x1="25" y1="155" x2="710" y2="155" className="chart-gridline"/></svg></div></div><div className="panel income-year-table"><div className="panel-heading"><div><h2>{incomeYear} monthly overview</h2><p>Income, expenses, net savings activity, and remaining cash flow.</p></div></div><div className="income-year-header"><strong>Month</strong><strong>Income</strong><strong>Expenses</strong><strong>Net savings</strong><strong>Remaining</strong></div>
            {incomeYearMonths.map(month => <div className="income-year-row" key={month.key}><strong>{month.label}</strong><span className="report-income">{money(month.income,currency)}</span><span className="report-expense">{money(month.expense,currency)}</span><span>{money(month.netSavings,currency)}</span><b>{money(month.remaining,currency)}</b></div>)}
          </div>
          <div className="panel income-savings-panel"><div className="panel-heading"><div><h2>Current savings balance</h2><p>What is currently saved across all your goals, regardless of year.</p></div><strong>{money(totalSaved,currency)}</strong></div><p className="privacy-note">Yearly net savings is calculated from contribution and withdrawal history dated within {incomeYear}. Older savings goals without dated activity history are not included in yearly savings activity.</p></div>
        </>}
      </section> : active === "Reports" ? <section className="reports-page"><div className="report-controls"><div><h2>Financial reports</h2><p>Analyze income, expenses, and category spending for a selected period.</p></div><div className="report-filters"><label>From<input type="date" value={reportStart} onChange={e => setReportStart(e.target.value)}/></label><label>To<input type="date" min={reportStart} value={reportEnd} onChange={e => setReportEnd(e.target.value)}/></label><button className="outline-button" onClick={exportReportCsv}>Export CSV</button></div></div><div className="report-summary-grid"><article className="summary-card"><span>Income</span><strong className="report-income">{money(reportTotals.income,currency)}</strong></article><article className="summary-card"><span>Expenses</span><strong className="report-expense">{money(reportTotals.expense,currency)}</strong></article><article className="summary-card"><span>Net cash flow</span><strong>{money(reportTotals.income-reportTotals.expense,currency)}</strong></article></div>{!hasAdFree && <AdPlaceholder placement="Reports" />}<div className="panel report-monthly-panel"><div className="panel-heading"><div><h2>Monthly comparison</h2><p>Compare money coming in and going out each month</p></div></div>{reportMonthly.length ? reportMonthly.map(month => <div className="report-month-row" key={month.key}><strong>{new Date(month.key + "-01T00:00:00").toLocaleDateString(undefined,{month:"long",year:"numeric"})}</strong><span className="report-income">+{money(month.income,currency)}</span><span className="report-expense">−{money(month.expense,currency)}</span><b>{money(month.income-month.expense,currency)}</b></div>) : <p className="empty-state">No monthly activity in this date range.</p>}</div><div className="panel report-category-panel"><div className="panel-heading"><div><h2>Expenses by category</h2><p>Where your money went during this period</p></div></div>{reportCategories.length ? reportCategories.map(([category, amount]) => <div className="report-category-row" key={category}><span>{category}</span><div className="report-category-track"><div style={{width: (reportTotals.expense ? amount/reportTotals.expense*100 : 0) + "%"}}/></div><strong>{money(amount,currency)}</strong></div>) : <p className="empty-state">No expense records found for this date range.</p>}</div><div className="panel report-transactions-panel"><div className="panel-heading"><div><h2>Report transactions</h2><p>{reportTransactions.length} records in the selected period</p></div></div>{reportTransactions.length ? reportTransactions.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(t => <div className="transaction-row" key={t.id}><div className={t.type === "income" ? "transaction-icon income-bg" : "transaction-icon expense-bg"}>{t.type === "income" ? <ArrowDownLeft size={17}/> : <ArrowUpRight size={17}/>}</div><div className="transaction-info"><strong>{t.title}</strong><span>{t.category} · {new Date(t.date+"T00:00:00").toLocaleDateString()}</span></div><strong className={t.type === "income" ? "amount-in" : "amount-out"}>{t.type === "income" ? "+" : "−"}{money(t.amount,currency)}</strong></div>) : <p className="empty-state">No transactions in this date range.</p>}</div></section> : active === "Savings goals" ? <section className="savings-page">
        <div className="savings-intro"><div><h2>Your savings, your milestones</h2><p>Create a goal and track contributions separately from everyday income and expenses.</p></div><div className="savings-total"><span>Total saved across goals</span><strong>{money(savingsGoals.reduce((sum, goal) => sum + Number(goal.saved || 0), 0), currency)}</strong></div></div>
        {savingsGoals.length === 0 ? <div className="panel savings-empty"><div className="placeholder-icon"><PiggyBank/></div><h2>Start with your first savings goal</h2><p>Plan for an emergency fund, a vacation, a new gadget, or anything you're saving toward.</p><button className="primary-button" onClick={() => setShowSavingsForm(true)}><Plus size={16}/> Create savings goal</button></div> : <div className="savings-grid">{savingsGoals.map(goal => { const progress = Math.min(100, goal.target > 0 ? goal.saved / goal.target * 100 : 0); return <article className="panel savings-goal-card" key={goal.id}><div className="goal-card-top"><span className="goal-icon"><PiggyBank size={18}/></span><div className="goal-card-actions"><span className="soft-pill">{progress >= 100 ? "Goal reached" : "In progress"}</span><button type="button" className="text-button" onClick={() => openEditSavingsGoal(goal)}>Edit goal</button></div></div><h3>{goal.name}</h3><div className="goal-amounts"><strong>{money(goal.saved, currency)}</strong><span>of {money(goal.target, currency)}</span></div><div className="progress-track"><div className="progress-fill savings-progress" style={{width: progress + "%"}}/></div><div className="goal-progress-foot"><span>{progress.toFixed(0)}% saved</span><span>{money(Math.max(0, goal.target - goal.saved), currency)} to go</span></div><div className="goal-date">{goal.date ? "Target date: " + new Date(goal.date + "T00:00:00").toLocaleDateString() : "No target date set"}</div><div className="savings-actions"><button type="button" className="primary-button" onClick={() => openSavingsActivity(goal, "contribution")}><Plus size={14}/> Add savings</button><button type="button" className="outline-button" onClick={() => openSavingsActivity(goal, "withdrawal")} disabled={Number(goal.saved || 0) <= 0}><ArrowUpRight size={14}/> Withdraw</button><button type="button" className="text-button" onClick={() => setHistoryGoalId(historyGoalId === goal.id ? null : goal.id)}>{historyGoalId === goal.id ? "Hide history" : "History"}</button></div>{historyGoalId === goal.id && <div className="savings-history"><strong>Activity history</strong>{(Array.isArray(goal.history) ? [...goal.history].reverse() : []).length ? [...goal.history].reverse().map(entry => <div className="savings-history-row" key={entry.id}><div className="savings-history-details"><strong>{entry.type === "withdrawal" ? "Withdrawal" : "Contribution"}</strong><span>{entry.date ? new Date(entry.date + "T00:00:00").toLocaleDateString() : ""}{entry.note ? " · " + entry.note : ""}</span><strong className={entry.type === "withdrawal" ? "amount-out" : "amount-in"}>{entry.type === "withdrawal" ? "−" : "+"}{money(entry.amount,currency)}</strong></div><div className="savings-history-actions"><button type="button" className="text-button" onClick={() => openEditSavingsActivity(goal,entry)}>Edit</button><button type="button" className="text-button delete-history-button" onClick={() => deleteSavingsActivity(goal,entry)}>Delete</button></div></div>) : <p className="empty-state">No activity history is available for this goal yet.</p>}</div>}</article>; })}</div>}
      </section> : active === "Budgets" ? <section className="budgets-page">
        <div className="budget-page-intro"><div><h2>Plan your monthly spending</h2><p>Set a limit for each category. Actual spending is calculated from your expense transactions only.</p></div><button className="primary-button" onClick={() => { setEditingBudgetId(null); setBudgetForm({ category: budgetCategories.find(cat => !monthBudgets.some(b => b.category === cat)) || "Food & groceries", amount: "" }); setShowBudgetForm(true); }}><Plus size={16}/> Add category budget</button></div>
        <div className="budget-month-control"><label>Budget month<input type="month" value={budgetMonth} onChange={e => setBudgetMonth(e.target.value)}/></label></div>
        <div className="budget-summary-grid"><article className="summary-card"><span>Planned budget</span><strong>{money(budgetTotals.planned,currency)}</strong></article><article className="summary-card"><span>Budgeted spending</span><strong>{money(budgetTotals.spent,currency)}</strong></article><article className="summary-card"><span>{budgetTotals.spent > budgetTotals.planned ? "Over budget" : "Budget remaining"}</span><strong>{money(Math.abs(budgetTotals.planned-budgetTotals.spent),currency)}</strong></article><article className="summary-card unbudgeted-summary-card"><span>Unbudgeted expenses</span><strong>{money(unbudgetedExpenseTotal,currency)}</strong><small>{unbudgetedExpenseTransactions.length} expense records</small></article></div>
        {budgetRows.length === 0 ? <div className="panel savings-empty"><div className="placeholder-icon"><CircleDollarSign/></div><h2>No budgets for this month yet</h2><p>Add spending limits for categories such as groceries, bills, or transport. Your expenses will update the progress automatically.</p><button className="primary-button" onClick={() => { setEditingBudgetId(null); setBudgetForm({ category: "Food & groceries", amount: "" }); setShowBudgetForm(true); }}><Plus size={16}/> Create first budget</button></div> : <div className="budget-category-list">{budgetRows.map(b => { const over = b.spent > b.amount; const warning = b.percent >= 80; return <article className="panel budget-category-card" key={b.id}><div className="budget-category-top"><div><h3>{b.category}</h3><p>{money(b.spent,currency)} spent of {money(b.amount,currency)}</p></div><div className="budget-row-actions"><span className={"budget-status " + (over ? "over" : warning ? "warning" : "ok")}>{over ? "Over limit" : warning ? "Almost used" : "On track"}</span><button className="text-button" onClick={() => editBudget(b)}>Edit</button><button className="text-button delete-budget" onClick={() => deleteBudget(b.id)}>Delete</button></div></div><div className="progress-track"><div className={"progress-fill " + (over ? "budget-over" : warning ? "budget-warning" : "")} style={{width: Math.min(100,b.percent) + "%"}}/></div><div className="budget-row-foot"><span>{b.percent.toFixed(0)}% used</span><strong>{over ? money(b.spent-b.amount,currency) + " over" : money(b.amount-b.spent,currency) + " left"}</strong></div></article>; })}</div>}
        {unbudgetedExpenseRows.length > 0 && <section className="panel unbudgeted-expenses-panel"><div className="panel-heading"><div><h2>Unbudgeted expenses</h2><p>Expenses in categories without a budget for {new Date(budgetMonth + "-01T00:00:00").toLocaleDateString(undefined,{month:"long",year:"numeric"})}.</p></div><strong className="unbudgeted-total">{money(unbudgetedExpenseTotal,currency)}</strong></div><div className="unbudgeted-expense-list">{unbudgetedExpenseRows.map(row => <div className="unbudgeted-expense-row" key={row.category}><div><strong>{row.category}</strong><span>{row.count} expense {row.count === 1 ? "record" : "records"}</span></div><strong>{money(row.amount,currency)}</strong><button type="button" className="text-button" onClick={() => { setEditingBudgetId(null); setBudgetForm({category:row.category,amount:""}); setShowBudgetForm(true); }}>Create budget</button></div>)}</div><p className="privacy-note">These expenses are already included in your Dashboard and Reports totals. They are shown here separately and are not counted twice.</p></section>}
      </section> : active === "Transactions" ? <section className="panel full-panel"><div className="panel-heading"><div><h2>All transactions</h2><p>Keep track of every peso, dollar, or euro.</p></div></div><div className="search-box"><Search size={17}/><input placeholder="Search transactions..." value={query} onChange={e => setQuery(e.target.value)}/></div>{filtered.map(t => <div className="transaction-row" key={t.id}><div className={t.type === "income" ? "transaction-icon income-bg" : "transaction-icon expense-bg"}>{t.type === "income" ? <ArrowDownLeft size={17}/> : <ArrowUpRight size={17}/>}</div><div className="transaction-info"><strong>{t.title}</strong><span>{t.category} · {new Date(t.date + "T00:00:00").toLocaleDateString()}</span></div><div className="transaction-row-actions"><strong className={t.type === "income" ? "amount-in" : "amount-out"}>{t.type === "income" ? "+" : "−"}{money(t.amount, currency)}</strong><button type="button" className="text-button" aria-label={"Edit " + t.title} onClick={() => openEditTransaction(t)}>Edit</button><button type="button" className="text-button delete-transaction-button" aria-label={"Delete " + t.title} onClick={() => deleteTransaction(t.id)}>Delete</button></div></div>)}{filtered.length === 0 && <p className="empty-state">No matching transactions yet.</p>}</section> : active === "Settings" ? <section className="panel full-panel settings-page"><div className="panel-heading"><div><h2>Settings</h2><p>Manage your CashyPera Tracker preferences and saved data.</p></div></div><div className="settings-section currency-settings-section"><div><h3>Default currency</h3><p>Choose the currency used throughout your tracker. Your selection is saved to your account and will remain the same when you refresh or sign in on another device.</p></div><label className="settings-currency-control"><span>Display currency</span><select value={currency} onChange={e => setCurrency(e.target.value)}><option value="USD">USD – US Dollar ($)</option><option value="PHP">PHP – Philippine Peso (₱)</option><option value="EUR">EUR – Euro (€)</option><option value="GBP">GBP – British Pound (£)</option><option value="JPY">JPY – Japanese Yen (¥)</option><option value="AUD">AUD – Australian Dollar ($)</option><option value="CAD">CAD – Canadian Dollar ($)</option><option value="SGD">SGD – Singapore Dollar ($)</option></select><small>Changes apply to displayed amounts only. No currency conversion is performed.</small></label></div><div className="settings-section"><div><h3>Reset all data</h3><p>Delete all transactions, savings goals, savings activities, budgets, and notifications saved to your account. This action cannot be undone.</p></div><button className="danger-button" onClick={resetAllData}>Reset all data</button></div><p className="privacy-note">Your records are private to this signed-in account and sync through Supabase.</p></section> : <section className="panel placeholder-panel"><div className="placeholder-icon">{active === "Budgets" ? <CircleDollarSign/> : active === "Savings goals" ? <PiggyBank/> : <Settings/>}</div><h2>{active} are coming together</h2><p>This section is planned for the next build milestone. Your dashboard and transaction tracker are ready to explore.</p><button className="outline-button" onClick={() => setActive("Dashboard")}>Back to overview</button></section>}
      <footer>© 2026 <strong>Kris Creatives</strong> · CashyPera Tracker <span>Designed to make money feel simpler.</span></footer>
    </main>
    {showBudgetForm && <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setShowBudgetForm(false)}><form className="transaction-modal" onSubmit={saveBudget}><div className="modal-heading"><div><span className="eyebrow">MONTHLY SPENDING PLAN</span><h2>{editingBudgetId ? "Edit category budget" : "Add category budget"}</h2></div><button type="button" className="icon-button" onClick={() => setShowBudgetForm(false)}><X/></button></div><label>Category<select value={budgetForm.category} onChange={e => setBudgetForm({...budgetForm,category:e.target.value})}>{budgetFormCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}</select></label><label>Monthly limit ({currency})<input required min="0.01" step="any" type="number" placeholder="e.g. 5000" value={budgetForm.amount} onChange={e => setBudgetForm({...budgetForm,amount:e.target.value})}/></label><p className="privacy-note">One budget per category per month. Actual expenses in this category and month will count toward this limit. Income and savings goals are excluded.</p><div className="modal-actions"><button type="button" className="outline-button" onClick={() => setShowBudgetForm(false)}>Cancel</button><button className="primary-button" type="submit" disabled={saving}>{saving ? "Saving..." : "Save budget"}</button></div></form></div>}
    {showSavingsForm && <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setShowSavingsForm(false)}><form className="transaction-modal" onSubmit={saveSavingsGoal}><div className="modal-heading"><div><span className="eyebrow">PLAN YOUR FUTURE</span><h2>{editingSavingsGoalId !== null ? "Edit savings goal" : "Create savings goal"}</h2></div><button type="button" className="icon-button" onClick={() => { setShowSavingsForm(false); setEditingSavingsGoalId(null); setSavingForm({ name: "", target: "", initial: "", date: "" }); }}><X/></button></div><label>Goal name<input required maxLength="60" placeholder="e.g. Emergency fund" value={savingForm.name} onChange={e => setSavingForm({...savingForm,name:e.target.value})}/></label><div className="form-two"><label>Target amount ({currency})<input required min="0.01" step="any" type="number" placeholder="e.g. 30000" value={savingForm.target} onChange={e => setSavingForm({...savingForm,target:e.target.value})}/></label><label>Initial amount ({currency})<input min="0" step="any" type="number" placeholder="Optional" value={savingForm.initial} disabled={editingSavingsGoalId !== null} onChange={e => setSavingForm({...savingForm,initial:e.target.value})}/></label></div><label>Target date (optional)<input type="date" value={savingForm.date} onChange={e => setSavingForm({...savingForm,date:e.target.value})}/></label><div className="modal-actions"><button type="button" className="outline-button" onClick={() => setShowSavingsForm(false)}>Cancel</button><button className="primary-button" type="submit" disabled={saving}>{saving ? "Saving..." : editingSavingsGoalId !== null ? "Save changes" : "Save goal"}</button></div><p className="privacy-note">Savings goals and their activity history are saved securely to your account.</p></form></div>}
    {savingsActivity && <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setSavingsActivity(null)}><form className="transaction-modal" onSubmit={saveSavingsActivity}><div className="modal-heading"><div><span className="eyebrow">SAVINGS ACTIVITY</span><h2>{savingsActivity.entryId !== undefined ? "Edit savings activity" : savingsActivity.type === "withdrawal" ? "Withdraw from goal" : "Add to savings"}</h2><p>{savingsGoals.find(goal => goal.id === savingsActivity.goalId)?.name}</p></div><button type="button" className="icon-button" onClick={() => setSavingsActivity(null)}><X/></button></div><label>Amount ({currency})<input required min="0.01" step="any" type="number" autoFocus placeholder="Enter amount" value={savingsActivityForm.amount} onChange={e => setSavingsActivityForm({...savingsActivityForm,amount:e.target.value})}/></label><label>Date<input required type="date" value={savingsActivityForm.date} onChange={e => setSavingsActivityForm({...savingsActivityForm,date:e.target.value})}/></label><label>Note (optional)<input maxLength="100" placeholder="e.g. Monthly savings" value={savingsActivityForm.note} onChange={e => setSavingsActivityForm({...savingsActivityForm,note:e.target.value})}/></label><div className="modal-actions"><button type="button" className="outline-button" onClick={() => setSavingsActivity(null)}>Cancel</button><button className="primary-button" type="submit" disabled={saving}>{saving ? "Saving..." : savingsActivity.entryId !== undefined ? "Save changes" : savingsActivity.type === "withdrawal" ? "Confirm withdrawal" : "Save contribution"}</button></div><p className="privacy-note">{savingsActivity.entryId !== undefined ? "Editing this entry will automatically recalculate the goal balance." : "This updates the goal's saved amount and records the activity in its history."}</p></form></div>}
    {showForm && <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setShowForm(false)}><form className="transaction-modal" onSubmit={save}><div className="modal-heading"><div><span className="eyebrow">MONEY MOVEMENT</span><h2>{editingTransactionId !== null ? "Edit transaction" : "Add transaction"}</h2></div><button type="button" className="icon-button" aria-label="Close transaction form" onClick={closeTransactionForm}><X/></button></div><div className="type-toggle"><button type="button" className={form.type === "expense" ? "selected expense-selected" : ""} onClick={() => setForm({...form,type:"expense"})}>Expense</button><button type="button" className={form.type === "income" ? "selected income-selected" : ""} onClick={() => setForm({...form,type:"income"})}>Income</button></div><label>Description<input required placeholder="e.g. Weekly groceries" value={form.title} onChange={e => setForm({...form,title:e.target.value})}/></label><div className="form-two"><label>Amount ({currency})<input required min="0.01" step="any" type="number" placeholder="0.00" value={form.amount} onChange={e => setForm({...form,amount:e.target.value})}/></label><label>Date<input required type="date" value={form.date} onChange={e => setForm({...form,date:e.target.value})}/></label></div><label>Category<select value={form.category} onChange={e => setForm({...form,category:e.target.value})}>{(form.type === "income" ? ["Salary","Side income","Business","Investments","Gifts","Other"] : ["Food & groceries","Bills & utilities","Transport","Shopping","Health","Entertainment","Other"]).map(c => <option key={c}>{c}</option>)}</select></label>{selectedExpenseHasNoBudget && <div className="unbudgeted-form-warning"><strong><span aria-hidden="true">⚠</span> No budget assigned</strong><p>You have not created a budget for <b>{form.category}</b> in {new Date(form.date + "T00:00:00").toLocaleDateString(undefined,{month:"long",year:"numeric"})}. This expense will still be saved and deducted from your balance, and it will appear under Unbudgeted Expenses in the Budget module.</p></div>}<div className="modal-actions"><button type="button" className="outline-button" onClick={closeTransactionForm}>Cancel</button><button className="primary-button" type="submit" disabled={saving}>{saving ? "Saving..." : editingTransactionId !== null ? "Save changes" : "Save transaction"}</button></div><p className="privacy-note">Transactions are saved securely to your signed-in account.</p></form></div>}
  </div>;
}