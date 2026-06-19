import { useState, useEffect } from "react";
import { supabase } from "./supabase";

const PROFESSIONALS = [
  { id: 1, name: "Angela", role: "Cabeleireira", color: "#C084A0", emoji: "💇" },
  { id: 2, name: "Nayara", role: "Nail Designer", color: "#A78BCA", emoji: "💅" },
  { id: 3, name: "fulana de tal", role: "Lash Designer", color: "#7BAFD4", emoji: "👁️" },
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
  const s = {
    wrap: { minHeight: "100vh", background: "#FBF7F9", fontFamily: "'Segoe UI', sans-serif", display: "flex", position: "relative" },
    overlay: { position: "fixed", inset: 0, background: "#0005", zIndex: 40, display: sidebarOpen ? "block" : "none" },
    sidebar: { width: 220, background: "#2D1F2E", display: "flex", flexDirection: "column", minHeight: "100vh", position: isMobile ? "fixed" : "relative", zIndex: 50, left: isMobile ? (sidebarOpen ? 0 : -220) : 0, transition: "left .25s", top: 0, bottom: 0 },
    logo: { padding: "28px 20px 20px", borderBottom: "1px solid #4a3050" },
    logoTop: { fontSize: 11, color: "#C084A0", letterSpacing: 3, textTransform: "uppercase", marginBottom: 4 },
    logoName: { fontSize: 17, color: "#fff", fontWeight: 700, lineHeight: 1.2 },
    navItem: (active) => ({ display: "flex", alignItems: "center", gap: 10, padding: "12px 20px", cursor: "pointer", background: active ? "#C084A0" : "transparent", color: active ? "#fff" : "#b09ab8", fontSize: 14, fontWeight: active ? 600 : 400, transition: "all .15s", borderLeft: active ? "3px solid #F2C4DC" : "3px solid transparent" }),
    mobileHeader: { display: isMobile ? "flex" : "none", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", background: "#2D1F2E", position: "sticky", top: 0, zIndex: 30 },
    main: { flex: 1, padding: isMobile ? "20px 16px" : "32px 36px", overflowY: "auto" },
    pageTitle: { fontSize: 22, fontWeight: 700, color: "#2D1F2E", marginBottom: 4 },
    subtitle: { fontSize: 13, color: "#9b8aa0", marginBottom: 24 },
    grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 14, marginBottom: 24 },
    card: (a) => ({ background: "#fff", borderRadius: 14, padding: "18px 20px", borderTop: `4px solid ${a}`, boxShadow: "0 2px 12px #d1b8d820" }),
    cardVal: { fontSize: 24, fontWeight: 800, color: "#2D1F2E", marginBottom: 2 },
    cardLabel: { fontSize: 11, color: "#9b8aa0", textTransform: "uppercase", letterSpacing: 1 },
    section: { background: "#fff", borderRadius: 14, padding: "20px 22px", marginBottom: 20, boxShadow: "0 2px 12px #d1b8d820" },
    sectionTitle: { fontSize: 15, fontWeight: 700, color: "#2D1F2E", marginBottom: 14 },
    row: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #f5eef7", flexWrap: "wrap", gap: 6 },
    badge: (c) => ({ background: c + "22", color: c, fontSize: 11, fontWeight: 600, borderRadius: 20, padding: "2px 10px" }),
    btn: (c) => ({ background: c, color: "#fff", border: "none", borderRadius: 8, padding: "8px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer" }),
    btnSm: (c) => ({ background: c, color: "#fff", border: "none", borderRadius: 6, padding: "4px 10px", fontSize: 12, cursor: "pointer", fontWeight: 600 }),
    btnOutline: { background: "transparent", border: "1.5px solid #C084A0", color: "#C084A0", borderRadius: 8, padding: "8px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer" },
    iconBtn: (c) => ({ background: c + "18", color: c, border: "none", borderRadius: 6, padding: "5px 8px", cursor: "pointer", fontSize: 14 }),
    input: { border: "1.5px solid #e8daf0", borderRadius: 8, padding: "9px 12px", fontSize: 14, width: "100%", outline: "none", color: "#2D1F2E", background: "#fdf9ff", boxSizing: "border-box" },
    select: { border: "1.5px solid #e8daf0", borderRadius: 8, padding: "9px 12px", fontSize: 14, width: "100%", outline: "none", color: "#2D1F2E", background: "#fdf9ff", boxSizing: "border-box" },
    modal: { position: "fixed", inset: 0, background: "#0007", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 16 },
    modalBox: { background: "#fff", borderRadius: 16, padding: 24, width: "100%", maxWidth: 400, boxShadow: "0 8px 40px #0002", maxHeight: "90vh", overflowY: "auto" },
    modalTitle: { fontWeight: 700, fontSize: 17, marginBottom: 16, color: "#2D1F2E" },
    formCol: { display: "flex", flexDirection: "column", gap: 10 },
    formRow: { display: "flex", gap: 10 },
    profChip: (active, color) => ({ padding: "6px 14px", borderRadius: 20, fontSize: 13, fontWeight: 600, cursor: "pointer", background: active ? color : "#f5eef7", color: active ? "#fff" : "#9b8aa0", border: "none", marginRight: 8, marginBottom: 8 }),
    alertBadge: { background: "#FEE2E2", color: "#DC2626", fontSize: 11, fontWeight: 700, borderRadius: 20, padding: "2px 10px" },
    okBadge: { background: "#D1FAE5", color: "#059669", fontSize: 11, fontWeight: 700, borderRadius: 20, padding: "2px 10px" },
    tag: (c) => ({ display: "inline-block", background: c + "18", color: c, fontSize: 11, borderRadius: 10, padding: "2px 9px", marginRight: 4 }),
    toastBox: (type) => ({ position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)", background: type === "warn" ? "#FEF3C7" : "#D1FAE5", color: type === "warn" ? "#92400E" : "#065F46", borderRadius: 10, padding: "10px 22px", fontWeight: 600, fontSize: 14, zIndex: 999, boxShadow: "0 4px 20px #0002", whiteSpace: "nowrap" }),
  };

  const navClick = (id) => { setPage(id); setSidebarOpen(false); };

  if (loading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#FBF7F9", flexDirection: "column", gap: 12 }}>
      <div style={{ fontSize: 40 }}>🌸</div>
      <div style={{ color: "#C084A0", fontWeight: 600, fontFamily: "Segoe UI, sans-serif" }}>Carregando Nayara Beauty...</div>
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
        <div style={{ padding: "14px 20px", borderTop: "1px solid #4a3050" }}>
          <div style={{ fontSize: 11, color: "#7a6080" }}>Sistema de gestão</div>
          <div style={{ fontSize: 12, color: "#C084A0", fontWeight: 600 }}>Nayara Beauty 🌸</div>
        </div>
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        {/* Header mobile */}
        <div style={s.mobileHeader}>
          <button style={{ background: "none", border: "none", color: "#fff", fontSize: 22, cursor: "pointer" }} onClick={() => setSidebarOpen(true)}>☰</button>
          <span style={{ color: "#fff", fontWeight: 700, fontSize: 15 }}>🌸 Nayara Beauty</span>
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
