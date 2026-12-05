import { useMemo, useState } from "react";
import { Wallet, LayoutDashboard, ArrowLeftRight, PiggyBank, ChartNoAxesCombined, Settings, Plus, Search, Bell, ChevronDown, TrendingUp, TrendingDown, CircleDollarSign, Menu, X, ArrowUpRight, ArrowDownLeft, MoreHorizontal } from "lucide-react";

const initialTransactions = [
  { id: 1, title: "Monthly salary", category: "Salary", date: "2026-12-01", amount: 4200, type: "income" },
  { id: 2, title: "Grocery shopping", category: "Food & groceries", date: "2026-12-02", amount: 86.4, type: "expense" },
  { id: 3, title: "Internet bill", category: "Bills & utilities", date: "2026-12-03", amount: 45, type: "expense" },
  { id: 4, title: "Freelance project", category: "Side income", date: "2026-12-04", amount: 650, type: "income" },
  { id: 5, title: "Coffee with friends", category: "Food & groceries", date: "2026-12-04", amount: 18.5, type: "expense" },
];

const navItems = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Transactions", icon: ArrowLeftRight },
  { label: "Budgets", icon: CircleDollarSign },
  { label: "Savings goals", icon: PiggyBank },
  { label: "Reports", icon: ChartNoAxesCombined },
];

const money = (amount, currency) => new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: new Intl.NumberFormat(undefined, { style: "currency", currency }).resolvedOptions().maximumFractionDigits }).format(amount);

export default function App() {
  const [currency, setCurrency] = useState("USD");
  const [transactions, setTransactions] = useState(() => {
    try { return JSON.parse(localStorage.getItem("cashypera-transactions")) || initialTransactions; }
    catch { return initialTransactions; }
  });
  const [active, setActive] = useState("Overview");
  const [showForm, setShowForm] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState({ title: "", category: "Other", amount: "", type: "expense", date: new Date().toISOString().slice(0, 10) });

  const totals = useMemo(() => transactions.reduce((a, t) => {
    a[t.type] += Number(t.amount); return a;
  }, { income: 0, expense: 0 }), [transactions]);
  const balance = 1250 + totals.income - totals.expense;
  const filtered = transactions.filter(t => (t.title + t.category).toLowerCase().includes(query.toLowerCase()));
  const save = (e) => {
    e.preventDefault();
    const next = [{ ...form, id: Date.now(), amount: Number(form.amount) }, ...transactions];
    setTransactions(next);
    localStorage.setItem("cashypera-transactions", JSON.stringify(next));
    setForm({ title: "", category: "Other", amount: "", type: "expense", date: new Date().toISOString().slice(0, 10) });
    setShowForm(false);
  };

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
      <div className="brand"><div className="brand-mark"><Wallet size={22}/></div><div><strong>CashyPera</strong><small>by Kris Creatives</small></div><button className="mobile-close" onClick={() => setMobileNav(false)}><X/></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{navItems.map(item => <button key={item.label} className={active === item.label ? "nav-item active" : "nav-item"} onClick={() => {setActive(item.label);setMobileNav(false);}}><item.icon size={18}/><span>{item.label}</span>{item.label === "Transactions" && <span className="nav-count">{transactions.length}</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="upgrade-card"><div className="upgrade-icon">✦</div><strong>Make room for more</strong><p>Go ad-free with a one-time upgrade.</p><button onClick={() => alert("Ad-Free upgrade checkout will be connected in a future release.")}>Explore Ad-Free <ArrowUpRight size={14}/></button></div><div className="profile"><div className="avatar">KC</div><div><strong>Kris Creatives</strong><small>Personal workspace</small></div><MoreHorizontal size={19}/></div></div>
    </aside>
    {mobileNav && <button className="scrim" aria-label="Close menu" onClick={() => setMobileNav(false)}/>}
    <main className="main-content">
      <header className="topbar"><div className="topbar-left"><button className="mobile-menu" onClick={() => setMobileNav(true)}><Menu/></button><div><span className="eyebrow">YOUR MONEY, MADE CLEAR</span><h1>{active === "Overview" ? "Good day! 👋" : active}</h1></div></div><div className="top-actions"><label className="currency-select"><span>Currency</span><select value={currency} onChange={e => setCurrency(e.target.value)}><option value="USD">USD $</option><option value="PHP">PHP ₱</option><option value="EUR">EUR €</option><option value="GBP">GBP £</option><option value="JPY">JPY ¥</option><option value="AUD">AUD $</option><option value="CAD">CAD $</option><option value="SGD">SGD $</option></select><ChevronDown size={14}/></label><button className="icon-button" aria-label="Notifications"><Bell size={18}/><i/></button><div className="avatar top-avatar">KC</div></div></header>
      <section className="welcome-row"><div><p className="muted">Here's what's happening with your money.</p></div><button className="primary-button" onClick={() => setShowForm(true)}><Plus size={17}/> Add transaction</button></section>
      {active === "Overview" || active === "Reports" ? <>
        <section className="summary-grid">
          <article className="summary-card balance-card"><div className="card-top"><span>Total balance</span><span className="card-icon navy"><Wallet size={18}/></span></div><strong>{money(balance, currency)}</strong><div className="card-foot"><span className="positive"><TrendingUp size={14}/> Your money at a glance</span><span className="subtle">Demo starting balance included</span></div></article>
          <article className="summary-card"><div className="card-top"><span>Total income</span><span className="card-icon green"><ArrowDownLeft size={18}/></span></div><strong>{money(totals.income, currency)}</strong><div className="card-foot"><span className="positive"><TrendingUp size={14}/> Money in</span><span className="subtle">All recorded income</span></div></article>
          <article className="summary-card"><div className="card-top"><span>Total expenses</span><span className="card-icon coral"><ArrowUpRight size={18}/></span></div><strong>{money(totals.expense, currency)}</strong><div className="card-foot"><span className="negative"><TrendingDown size={14}/> Money out</span><span className="subtle">All recorded expenses</span></div></article>
        </section>
        <section className="content-grid"><article className="panel transactions-panel"><div className="panel-heading"><div><h2>Recent transactions</h2><p>Your latest money movements</p></div><button className="text-button" onClick={() => setActive("Transactions")}>View all <ArrowUpRight size={14}/></button></div><div className="transaction-list">{transactions.slice(0,5).map(t => <div className="transaction-row" key={t.id}><div className={t.type === "income" ? "transaction-icon income-bg" : "transaction-icon expense-bg"}>{t.type === "income" ? <ArrowDownLeft size={17}/> : <ArrowUpRight size={17}/>}</div><div className="transaction-info"><strong>{t.title}</strong><span>{t.category} · {new Date(t.date + "T00:00:00").toLocaleDateString()}</span></div><strong className={t.type === "income" ? "amount-in" : "amount-out"}>{t.type === "income" ? "+" : "−"}{money(t.amount, currency)}</strong></div>)}</div></article>
        <article className="panel budget-panel"><div className="panel-heading"><div><h2>Monthly budget</h2><p>A simple spending snapshot</p></div><span className="soft-pill">This month</span></div><div className="budget-total"><strong>{money(740, currency)}</strong><span>of {money(1500, currency)} planned</span></div><div className="progress-track"><div className="progress-fill" style={{width:"49.3%"}}/></div><div className="budget-legend"><span><i className="dot coral-dot"/>Spent</span><strong>49%</strong></div><div className="budget-note"><PiggyBank size={18}/><span>You have <strong>{money(760, currency)}</strong> left in your monthly plan.</span></div><button className="outline-button" onClick={() => setActive("Budgets")}>Manage budgets <ArrowUpRight size={14}/></button></article></section>
        <section className="panel insight-panel"><div className="insight-icon"><ChartNoAxesCombined size={19}/></div><div><strong>Your financial picture is taking shape</strong><p>Add your real transactions to see useful spending insights and reports here.</p></div><span className="insight-tag">A fresh start</span></section>
      </> : active === "Transactions" ? <section className="panel full-panel"><div className="panel-heading"><div><h2>All transactions</h2><p>Keep track of every peso, dollar, or euro.</p></div><button className="primary-button small" onClick={() => setShowForm(true)}><Plus size={16}/> Add new</button></div><div className="search-box"><Search size={17}/><input placeholder="Search transactions..." value={query} onChange={e => setQuery(e.target.value)}/></div>{filtered.map(t => <div className="transaction-row" key={t.id}><div className={t.type === "income" ? "transaction-icon income-bg" : "transaction-icon expense-bg"}>{t.type === "income" ? <ArrowDownLeft size={17}/> : <ArrowUpRight size={17}/>}</div><div className="transaction-info"><strong>{t.title}</strong><span>{t.category} · {new Date(t.date + "T00:00:00").toLocaleDateString()}</span></div><strong className={t.type === "income" ? "amount-in" : "amount-out"}>{t.type === "income" ? "+" : "−"}{money(t.amount, currency)}</strong></div>)}{filtered.length === 0 && <p className="empty-state">No matching transactions yet.</p>}</section> : <section className="panel placeholder-panel"><div className="placeholder-icon">{active === "Budgets" ? <CircleDollarSign/> : active === "Savings goals" ? <PiggyBank/> : <Settings/>}</div><h2>{active} are coming together</h2><p>This section is planned for the next build milestone. Your dashboard and transaction tracker are ready to explore.</p><button className="outline-button" onClick={() => setActive("Overview")}>Back to overview</button></section>}
      <footer>© 2026 <strong>Kris Creatives</strong> · CashyPera Tracker <span>Designed to make money feel simpler.</span></footer>
    </main>
    {showForm && <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setShowForm(false)}><form className="transaction-modal" onSubmit={save}><div className="modal-heading"><div><span className="eyebrow">MONEY MOVEMENT</span><h2>Add transaction</h2></div><button type="button" className="icon-button" onClick={() => setShowForm(false)}><X/></button></div><div className="type-toggle"><button type="button" className={form.type === "expense" ? "selected expense-selected" : ""} onClick={() => setForm({...form,type:"expense"})}>Expense</button><button type="button" className={form.type === "income" ? "selected income-selected" : ""} onClick={() => setForm({...form,type:"income"})}>Income</button></div><label>Description<input required placeholder="e.g. Weekly groceries" value={form.title} onChange={e => setForm({...form,title:e.target.value})}/></label><div className="form-two"><label>Amount ({currency})<input required min="0.01" step="any" type="number" placeholder="0.00" value={form.amount} onChange={e => setForm({...form,amount:e.target.value})}/></label><label>Date<input required type="date" value={form.date} onChange={e => setForm({...form,date:e.target.value})}/></label></div><label>Category<select value={form.category} onChange={e => setForm({...form,category:e.target.value})}>{(form.type === "income" ? ["Salary","Side income","Business","Investments","Gifts","Other"] : ["Food & groceries","Bills & utilities","Transport","Shopping","Health","Entertainment","Other"]).map(c => <option key={c}>{c}</option>)}</select></label><div className="modal-actions"><button type="button" className="outline-button" onClick={() => setShowForm(false)}>Cancel</button><button className="primary-button" type="submit">Save transaction</button></div><p className="privacy-note">Prototype note: transactions are currently saved in this browser only. Cloud sync and account sign-in will be added after database setup.</p></form></div>}
  </div>;
}