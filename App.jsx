import { useState, useEffect } from "react";
import { supabase } from "./supabase";

const PROFESSIONALS = [
  { id: 1, name: "Nayara", role: "Cabeleireira", color: "#C084A0", emoji: "💇" },
  { id: 2, name: "Nail Designer", role: "Nail Designer", color: "#A78BCA", emoji: "💅" },
  { id: 3, name: "Lash Designer", role: "Lash Designer", color: "#7BAFD4", emoji: "👁️" },
];
const SERVICES = {
  1: ["Corte", "Tintura", "Luzes", "Hidratação", "Escova"],
  2: ["Manicure", "Pedicure", "Gel", "Fibra de vidro", "Unhas decoradas"],
  3: ["Extensão de cílios", "Design de sobrancelha", "Henna", "Laminação"],
};
const NAV = [
  { id: "dashboard", label: "Dashboard", icon: "📊" },
  { id: "agenda", label: "Agenda", icon: "📅" },
  { id: "clientes", label: "Clientes", icon: "👩" },
  { id: "financeiro", label: "Financeiro", icon: "💰" },
  { id: "estoque", label: "Estoque", icon: "📦" },
];

const EMPTY_FIN = { tipo: "entrada", descricao: "", valor: "", profissional: "—", data: "" };
const EMPTY_STOCK = { nome: "", categoria: "", quantidade: "", minimo: "", unidade: "unid." };

export default function App() {
  const [page, setPage] = useState("dashboard");
  const [appointments, setAppointments] = useState([]);
  const [clients, setClients] = useState([]);
  const [stock, setStock] = useState([]);
  const [financial, setFinancial] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [filterProf, setFilterProf] = useState(0);

  // Agenda
  const [showNewAppt, setShowNewAppt] = useState(false);
  const [newAppt, setNewAppt] = useState({ client: "", service: "", profId: 1, time: "", value: "" });

  // Clientes
  const [showNewClient, setShowNewClient] = useState(false);
  const [newClient, setNewClient] = useState({ name: "", phone: "" });

  // Financeiro — criar e editar
  const [showNewFin, setShowNewFin] = useState(false);
  const [newFin, setNewFin] = useState(EMPTY_FIN);
  const [editFin, setEditFin] = useState(null);

  // Estoque — criar e editar
  const [showNewStock, setShowNewStock] = useState(false);
  const [newStock, setNewStock] = useState(EMPTY_STOCK);
  const [editStock, setEditStock] = useState(null);

  // Toast
  const [toast, setToast] = useState(null);
  const showToast = (msg, type = "ok") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2500);
  };

  useEffect(() => { loadAll(); }, []);

  async function loadAll() {
    setLoading(true);
    const [appts, cls, stk, fin] = await Promise.all([
      supabase.from("agendamentos").select("*").order("data_hora"),
      supabase.from("clientes").select("*").order("nome"),
      supabase.from("estoque").select("*").order("nome"),
      supabase.from("financeiro").select("*").order("criado_em", { ascending: false }),
    ]);
    setAppointments(appts.data || []);
    setClients(cls.data || []);
    setStock(stk.data || []);
    setFinancial(fin.data || []);
    setLoading(false);
  }

  // ── Agendamentos ──────────────────────────────────────────
  const confirmAppt = async (id) => {
    await supabase.from("agendamentos").update({ status: "confirmado" }).eq("id", id);
    setAppointments(prev => prev.map(a => a.id === id ? { ...a, status: "confirmado" } : a));
    showToast("Agendamento confirmado!");
  };
  const cancelAppt = async (id) => {
    await supabase.from("agendamentos").delete().eq("id", id);
    setAppointments(prev => prev.filter(a => a.id !== id));
    showToast("Agendamento removido", "warn");
  };
  const addAppt = async () => {
    if (!newAppt.client || !newAppt.time) return;
    const today = new Date().toISOString().slice(0, 10);
    const insert = {
      cliente_nome: newAppt.client,
      servico: newAppt.service || SERVICES[newAppt.profId][0],
      profissional_id: Number(newAppt.profId),
      data_hora: `${today} ${newAppt.time}`,
      status: "pendente",
      valor: Number(newAppt.value) || 0,
    };
    const { data } = await supabase.from("agendamentos").insert(insert).select().single();
    if (data) { setAppointments(prev => [...prev, data]); showToast("Agendamento criado!"); }
    setNewAppt({ client: "", service: "", profId: 1, time: "", value: "" });
    setShowNewAppt(false);
  };

  // ── Clientes ──────────────────────────────────────────────
  const addClient = async () => {
    if (!newClient.name) return;
    const { data } = await supabase.from("clientes").insert({ nome: newClient.name, telefone: newClient.phone, total_gasto: 0 }).select().single();
    if (data) { setClients(prev => [...prev, data]); showToast("Cliente cadastrada!"); }
    setNewClient({ name: "", phone: "" });
    setShowNewClient(false);
  };

  // ── Financeiro ────────────────────────────────────────────
  const addFin = async () => {
    if (!newFin.descricao || !newFin.valor) return;
    const today = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
    const insert = { ...newFin, valor: Number(newFin.valor), data: newFin.data || today };
    const { data } = await supabase.from("financeiro").insert(insert).select().single();
    if (data) { setFinancial(prev => [data, ...prev]); showToast("Lançamento adicionado!"); }
    setNewFin(EMPTY_FIN);
    setShowNewFin(false);
  };
  const saveEditFin = async () => {
    if (!editFin) return;
    await supabase.from("financeiro").update({ tipo: editFin.tipo, descricao: editFin.descricao, valor: Number(editFin.valor), profissional: editFin.profissional, data: editFin.data }).eq("id", editFin.id);
    setFinancial(prev => prev.map(f => f.id === editFin.id ? { ...f, ...editFin, valor: Number(editFin.valor) } : f));
    showToast("Lançamento atualizado!");
    setEditFin(null);
  };
  const deleteFin = async (id) => {
    await supabase.from("financeiro").delete().eq("id", id);
    setFinancial(prev => prev.filter(f => f.id !== id));
    showToast("Lançamento removido", "warn");
  };

  // ── Estoque ───────────────────────────────────────────────
  const addStock = async () => {
    if (!newStock.nome || newStock.quantidade === "") return;
    const insert = { ...newStock, quantidade: Number(newStock.quantidade), minimo: Number(newStock.minimo) || 1 };
    const { data } = await supabase.from("estoque").insert(insert).select().single();
    if (data) { setStock(prev => [...prev, data]); showToast("Produto adicionado!"); }
    setNewStock(EMPTY_STOCK);
    setShowNewStock(false);
  };
  const saveEditStock = async () => {
    if (!editStock) return;
    const upd = { nome: editStock.nome, categoria: editStock.categoria, quantidade: Number(editStock.quantidade), minimo: Number(editStock.minimo), unidade: editStock.unidade };
    await supabase.from("estoque").update(upd).eq("id", editStock.id);
    setStock(prev => prev.map(s => s.id === editStock.id ? { ...s, ...upd } : s));
    showToast("Estoque atualizado!");
    setEditStock(null);
  };
  const deleteStock = async (id) => {
    await supabase.from("estoque").delete().eq("id", id);
    setStock(prev => prev.filter(s => s.id !== id));
    showToast("Produto removido", "warn");
  };

  // ── Cálculos ──────────────────────────────────────────────
  const totalHoje = appointments.filter(a => a.status === "confirmado").reduce((s, a) => s + (a.valor || 0), 0);
  const totalMes = financial.filter(f => f.tipo === "entrada").reduce((s, f) => s + (f.valor || 0), 0);
  const totalSaida = financial.filter(f => f.tipo === "saida").reduce((s, f) => s + (f.valor || 0), 0);
  const stockAlerts = stock.filter(s => s.quantidade < s.minimo);
  const filteredAppts = filterProf === 0 ? appointments : appointments.filter(a => a.profissional_id === filterProf);

  const isMobile = window.innerWidth < 768;

  // ── Y2K Design System ──────────────────────────────────────
  const Y2K = {
    bg: "linear-gradient(135deg, #ffe0f7 0%, #e0d4ff 40%, #d4f0ff 100%)",
    sidebar: "linear-gradient(180deg, #2a003e 0%, #1a0030 60%, #0d001f 100%)",
    sidebarBorder: "1px solid #ff66cc55",
    accent1: "#ff33cc",
    accent2: "#cc33ff",
    accent3: "#33ccff",
    neonPink: "#ff33cc",
    neonPurple: "#cc33ff",
    neonBlue: "#33ccff",
    neonGreen: "#33ffcc",
    chrome: "linear-gradient(180deg, #fff 0%, #e0e0ff 40%, #b0b8ff 100%)",
    cardBg: "rgba(255,255,255,0.55)",
    cardBorder: "1.5px solid rgba(255,100,220,0.35)",
    cardShadow: "0 4px 24px #cc33ff22, 0 1px 0 #fff inset",
    glowPink: "0 0 12px #ff33cc88, 0 2px 24px #ff33cc33",
    glowBlue: "0 0 12px #33ccff88, 0 2px 24px #33ccff33",
    glowPurple: "0 0 12px #cc33ff88, 0 2px 24px #cc33ff33",
    font: "'Trebuchet MS', 'Comic Sans MS', sans-serif",
    fontTitle: "'Impact', 'Arial Black', sans-serif",
  };

  const s = {
    wrap: { minHeight: "100vh", background: Y2K.bg, fontFamily: Y2K.font, display: "flex", position: "relative" },
    overlay: { position: "fixed", inset: 0, background: "#2200440a", backdropFilter: "blur(2px)", zIndex: 40, display: sidebarOpen ? "block" : "none" },
    sidebar: {
      width: 220, background: Y2K.sidebar, display: "flex", flexDirection: "column", minHeight: "100vh",
      position: isMobile ? "fixed" : "relative", zIndex: 50,
      left: isMobile ? (sidebarOpen ? 0 : -220) : 0, transition: "left .25s", top: 0, bottom: 0,
      borderRight: Y2K.sidebarBorder, boxShadow: "4px 0 32px #ff33cc22",
    },
    logo: { padding: "28px 20px 20px", borderBottom: "1px solid #ff33cc33", background: "linear-gradient(180deg,#3a005a,transparent)" },
    logoTop: { fontSize: 10, color: Y2K.neonPink, letterSpacing: 4, textTransform: "uppercase", marginBottom: 4, textShadow: "0 0 8px #ff33cc" },
    logoName: { fontSize: 16, color: "#fff", fontFamily: Y2K.fontTitle, letterSpacing: 1, lineHeight: 1.2, textShadow: `0 0 12px ${Y2K.neonPurple}` },
    navItem: (active) => ({
      display: "flex", alignItems: "center", gap: 10, padding: "11px 20px", cursor: "pointer",
      background: active ? "linear-gradient(90deg,#ff33cc33,#cc33ff22)" : "transparent",
      color: active ? Y2K.neonPink : "#d4aaee",
      fontSize: 13, fontWeight: active ? 700 : 400, transition: "all .15s",
      borderLeft: active ? `3px solid ${Y2K.neonPink}` : "3px solid transparent",
      textShadow: active ? `0 0 8px ${Y2K.neonPink}` : "none",
    }),
    mobileHeader: { display: isMobile ? "flex" : "none", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", background: "linear-gradient(90deg,#2a003e,#1a0030)", position: "sticky", top: 0, zIndex: 30, boxShadow: `0 2px 16px ${Y2K.neonPink}44` },
    main: { flex: 1, padding: isMobile ? "20px 14px" : "30px 36px", overflowY: "auto" },
    pageTitle: { fontSize: 24, fontFamily: Y2K.fontTitle, color: "#2a003e", letterSpacing: 2, marginBottom: 2, textTransform: "uppercase", textShadow: `1px 1px 0 ${Y2K.neonPink}66` },
    subtitle: { fontSize: 12, color: "#9966bb", marginBottom: 22, letterSpacing: 1 },
    grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12, marginBottom: 22 },
    card: (a) => ({
      background: Y2K.cardBg, borderRadius: 16, padding: "16px 18px",
      border: `2px solid ${a}88`,
      boxShadow: `0 4px 20px ${a}33, 0 1px 0 #fff8 inset`,
      backdropFilter: "blur(8px)",
      position: "relative", overflow: "hidden",
    }),
    cardVal: { fontSize: 26, fontFamily: Y2K.fontTitle, color: "#2a003e", marginBottom: 2, letterSpacing: 1 },
    cardLabel: { fontSize: 10, color: "#9966bb", textTransform: "uppercase", letterSpacing: 2, fontWeight: 700 },
    section: {
      background: Y2K.cardBg, borderRadius: 18, padding: "18px 20px", marginBottom: 18,
      border: Y2K.cardBorder, boxShadow: Y2K.cardShadow, backdropFilter: "blur(10px)",
    },
    sectionTitle: { fontSize: 13, fontFamily: Y2K.fontTitle, color: "#2a003e", letterSpacing: 2, marginBottom: 14, textTransform: "uppercase", textShadow: `0 0 8px ${Y2K.neonPurple}44` },
    row: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #ff33cc1a", flexWrap: "wrap", gap: 6 },
    badge: (c) => ({ background: c + "22", color: c, fontSize: 10, fontWeight: 700, borderRadius: 20, padding: "2px 10px", border: `1px solid ${c}55`, letterSpacing: 1, textTransform: "uppercase" }),
    btn: (c) => ({
      background: `linear-gradient(135deg, ${c}, ${c}cc)`,
      color: "#fff", border: `1.5px solid ${c}`, borderRadius: 20,
      padding: "8px 18px", fontSize: 12, fontWeight: 700, cursor: "pointer",
      boxShadow: `0 0 10px ${c}66`, letterSpacing: 1, textTransform: "uppercase",
      textShadow: "0 1px 2px #0004",
    }),
    btnSm: (c) => ({
      background: `linear-gradient(135deg, ${c}, ${c}bb)`,
      color: "#fff", border: `1px solid ${c}`, borderRadius: 20,
      padding: "3px 10px", fontSize: 11, cursor: "pointer", fontWeight: 700,
      boxShadow: `0 0 6px ${c}55`,
    }),
    btnOutline: {
      background: "transparent", border: `1.5px solid ${Y2K.neonPink}`,
      color: Y2K.neonPink, borderRadius: 20, padding: "8px 18px",
      fontSize: 12, fontWeight: 700, cursor: "pointer",
      boxShadow: Y2K.glowPink, letterSpacing: 1,
    },
    iconBtn: (c) => ({ background: c + "22", color: c, border: `1px solid ${c}55`, borderRadius: 8, padding: "5px 8px", cursor: "pointer", fontSize: 13 }),
    input: {
      border: `1.5px solid ${Y2K.neonPurple}55`, borderRadius: 12, padding: "9px 14px",
      fontSize: 13, width: "100%", outline: "none", color: "#2a003e",
      background: "rgba(255,255,255,0.7)", boxSizing: "border-box",
      boxShadow: "0 0 0 0 transparent", fontFamily: Y2K.font,
    },
    select: {
      border: `1.5px solid ${Y2K.neonPurple}55`, borderRadius: 12, padding: "9px 14px",
      fontSize: 13, width: "100%", outline: "none", color: "#2a003e",
      background: "rgba(255,255,255,0.7)", boxSizing: "border-box", fontFamily: Y2K.font,
    },
    modal: { position: "fixed", inset: 0, background: "#2200448a", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 16 },
    modalBox: {
      background: "linear-gradient(135deg,#fff0fb,#f0e8ff,#e8f8ff)",
      borderRadius: 20, padding: 26, width: "100%", maxWidth: 400,
      boxShadow: `0 8px 40px ${Y2K.neonPurple}44, 0 2px 0 #fff inset`,
      border: `2px solid ${Y2K.neonPink}55`, maxHeight: "90vh", overflowY: "auto",
    },
    modalTitle: { fontFamily: Y2K.fontTitle, fontSize: 18, marginBottom: 16, color: "#2a003e", letterSpacing: 2, textTransform: "uppercase" },
    formCol: { display: "flex", flexDirection: "column", gap: 10 },
    formRow: { display: "flex", gap: 10 },
    profChip: (active, color) => ({
      padding: "5px 14px", borderRadius: 20, fontSize: 12, fontWeight: 700, cursor: "pointer",
      background: active ? `linear-gradient(135deg,${color},${color}bb)` : "rgba(255,255,255,0.5)",
      color: active ? "#fff" : "#9966bb",
      border: active ? `1.5px solid ${color}` : "1.5px solid #cc33ff33",
      marginRight: 8, marginBottom: 8,
      boxShadow: active ? `0 0 10px ${color}66` : "none",
    }),
    alertBadge: { background: "#ff003322", color: "#cc0033", fontSize: 10, fontWeight: 700, borderRadius: 20, padding: "2px 10px", border: "1px solid #ff003355", letterSpacing: 1 },
    okBadge: { background: "#00ffcc22", color: "#006644", fontSize: 10, fontWeight: 700, borderRadius: 20, padding: "2px 10px", border: "1px solid #00ffcc55", letterSpacing: 1 },
    tag: (c) => ({ display: "inline-block", background: c + "22", color: c, fontSize: 10, borderRadius: 10, padding: "2px 9px", marginRight: 4, border: `1px solid ${c}44` }),
    toastBox: (type) => ({
      position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)",
      background: type === "warn" ? "linear-gradient(135deg,#ffe066,#ffaa00)" : "linear-gradient(135deg,#66ffcc,#00ccaa)",
      color: type === "warn" ? "#5a3000" : "#003322",
      borderRadius: 20, padding: "10px 24px", fontWeight: 700, fontSize: 13,
      zIndex: 999, boxShadow: type === "warn" ? "0 0 20px #ffaa0066" : "0 0 20px #00ffcc66",
      whiteSpace: "nowrap", letterSpacing: 1, border: "1.5px solid #fff8",
    }),
  };

  const navClick = (id) => { setPage(id); setSidebarOpen(false); };

  if (loading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg,#ffe0f7,#e0d4ff,#d4f0ff)", flexDirection: "column", gap: 14 }}>
      <div style={{ fontSize: 48, filter: "drop-shadow(0 0 12px #ff33cc)" }}>🌸</div>
      <div style={{ color: "#cc33ff", fontWeight: 700, fontFamily: "'Impact', sans-serif", fontSize: 18, letterSpacing: 4, textTransform: "uppercase", textShadow: "0 0 16px #cc33ff88" }}>Nayara Beauty</div>
      <div style={{ color: "#ff33cc", fontSize: 12, letterSpacing: 2 }}>✦ carregando... ✦</div>
    </div>
  );

  return (
    <div style={s.wrap}>
      {toast && <div style={s.toastBox(toast.type)}>{toast.type === "warn" ? "⚠️" : "✅"} {toast.msg}</div>}
      <div style={s.overlay} onClick={() => setSidebarOpen(false)} />

      {/* Sidebar */}
      <div style={s.sidebar}>
        <div style={s.logo}>
          <div style={s.logoTop}>Beauty Studio</div>
          <div style={s.logoName}>Nayara Oliveira</div>
        </div>
        <div style={{ padding: "14px 0", flex: 1 }}>
          {NAV.map(n => (
            <div key={n.id} style={s.navItem(page === n.id)} onClick={() => navClick(n.id)}>
              <span>{n.icon}</span> {n.label}
            </div>
          ))}
        </div>
        <div style={{ padding: "14px 20px", borderTop: "1px solid #ff33cc33", background: "linear-gradient(0deg,#3a005a,transparent)" }}>
          <div style={{ fontSize: 9, color: "#ff33cc99", letterSpacing: 3, textTransform: "uppercase" }}>✦ sistema de gestão ✦</div>
          <div style={{ fontSize: 13, color: Y2K.neonPink, fontWeight: 700, fontFamily: Y2K.fontTitle, letterSpacing: 1, textShadow: "0 0 8px #ff33cc" }}>Nayara Beauty 🌸</div>
        </div>
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        {/* Header mobile */}
        <div style={s.mobileHeader}>
          <button style={{ background: "none", border: "none", color: Y2K.neonPink, fontSize: 22, cursor: "pointer", textShadow: "0 0 8px #ff33cc" }} onClick={() => setSidebarOpen(true)}>☰</button>
          <span style={{ color: "#fff", fontWeight: 700, fontSize: 14, fontFamily: Y2K.fontTitle, letterSpacing: 2, textShadow: `0 0 10px ${Y2K.neonPurple}` }}>🌸 NAYARA BEAUTY</span>
          <div style={{ width: 30 }} />
        </div>

        <div style={s.main}>

          {/* ── DASHBOARD ── */}
          {page === "dashboard" && (
            <>
              <div style={s.pageTitle}>Bom dia, Nayara! 🌸</div>
              <div style={s.subtitle}>{new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div>
              <div style={s.grid}>
                <div style={s.card("#C084A0")}><div style={s.cardVal}>R$ {totalHoje}</div><div style={s.cardLabel}>Faturamento hoje</div></div>
                <div style={s.card("#A78BCA")}><div style={s.cardVal}>{appointments.length}</div><div style={s.cardLabel}>Agendamentos</div></div>
                <div style={s.card("#7BAFD4")}><div style={s.cardVal}>{clients.length}</div><div style={s.cardLabel}>Clientes</div></div>
                <div style={s.card(stockAlerts.length > 0 ? "#EF4444" : "#10B981")}><div style={s.cardVal}>{stockAlerts.length}</div><div style={s.cardLabel}>Alertas estoque</div></div>
              </div>
              <div style={s.section}>
                <div style={s.sectionTitle}>📅 Agenda de hoje</div>
                {appointments.slice(0, 5).map(a => {
                  const prof = PROFESSIONALS.find(p => p.id === a.profissional_id);
                  return (
                    <div key={a.id} style={s.row}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={{ fontSize: 20 }}>{prof?.emoji}</span>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 14, color: "#2D1F2E" }}>{a.cliente_nome}</div>
                          <div style={{ fontSize: 12, color: "#9b8aa0" }}>{a.servico} · {prof?.name} · {a.data_hora?.slice(11, 16)}</div>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <span style={{ fontWeight: 700 }}>R$ {a.valor}</span>
                        <span style={s.badge(a.status === "confirmado" ? "#10B981" : "#F59E0B")}>{a.status}</span>
                      </div>
                    </div>
                  );
                })}
                <div style={{ marginTop: 14 }}><button style={s.btnOutline} onClick={() => setPage("agenda")}>Ver agenda completa →</button></div>
              </div>
              <div style={s.section}>
                <div style={s.sectionTitle}>👩‍💼 Equipe</div>
                <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                  {PROFESSIONALS.map(p => {
                    const count = appointments.filter(a => a.profissional_id === p.id).length;
                    const rev = appointments.filter(a => a.profissional_id === p.id && a.status === "confirmado").reduce((t, a) => t + (a.valor || 0), 0);
                    return (
                      <div key={p.id} style={{ flex: 1, minWidth: 130, background: p.color + "15", borderRadius: 12, padding: "14px 16px", borderLeft: `4px solid ${p.color}` }}>
                        <div style={{ fontSize: 22 }}>{p.emoji}</div>
                        <div style={{ fontWeight: 700, color: "#2D1F2E", marginTop: 6 }}>{p.name}</div>
                        <div style={{ fontSize: 12, color: "#9b8aa0" }}>{p.role}</div>
                        <div style={{ marginTop: 8, fontSize: 13 }}>
                          <span style={{ fontWeight: 700, color: p.color }}>R$ {rev}</span>
                          <span style={{ color: "#9b8aa0", marginLeft: 6 }}>{count} atend.</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              {stockAlerts.length > 0 && (
                <div style={{ ...s.section, borderLeft: "4px solid #EF4444" }}>
                  <div style={s.sectionTitle}>⚠️ Estoque baixo</div>
                  {stockAlerts.map(item => (
                    <div key={item.id} style={s.row}>
                      <span style={{ fontSize: 14, color: "#2D1F2E" }}>{item.nome}</span>
                      <span style={s.alertBadge}>{item.quantidade} {item.unidade} restante(s)</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* ── AGENDA ── */}
          {page === "agenda" && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, flexWrap: "wrap", gap: 10 }}>
                <div><div style={s.pageTitle}>Agenda</div><div style={s.subtitle}>Gerencie os horários</div></div>
                <button style={s.btn("#C084A0")} onClick={() => setShowNewAppt(true)}>+ Novo</button>
              </div>
              <div style={{ marginBottom: 16, display: "flex", flexWrap: "wrap" }}>
                <button style={s.profChip(filterProf === 0, "#C084A0")} onClick={() => setFilterProf(0)}>Todas</button>
                {PROFESSIONALS.map(p => <button key={p.id} style={s.profChip(filterProf === p.id, p.color)} onClick={() => setFilterProf(p.id)}>{p.emoji} {p.name}</button>)}
              </div>
              <div style={s.section}>
                {filteredAppts.length === 0 && <div style={{ color: "#9b8aa0", textAlign: "center", padding: 20 }}>Nenhum agendamento</div>}
                {filteredAppts.map(a => {
                  const prof = PROFESSIONALS.find(p => p.id === a.profissional_id);
                  return (
                    <div key={a.id} style={s.row}>
                      <div style={{ display: "flex", gap: 10 }}>
                        <div style={{ width: 40, height: 40, borderRadius: 10, background: prof?.color + "22", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>{prof?.emoji}</div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 14, color: "#2D1F2E" }}>{a.cliente_nome}</div>
                          <div style={{ fontSize: 12, color: "#9b8aa0" }}>{a.servico} · <span style={{ color: prof?.color, fontWeight: 600 }}>{prof?.name}</span> · {a.data_hora?.slice(11, 16)}</div>
                          <div style={{ fontSize: 12, color: "#9b8aa0" }}>R$ {a.valor}</div>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                        <span style={s.badge(a.status === "confirmado" ? "#10B981" : "#F59E0B")}>{a.status}</span>
                        {a.status === "pendente" && <button style={s.btnSm("#10B981")} onClick={() => confirmAppt(a.id)}>Confirmar</button>}
                        <button style={s.btnSm("#EF4444")} onClick={() => cancelAppt(a.id)}>Remover</button>
                      </div>
                    </div>
                  );
                })}
              </div>
              {showNewAppt && (
                <div style={s.modal}>
                  <div style={s.modalBox}>
                    <div style={s.modalTitle}>Novo agendamento</div>
                    <div style={s.formCol}>
                      <input style={s.input} placeholder="Nome da cliente" value={newAppt.client} onChange={e => setNewAppt(p => ({ ...p, client: e.target.value }))} />
                      <select style={s.select} value={newAppt.profId} onChange={e => setNewAppt(p => ({ ...p, profId: e.target.value, service: "" }))}>
                        {PROFESSIONALS.map(p => <option key={p.id} value={p.id}>{p.emoji} {p.name}</option>)}
                      </select>
                      <select style={s.select} value={newAppt.service} onChange={e => setNewAppt(p => ({ ...p, service: e.target.value }))}>
                        <option value="">Selecione o serviço</option>
                        {SERVICES[Number(newAppt.profId)]?.map(sv => <option key={sv} value={sv}>{sv}</option>)}
                      </select>
                      <input style={s.input} type="time" value={newAppt.time} onChange={e => setNewAppt(p => ({ ...p, time: e.target.value }))} />
                      <input style={s.input} placeholder="Valor (R$)" type="number" value={newAppt.value} onChange={e => setNewAppt(p => ({ ...p, value: e.target.value }))} />
                    </div>
                    <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
                      <button style={s.btn("#C084A0")} onClick={addAppt}>Salvar</button>
                      <button style={s.btnOutline} onClick={() => setShowNewAppt(false)}>Cancelar</button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ── CLIENTES ── */}
          {page === "clientes" && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, flexWrap: "wrap", gap: 10 }}>
                <div><div style={s.pageTitle}>Clientes</div><div style={s.subtitle}>{clients.length} cadastradas</div></div>
                <button style={s.btn("#C084A0")} onClick={() => setShowNewClient(true)}>+ Nova</button>
              </div>
              <div style={s.section}>
                {clients.map(c => (
                  <div key={c.id} style={s.row}>
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <div style={{ width: 38, height: 38, borderRadius: "50%", background: "#C084A022", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>👩</div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14, color: "#2D1F2E" }}>{c.nome}</div>
                        <div style={{ fontSize: 12, color: "#9b8aa0" }}>{c.telefone} · Última visita: {c.ultima_visita || "—"}</div>
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontWeight: 700, color: "#C084A0" }}>R$ {c.total_gasto || 0}</div>
                      <div style={{ fontSize: 11, color: "#9b8aa0" }}>total gasto</div>
                    </div>
                  </div>
                ))}
              </div>
              {showNewClient && (
                <div style={s.modal}>
                  <div style={s.modalBox}>
                    <div style={s.modalTitle}>Nova cliente</div>
                    <div style={s.formCol}>
                      <input style={s.input} placeholder="Nome completo" value={newClient.name} onChange={e => setNewClient(p => ({ ...p, name: e.target.value }))} />
                      <input style={s.input} placeholder="Telefone / WhatsApp" value={newClient.phone} onChange={e => setNewClient(p => ({ ...p, phone: e.target.value }))} />
                    </div>
                    <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
                      <button style={s.btn("#C084A0")} onClick={addClient}>Salvar</button>
                      <button style={s.btnOutline} onClick={() => setShowNewClient(false)}>Cancelar</button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ── FINANCEIRO ── */}
          {page === "financeiro" && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, flexWrap: "wrap", gap: 10 }}>
                <div><div style={s.pageTitle}>Financeiro</div><div style={s.subtitle}>Entradas e saídas</div></div>
                <button style={s.btn("#C084A0")} onClick={() => setShowNewFin(true)}>+ Lançamento</button>
              </div>
              <div style={s.grid}>
                <div style={s.card("#10B981")}><div style={s.cardVal}>R$ {totalMes}</div><div style={s.cardLabel}>Entradas</div></div>
                <div style={s.card("#EF4444")}><div style={s.cardVal}>R$ {totalSaida}</div><div style={s.cardLabel}>Saídas</div></div>
                <div style={s.card("#C084A0")}><div style={s.cardVal}>R$ {totalMes - totalSaida}</div><div style={s.cardLabel}>Lucro</div></div>
              </div>
              <div style={s.section}>
                <div style={s.sectionTitle}>Movimentações</div>
                {financial.length === 0 && <div style={{ color: "#9b8aa0", textAlign: "center", padding: 20 }}>Nenhum lançamento</div>}
                {financial.map(f => (
                  <div key={f.id} style={s.row}>
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <span style={{ fontSize: 20 }}>{f.tipo === "entrada" ? "💚" : "🔴"}</span>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14, color: "#2D1F2E" }}>{f.descricao}</div>
                        <div style={{ fontSize: 12, color: "#9b8aa0" }}>{f.data} · {f.profissional}</div>
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontWeight: 700, color: f.tipo === "entrada" ? "#10B981" : "#EF4444", fontSize: 15 }}>
                        {f.tipo === "entrada" ? "+" : "-"}R$ {f.valor}
                      </span>
                      <button style={s.iconBtn("#A78BCA")} onClick={() => setEditFin({ ...f })}>✏️</button>
                      <button style={s.iconBtn("#EF4444")} onClick={() => deleteFin(f.id)}>🗑️</button>
                    </div>
                  </div>
                ))}
              </div>
              <div style={s.section}>
                <div style={s.sectionTitle}>Comissões da equipe (40%)</div>
                {PROFESSIONALS.map(p => {
                  const total = appointments.filter(a => a.profissional_id === p.id && a.status === "confirmado").reduce((t, a) => t + (a.valor || 0), 0);
                  return (
                    <div key={p.id} style={s.row}>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <span>{p.emoji}</span><span style={{ fontWeight: 600, color: "#2D1F2E" }}>{p.name}</span>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 12, color: "#9b8aa0" }}>40% de R$ {total}</div>
                        <div style={{ fontWeight: 700, color: p.color }}>R$ {Math.round(total * 0.4)}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Modal novo lançamento */}
              {showNewFin && (
                <div style={s.modal}>
                  <div style={s.modalBox}>
                    <div style={s.modalTitle}>Novo lançamento</div>
                    <div style={s.formCol}>
                      <select style={s.select} value={newFin.tipo} onChange={e => setNewFin(p => ({ ...p, tipo: e.target.value }))}>
                        <option value="entrada">💚 Entrada</option>
                        <option value="saida">🔴 Saída</option>
                      </select>
                      <input style={s.input} placeholder="Descrição" value={newFin.descricao} onChange={e => setNewFin(p => ({ ...p, descricao: e.target.value }))} />
                      <input style={s.input} placeholder="Valor (R$)" type="number" value={newFin.valor} onChange={e => setNewFin(p => ({ ...p, valor: e.target.value }))} />
                      <input style={s.input} placeholder="Profissional (ex: Nayara)" value={newFin.profissional} onChange={e => setNewFin(p => ({ ...p, profissional: e.target.value }))} />
                      <input style={s.input} placeholder="Data (ex: 17/06)" value={newFin.data} onChange={e => setNewFin(p => ({ ...p, data: e.target.value }))} />
                    </div>
                    <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
                      <button style={s.btn("#C084A0")} onClick={addFin}>Salvar</button>
                      <button style={s.btnOutline} onClick={() => { setShowNewFin(false); setNewFin(EMPTY_FIN); }}>Cancelar</button>
                    </div>
                  </div>
                </div>
              )}

              {/* Modal editar lançamento */}
              {editFin && (
                <div style={s.modal}>
                  <div style={s.modalBox}>
                    <div style={s.modalTitle}>Editar lançamento</div>
                    <div style={s.formCol}>
                      <select style={s.select} value={editFin.tipo} onChange={e => setEditFin(p => ({ ...p, tipo: e.target.value }))}>
                        <option value="entrada">💚 Entrada</option>
                        <option value="saida">🔴 Saída</option>
                      </select>
                      <input style={s.input} placeholder="Descrição" value={editFin.descricao} onChange={e => setEditFin(p => ({ ...p, descricao: e.target.value }))} />
                      <input style={s.input} placeholder="Valor (R$)" type="number" value={editFin.valor} onChange={e => setEditFin(p => ({ ...p, valor: e.target.value }))} />
                      <input style={s.input} placeholder="Profissional" value={editFin.profissional} onChange={e => setEditFin(p => ({ ...p, profissional: e.target.value }))} />
                      <input style={s.input} placeholder="Data" value={editFin.data} onChange={e => setEditFin(p => ({ ...p, data: e.target.value }))} />
                    </div>
                    <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
                      <button style={s.btn("#C084A0")} onClick={saveEditFin}>Salvar</button>
                      <button style={s.btnOutline} onClick={() => setEditFin(null)}>Cancelar</button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ── ESTOQUE ── */}
          {page === "estoque" && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, flexWrap: "wrap", gap: 10 }}>
                <div><div style={s.pageTitle}>Estoque</div><div style={s.subtitle}>Produtos e insumos</div></div>
                <button style={s.btn("#C084A0")} onClick={() => setShowNewStock(true)}>+ Produto</button>
              </div>
              <div style={s.section}>
                <div style={s.sectionTitle}>Produtos cadastrados</div>
                {stock.length === 0 && <div style={{ color: "#9b8aa0", textAlign: "center", padding: 20 }}>Nenhum produto</div>}
                {stock.map(item => (
                  <div key={item.id} style={s.row}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14, color: "#2D1F2E" }}>{item.nome}</div>
                      <div style={{ fontSize: 12, color: "#9b8aa0", marginTop: 2 }}>
                        <span style={s.tag("#A78BCA")}>{item.categoria}</span>
                        Mínimo: {item.minimo} {item.unidade}
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontWeight: 700, fontSize: 15, color: "#2D1F2E" }}>{item.quantidade} {item.unidade}</span>
                      <span style={item.quantidade < item.minimo ? s.alertBadge : s.okBadge}>
                        {item.quantidade < item.minimo ? "Baixo" : "OK"}
                      </span>
                      <button style={s.iconBtn("#A78BCA")} onClick={() => setEditStock({ ...item })}>✏️</button>
                      <button style={s.iconBtn("#EF4444")} onClick={() => deleteStock(item.id)}>🗑️</button>
                    </div>
                  </div>
                ))}
              </div>
              {stockAlerts.length > 0 && (
                <div style={{ ...s.section, borderLeft: "4px solid #EF4444", background: "#FFF5F5" }}>
                  <div style={{ fontWeight: 700, color: "#DC2626", marginBottom: 12 }}>⚠️ Produtos para repor</div>
                  {stockAlerts.map(item => (
                    <div key={item.id} style={s.row}>
                      <span style={{ fontSize: 14, color: "#2D1F2E" }}>{item.nome}</span>
                      <span style={s.alertBadge}>Repor: {item.minimo - item.quantidade} {item.unidade}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Modal novo produto */}
              {showNewStock && (
                <div style={s.modal}>
                  <div style={s.modalBox}>
                    <div style={s.modalTitle}>Novo produto</div>
                    <div style={s.formCol}>
                      <input style={s.input} placeholder="Nome do produto" value={newStock.nome} onChange={e => setNewStock(p => ({ ...p, nome: e.target.value }))} />
                      <input style={s.input} placeholder="Categoria (ex: Coloração, Nail, Lash)" value={newStock.categoria} onChange={e => setNewStock(p => ({ ...p, categoria: e.target.value }))} />
                      <div style={s.formRow}>
                        <input style={s.input} placeholder="Quantidade" type="number" value={newStock.quantidade} onChange={e => setNewStock(p => ({ ...p, quantidade: e.target.value }))} />
                        <input style={s.input} placeholder="Mínimo" type="number" value={newStock.minimo} onChange={e => setNewStock(p => ({ ...p, minimo: e.target.value }))} />
                      </div>
                      <input style={s.input} placeholder="Unidade (ex: unid., frascos, ml)" value={newStock.unidade} onChange={e => setNewStock(p => ({ ...p, unidade: e.target.value }))} />
                    </div>
                    <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
                      <button style={s.btn("#C084A0")} onClick={addStock}>Salvar</button>
                      <button style={s.btnOutline} onClick={() => { setShowNewStock(false); setNewStock(EMPTY_STOCK); }}>Cancelar</button>
                    </div>
                  </div>
                </div>
              )}

              {/* Modal editar produto */}
              {editStock && (
                <div style={s.modal}>
                  <div style={s.modalBox}>
                    <div style={s.modalTitle}>Editar produto</div>
                    <div style={s.formCol}>
                      <input style={s.input} placeholder="Nome" value={editStock.nome} onChange={e => setEditStock(p => ({ ...p, nome: e.target.value }))} />
                      <input style={s.input} placeholder="Categoria" value={editStock.categoria} onChange={e => setEditStock(p => ({ ...p, categoria: e.target.value }))} />
                      <div style={s.formRow}>
                        <input style={s.input} placeholder="Quantidade" type="number" value={editStock.quantidade} onChange={e => setEditStock(p => ({ ...p, quantidade: e.target.value }))} />
                        <input style={s.input} placeholder="Mínimo" type="number" value={editStock.minimo} onChange={e => setEditStock(p => ({ ...p, minimo: e.target.value }))} />
                      </div>
                      <input style={s.input} placeholder="Unidade" value={editStock.unidade} onChange={e => setEditStock(p => ({ ...p, unidade: e.target.value }))} />
                    </div>
                    <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
                      <button style={s.btn("#C084A0")} onClick={saveEditStock}>Salvar</button>
                      <button style={s.btnOutline} onClick={() => setEditStock(null)}>Cancelar</button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

        </div>
      </div>
    </div>
  );
}
