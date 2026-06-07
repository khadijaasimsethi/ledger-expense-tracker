import { useState, useEffect, useMemo, useCallback } from "react";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from "recharts";

const CATEGORIES = [
  "Food", "Transport", "Utilities", "Shopping", "Health",
  "Entertainment", "Education", "Travel", "Rent", "Other",
];

const CAT_COLORS = {
  Food: "#e05c4b",
  Transport: "#4c8caf",
  Utilities: "#c9a84c",
  Shopping: "#8c6cbe",
  Health: "#4caf7d",
  Entertainment: "#cf7a3c",
  Education: "#4caba8",
  Travel: "#be6c8c",
  Rent: "#7aaf4c",
  Other: "#af9c6c",
};

const STORAGE_KEY = "ledger_expenses_v1";

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function fmt(n) {
  return "PKR " + Number(n).toLocaleString("en");
}

function todayStr() {
  return new Date().toISOString().split("T")[0];
}


function useExpenses() {
  const [expenses, setExpenses] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
  }, [expenses]);

  const add    = useCallback((data) => setExpenses((p) => [...p, { id: genId(), ...data }]), []);
  const update = useCallback((id, data) => setExpenses((p) => p.map((e) => (e.id === id ? { ...e, ...data } : e))), []);
  const remove = useCallback((id) => setExpenses((p) => p.filter((e) => e.id !== id)), []);

  return { expenses, add, update, remove };
}

function useToast() {
  const [toasts, setToasts] = useState([]);

  const push = useCallback((msg, type = "success") => {
    const id = genId();
    setToasts((t) => [...t, { id, msg, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2500);
  }, []);

  return { toasts, push };
}

const svg = (d, extra = "") => (
  <svg
    width="14" height="14" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round"
  >
    <path d={d} />
    {extra && <path d={extra} />}
  </svg>
);

const Icons = {
  Plus:   () => svg("M12 5v14M5 12h14"),
  Edit:   () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  ),
  Trash:  () => svg("M3 6h18M19 6l-1 14H6L5 6M10 11v6M14 11v6M9 6V4h6v2"),
  X:      () => svg("M18 6L6 18M6 6l12 12"),
  Search: () => svg("M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"),
  Check:  () => svg("M20 6L9 17l-5-5"),
  List:   () => svg("M9 6h11M9 12h11M9 18h11M5 6v.01M5 12v.01M5 18v.01"),
  Chart:  () => svg("M18 20V10M12 20V4M6 20v-6"),
};

function validate(values) {
  const errs = {};
  if (!values.title?.trim())               errs.title    = "Title is required";
  else if (values.title.trim().length < 2) errs.title    = "Too short";
  if (!values.amount || isNaN(+values.amount)) errs.amount = "Amount is required";
  else if (+values.amount <= 0)            errs.amount   = "Must be positive";
  if (!values.date)                        errs.date     = "Date is required";
  if (!values.category)                    errs.category = "Select a category";
  return errs;
}

function Field({ label, required, error, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <label style={S.label}>
        {label}
        {required && <span style={{ color: "var(--red)" }}> *</span>}
      </label>
      {children}
      {error && <span style={S.fieldError}>{error}</span>}
    </div>
  );
}

function Input({ error, ...props }) {
  return (
    <input
      style={{ ...S.input, borderColor: error ? "var(--red)" : "var(--border)" }}
      {...props}
    />
  );
}

function Select({ error, children, ...props }) {
  return (
    <select
      style={{ ...S.input, borderColor: error ? "var(--red)" : "var(--border)", background: "var(--surface2)" }}
      {...props}
    >
      {children}
    </select>
  );
}

function Textarea({ ...props }) {
  return (
    <textarea
      style={{ ...S.input, resize: "vertical", minHeight: 60 }}
      {...props}
    />
  );
}

function ExpenseForm({ initial = {}, onSave, onCancel, mode = "add" }) {
  const [values, setValues] = useState({
    title: "", category: "", date: todayStr(), notes: "",
    ...initial,
    amount: initial.amount != null ? String(initial.amount) : "",
  });
  const [errs, setErrs] = useState({});

  const set = (key) => (e) => setValues((p) => ({ ...p, [key]: e.target.value }));

  function handleSubmit() {
    const e = validate(values);
    setErrs(e);
    if (Object.keys(e).length) return;
    onSave({ ...values, amount: parseFloat(values.amount) });
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Field label="Title" required error={errs.title}>
        <Input value={values.title} onChange={set("title")} placeholder="e.g. Dinner with friends" maxLength={100} error={errs.title} />
      </Field>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <Field label="Amount (PKR)" required error={errs.amount}>
          <Input type="number" value={values.amount} onChange={set("amount")} placeholder="0" min="0.01" step="0.01" error={errs.amount} />
        </Field>
        <Field label="Date" required error={errs.date}>
          <Input type="date" value={values.date} onChange={set("date")} error={errs.date} />
        </Field>
      </div>

      <Field label="Category" required error={errs.category}>
        <Select value={values.category} onChange={set("category")} error={errs.category}>
          <option value="">Select category…</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </Select>
      </Field>

      <Field label="Notes (optional)">
        <Textarea value={values.notes} onChange={set("notes")} placeholder="Any extra details…" />
      </Field>

      <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
        {onCancel && (
          <button onClick={onCancel} style={S.btnSecondary}>Cancel</button>
        )}
        <button onClick={handleSubmit} style={S.btnPrimary}>
          {mode === "add" ? "Add Expense" : "Save Changes"}
        </button>
      </div>
    </div>
  );
}

function Modal({ open, title, onClose, children }) {
  useEffect(() => {
    if (!open) return;
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={S.backdrop}
    >
      <div style={S.modal}>
        <div style={S.modalHeader}>
          <span style={{ fontFamily: "var(--display)", fontWeight: 700, fontSize: 16 }}>{title}</span>
          <button onClick={onClose} style={S.iconBtn} aria-label="Close">
            <Icons.X />
          </button>
        </div>
        <div style={{ padding: 20 }}>{children}</div>
      </div>
    </div>
  );
}

function ToastBar({ toasts }) {
  return (
    <div style={{ position: "fixed", bottom: 20, right: 20, display: "flex", flexDirection: "column", gap: 8, zIndex: 200 }}>
      {toasts.map((t) => (
        <div key={t.id} style={{ ...S.toast, borderLeftColor: t.type === "success" ? "var(--green)" : "var(--red)" }}>
          <span style={{ color: t.type === "success" ? "var(--green)" : "var(--red)" }}>
            {t.type === "success" ? <Icons.Check /> : <Icons.X />}
          </span>
          {t.msg}
        </div>
      ))}
    </div>
  );
}

function CatBadge({ cat }) {
  const c = CAT_COLORS[cat] || "#888";
  return (
    <span style={{
      fontFamily: "var(--mono)", fontSize: 9, letterSpacing: "0.12em",
      textTransform: "uppercase", padding: "2px 7px",
      background: c + "22", color: c, border: `1px solid ${c}44`,
      borderRadius: 3, fontWeight: 500, whiteSpace: "nowrap",
    }}>
      {cat}
    </span>
  );
}

function ExpenseItem({ expense, onEdit, onDelete }) {
  const [hovered, setHovered] = useState(false);
  const d = new Date(expense.date + "T00:00:00");
  const color = CAT_COLORS[expense.category] || "#888";

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "grid",
        gridTemplateColumns: "44px 1fr auto auto",
        alignItems: "center",
        background: hovered ? "var(--surface2)" : "var(--surface)",
        position: "relative",
        transition: "background 0.15s",
      }}
    >
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 3, background: color }} />

      <div style={{ padding: "12px 10px 12px 14px", textAlign: "center", borderRight: "1px solid var(--border)" }}>
        <div style={{ fontFamily: "var(--display)", fontSize: "1.2rem", fontWeight: 800, lineHeight: 1, color: "var(--text)" }}>
          {d.getDate()}
        </div>
        <div style={{ fontFamily: "var(--mono)", fontSize: 8, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text3)" }}>
          {d.toLocaleString("en", { month: "short" })}
        </div>
      </div>

      <div style={{ padding: "10px 14px", minWidth: 0 }}>
        <div style={{ fontWeight: 400, fontSize: 13, color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {expense.title}
        </div>
        <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 3, flexWrap: "wrap" }}>
          <CatBadge cat={expense.category} />
          {expense.notes && (
            <span style={{ fontSize: 11, color: "var(--text3)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 180 }}>
              {expense.notes}
            </span>
          )}
        </div>
      </div>

      <div style={{ padding: "10px 12px", textAlign: "right", borderLeft: "1px solid var(--border)" }}>
        <div style={{ fontFamily: "var(--display)", fontSize: "1rem", fontWeight: 800, color: "var(--text)", whiteSpace: "nowrap" }}>
          {fmt(expense.amount)}
        </div>
      </div>

      <div style={{ display: "flex", gap: 2, padding: "8px 10px" }}>
        <ActionBtn onClick={() => onEdit(expense)} hoverColor="var(--blue)" hoverBg="rgba(76,140,175,0.1)" label="Edit">
          <Icons.Edit />
        </ActionBtn>
        <ActionBtn onClick={() => onDelete(expense)} hoverColor="var(--red)" hoverBg="rgba(224,92,75,0.1)" label="Delete">
          <Icons.Trash />
        </ActionBtn>
      </div>
    </div>
  );
}

function ActionBtn({ onClick, hoverColor, hoverBg, label, children }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      aria-label={label}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        width: 28, height: 28, border: `1px solid ${hov ? hoverColor : "transparent"}`,
        background: hov ? hoverBg : "transparent",
        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
        borderRadius: 3, color: hov ? hoverColor : "var(--text2)", transition: "all 0.15s",
      }}
    >
      {children}
    </button>
  );
}

function SummaryCards({ expenses }) {
  const stats = useMemo(() => {
    const total      = expenses.reduce((s, e) => s + e.amount, 0);
    const now        = new Date();
    const month      = expenses.filter((e) => {
      const d = new Date(e.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
    const monthTotal = month.reduce((s, e) => s + e.amount, 0);
    const avg        = expenses.length ? Math.round(total / expenses.length) : 0;
    const catMap     = {};
    expenses.forEach((e) => { catMap[e.category] = (catMap[e.category] || 0) + e.amount; });
    const top        = Object.entries(catMap).sort((a, b) => b[1] - a[1])[0];
    return { total, monthTotal, avg, top };
  }, [expenses]);

  const cards = [
    { label: "Total Spent",  value: fmt(stats.total),                       sub: `${fmt(stats.monthTotal)} this month` },
    { label: "Entries",      value: expenses.length,                         sub: "expenses logged" },
    { label: "Avg / Entry",  value: expenses.length ? fmt(stats.avg) : "—", sub: "per expense" },
    { label: "Top Category", value: stats.top ? stats.top[0] : "—",         sub: stats.top ? fmt(stats.top[1]) : "no data", color: stats.top ? CAT_COLORS[stats.top[0]] : null },
  ];

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 1, background: "var(--border)", border: "1px solid var(--border)", borderRadius: 6, overflow: "hidden", marginBottom: 32 }}>
      {cards.map((c, i) => (
        <div key={i} style={{ background: "var(--surface)", padding: "18px 20px", display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={S.label}>{c.label}</span>
          <span style={{ fontFamily: "var(--display)", fontSize: "1.4rem", fontWeight: 800, lineHeight: 1.1, color: c.color || "var(--red)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {c.value}
          </span>
          <span style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--text3)" }}>{c.sub}</span>
        </div>
      ))}
    </div>
  );
}

function CategoryChart({ expenses }) {
  const [view, setView] = useState("pie");

  const data = useMemo(() => {
    const map = {};
    expenses.forEach((e) => { map[e.category] = (map[e.category] || 0) + e.amount; });
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value]) => ({ name, value, color: CAT_COLORS[name] }));
  }, [expenses]);

  const total = data.reduce((s, c) => s + c.value, 0);

  if (!data.length) {
    return <div style={{ padding: 20, textAlign: "center", color: "var(--text3)", fontFamily: "var(--mono)", fontSize: 11 }}>No data yet</div>;
  }

  const tooltipStyle = { background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 4, fontFamily: "var(--mono)", fontSize: 11 };

  return (
    <div>
      <div style={{ display: "flex", gap: 4, marginBottom: 20 }}>
        {[["pie", "Donut"], ["bar", "Bar"]].map(([k, l]) => (
          <button
            key={k}
            onClick={() => setView(k)}
            style={{ fontFamily: "var(--mono)", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", padding: "4px 10px", border: "1px solid var(--border)", borderRadius: 3, cursor: "pointer", background: view === k ? "var(--red)" : "transparent", color: view === k ? "#fff" : "var(--text2)", transition: "all 0.15s" }}
          >
            {l}
          </button>
        ))}
      </div>

      {view === "pie" ? (
        <>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2}>
                {data.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip formatter={(v) => [fmt(v)]} contentStyle={tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>

          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 16 }}>
            {data.map((c) => (
              <div key={c.name} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: c.color, flexShrink: 0 }} />
                <span style={{ flex: 1, fontSize: 12, color: "var(--text)" }}>{c.name}</span>
                <div style={{ width: 48, height: 3, background: "var(--surface3)", borderRadius: 2, overflow: "hidden" }}>
                  <div style={{ width: `${Math.round(c.value / total * 100)}%`, height: "100%", background: c.color, borderRadius: 2 }} />
                </div>
                <span style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--text2)", minWidth: 80, textAlign: "right" }}>
                  {fmt(c.value)}
                </span>
              </div>
            ))}
          </div>
        </>
      ) : (
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={data} margin={{ top: 0, right: 0, left: 0, bottom: 50 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="name" tick={{ fill: "var(--text2)", fontSize: 9, fontFamily: "var(--mono)" }} angle={-35} textAnchor="end" interval={0} />
            <YAxis tick={{ fill: "var(--text2)", fontSize: 9, fontFamily: "var(--mono)" }} tickFormatter={(v) => v >= 1000 ? `${Math.round(v / 1000)}k` : v} width={36} />
            <Tooltip formatter={(v) => [fmt(v), "Amount"]} contentStyle={tooltipStyle} />
            <Bar dataKey="value" radius={[3, 3, 0, 0]}>
              {data.map((entry, i) => <Cell key={i} fill={entry.color} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

export default function App() {
  const { expenses, add, update, remove } = useExpenses();
  const { toasts, push: toast }           = useToast();

  const [editTarget,   setEditTarget]   = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [showAdd,      setShowAdd]      = useState(false);
  const [tab,          setTab]          = useState("list");

  const [activeCat, setActiveCat] = useState("all");
  const [search,    setSearch]    = useState("");

  const availableCats = useMemo(
    () => ["all", ...CATEGORIES.filter((c) => expenses.some((e) => e.category === c))],
    [expenses]
  );

  const filtered = useMemo(() =>
    expenses
      .filter((e) => {
        if (activeCat !== "all" && e.category !== activeCat) return false;
        if (search && !e.title.toLowerCase().includes(search.toLowerCase()) && !e.notes?.toLowerCase().includes(search.toLowerCase())) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date)),
    [expenses, activeCat, search]
  );

  function handleAdd(data)    { add(data);                   setShowAdd(false);      toast("Expense added"); }
  function handleEdit(data)   { update(editTarget.id, data); setEditTarget(null);    toast("Expense updated"); }
  function handleDelete()     { remove(deleteTarget.id);     setDeleteTarget(null);  toast("Deleted", "error"); }

  const totalFiltered = filtered.reduce((s, e) => s + e.amount, 0);

  return (
    <div style={{ minHeight: "100vh", fontFamily: "var(--body)" }}>

      <header style={{ borderBottom: "1px solid var(--border)", padding: "20px 24px", display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <div style={S.eyebrow}>Personal Finance</div>
          <h1 style={{ fontFamily: "var(--display)", fontWeight: 800, fontSize: "2.2rem", lineHeight: 1, color: "var(--text)" }}>
            Ledger<span style={{ color: "var(--red)" }}>.</span>
          </h1>
          <div style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--text3)", marginTop: 4 }}>
            {new Date().toLocaleDateString("en-GB", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
          </div>
        </div>
        <button onClick={() => setShowAdd(true)} style={S.btnAdd}>
          <Icons.Plus />
          New Entry
        </button>
      </header>

      <div style={{ padding: "24px 24px 80px" }}>

        <SummaryCards expenses={expenses} />

        <div style={{ display: "flex", borderBottom: "1px solid var(--border)", marginBottom: 24 }}>
          {[["list", "Expenses", Icons.List], ["chart", "Analytics", Icons.Chart]].map(([k, l, Ico]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              style={{
                fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase",
                padding: "10px 18px", border: "none",
                borderBottom: tab === k ? "2px solid var(--red)" : "2px solid transparent",
                background: "transparent", color: tab === k ? "var(--red)" : "var(--text2)",
                cursor: "pointer", transition: "all 0.15s", marginBottom: -1,
                display: "flex", alignItems: "center", gap: 6,
              }}
            >
              <Ico /> {l}
            </button>
          ))}
        </div>

        {tab === "list" && (
          <div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
              {availableCats.map((c) => (
                <button
                  key={c}
                  onClick={() => setActiveCat(c)}
                  style={{
                    fontFamily: "var(--mono)", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase",
                    padding: "4px 12px", border: "1px solid var(--border)", borderRadius: 3, cursor: "pointer",
                    background: activeCat === c ? "var(--red)" : "transparent",
                    color:      activeCat === c ? "#fff"       : "var(--text2)",
                    transition: "all 0.15s",
                  }}
                >
                  {c === "all" ? "All" : c}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
              <div style={{ flex: 1, position: "relative" }}>
                <span style={{ position: "absolute", left: 9, top: "50%", transform: "translateY(-50%)", color: "var(--text3)", pointerEvents: "none", display: "flex" }}>
                  <Icons.Search />
                </span>
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search expenses…"
                  style={{ ...S.input, paddingLeft: 30 }}
                />
              </div>
            </div>

            <div style={S.eyebrow}>
              {filtered.length} {filtered.length === 1 ? "entry" : "entries"}
            </div>

            {filtered.length === 0 ? (
              <div style={{ textAlign: "center", padding: "48px 20px", border: "1px dashed var(--border)", borderRadius: 6, background: "var(--surface)", marginTop: 12 }}>
                <div style={{ fontSize: "2.5rem", marginBottom: 12, opacity: 0.2 }}>📒</div>
                <p style={{ fontFamily: "var(--display)", fontStyle: "italic", color: "var(--text3)", fontSize: 14 }}>
                  {expenses.length ? "No expenses match your filters." : "Start by recording your first entry."}
                </p>
              </div>
            ) : (
              <div style={{ borderRadius: 6, overflow: "hidden", border: "1px solid var(--border)", marginTop: 12 }}>
                {filtered.map((e) => (
                  <ExpenseItem
                    key={e.id}
                    expense={e}
                    onEdit={setEditTarget}
                    onDelete={setDeleteTarget}
                  />
                ))}
                <div style={{ borderTop: "1px solid var(--border)", background: "var(--surface2)", padding: "10px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={S.eyebrow}>{filtered.length} expenses</span>
                  <span style={{ fontFamily: "var(--display)", fontWeight: 800, fontSize: "1.1rem", color: "var(--red)" }}>
                    {fmt(totalFiltered)}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "chart" && (
          <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 6, padding: 24 }}>
            <h2 style={{ fontFamily: "var(--display)", fontWeight: 700, fontSize: 18, marginBottom: 20, color: "var(--text)" }}>
              Spending by Category
            </h2>
            <CategoryChart expenses={expenses} />
          </div>
        )}
      </div>

      <Modal open={showAdd} title="Record New Expense" onClose={() => setShowAdd(false)}>
        <ExpenseForm mode="add" onSave={handleAdd} onCancel={() => setShowAdd(false)} />
      </Modal>

      <Modal open={!!editTarget} title="Edit Expense" onClose={() => setEditTarget(null)}>
        {editTarget && (
          <ExpenseForm mode="edit" initial={editTarget} onSave={handleEdit} onCancel={() => setEditTarget(null)} />
        )}
      </Modal>

      <Modal open={!!deleteTarget} title="Delete Entry" onClose={() => setDeleteTarget(null)}>
        {deleteTarget && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <p style={{ fontSize: 13, color: "var(--text2)", lineHeight: 1.6 }}>
              Are you sure you want to delete{" "}
              <strong style={{ color: "var(--text)" }}>{deleteTarget.title}</strong>?
              This cannot be undone.
            </p>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => setDeleteTarget(null)} style={S.btnSecondary}>Cancel</button>
              <button onClick={handleDelete} style={{ ...S.btnPrimary, flex: 1 }}>Delete</button>
            </div>
          </div>
        )}
      </Modal>

      <ToastBar toasts={toasts} />
    </div>
  );
}

const S = {
  eyebrow: {
    fontFamily: "var(--mono)", fontSize: 9, letterSpacing: "0.2em",
    textTransform: "uppercase", color: "var(--text3)", marginBottom: 10,
  },
  label: {
    fontFamily: "var(--mono)", fontSize: 9, letterSpacing: "0.2em",
    textTransform: "uppercase", color: "var(--text2)", fontWeight: 500,
  },
  fieldError: {
    fontFamily: "var(--mono)", fontSize: 9, color: "var(--red)", letterSpacing: "0.05em",
  },
  input: {
    background: "var(--surface2)", border: "1px solid var(--border)",
    borderRadius: 4, padding: "8px 10px", fontSize: 13,
    color: "var(--text)", outline: "none", width: "100%",
    fontFamily: "inherit", transition: "border-color 0.15s",
  },
  btnPrimary: {
    padding: "9px 16px", background: "var(--red)", border: "none",
    borderRadius: 4, cursor: "pointer", fontFamily: "var(--mono)",
    fontSize: 10, letterSpacing: "0.15em", textTransform: "uppercase",
    color: "#fff", fontWeight: 500, transition: "all 0.15s",
  },
  btnSecondary: {
    padding: "9px 16px", background: "transparent",
    border: "1px solid var(--border)", borderRadius: 4, cursor: "pointer",
    fontFamily: "var(--mono)", fontSize: 10, letterSpacing: "0.1em",
    textTransform: "uppercase", color: "var(--text2)", transition: "all 0.15s",
    flexShrink: 0,
  },
  btnAdd: {
    display: "inline-flex", alignItems: "center", gap: 8,
    background: "var(--red)", color: "#fff",
    fontFamily: "var(--mono)", fontSize: 11, letterSpacing: "0.12em",
    textTransform: "uppercase", padding: "9px 18px",
    border: "none", borderRadius: 4, cursor: "pointer",
    fontWeight: 500, whiteSpace: "nowrap",
  },
  iconBtn: {
    background: "transparent", border: "none", cursor: "pointer",
    color: "var(--text2)", display: "flex", padding: 4,
  },
  backdrop: {
    position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)",
    display: "flex", alignItems: "center", justifyContent: "center",
    padding: 16, zIndex: 100,
  },
  modal: {
    background: "var(--surface)", border: "1px solid var(--border)",
    borderRadius: 8, width: "100%", maxWidth: 460,
    maxHeight: "90vh", overflowY: "auto",
    boxShadow: "0 24px 64px rgba(0,0,0,0.5)",
  },
  modalHeader: {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "16px 20px", borderBottom: "1px solid var(--border)",
    position: "sticky", top: 0, background: "var(--surface)", zIndex: 1,
  },
  toast: {
    background: "var(--surface3)", border: "1px solid var(--border)",
    borderLeftWidth: 3, borderRadius: 4,
    padding: "10px 16px", fontFamily: "var(--mono)", fontSize: 11,
    display: "flex", alignItems: "center", gap: 8, color: "var(--text)",
    boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
  },
};