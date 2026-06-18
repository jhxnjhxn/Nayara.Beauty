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

export default function App() {
  const [page, setPage] = useState("dashboard");
  const [appointments, setAppointments] = useState([]);
  const [clients, setClients] = useState([]);
  const [stock, setStock] = useState([]);
  const [financial, setFinancial] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterProf, setFilterProf] = useState(0);
  const [showNewAppt, setShowNewAppt] = useState(false);
  const [newAppt, setNewAppt] = useState({ client: "", service: "", profId: 1, time: "", value: "" });
  const [showNewClient, setShowNewClient] = useState(false);
  const [newClient, setNewClient] = useState({ name: "", phone: "" });
  const [selectedClient, setSelectedClient] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // ─── Carregar dados do Supabase ──────────────────────────
  useEffect(() => {
    loadAll();
  }, []);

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

  // ─── Agendamentos ─────────────────────────────────────────
  const confirmAppt = async (id) => {
    await supabase.from("agendamentos").update({ status: "confirmado" }).eq("id", id);
    setAppointments(prev => prev.map(a => a.id === id ? { ...a, status: "confirmado" } : a));
  };

  const cancelAppt = async (id) => {
    await supabase.from("agendamentos").delete().eq("id", id);
    setAppointments(prev => prev.filter(a => a.id !== id));
  };

  const addAppt = async () => {
    if (!newAppt.client || !newAppt.time) return;
    const insert = {
      cliente_nome: newAppt.client,
      servico: newAppt.service || SERVICES[newAppt.profId][0],
      profissional_id: Number(newAppt.profId),
      data_hora: `2026-06-17 ${newAppt.time}`,
      status: "pendente",
      valor: Number(newAppt.value) || 0,
    };
    const { data } = await supabase.from("agendamentos").insert(insert).select().single();
    if (data) setAppointments(prev => [...prev, data]);
    setNewAppt({ client: "", service: "", profId: 1, time: "", value: "" });
    setShowNewAppt(false);
  };

  // ─── Clientes ─────────────────────────────────────────────
  const addClient = async () => {
    if (!newClient.name) return;
    const { data } = await supabase.from("clientes").insert({
      nome: newClient.name,
      telefone: newClient.phone,
      total_gasto: 0,
    }).select().single();
    if (data) setClients(prev => [...prev, data]);
    setNewClient({ name: "", phone: "" });
    setShowNewClient(false);
  };

  // ─── Cálculos ─────────────────────────────────────────────
  const totalHoje = appointments
    .filter(a => a.status === "confirmado")
    .reduce((s, a) => s + (a.valor || 0), 0);
  const totalMes = financial.filter(f => f.tipo === "entrada").reduce((s, f) => s + (f.valor || 0), 0);
  const totalSaida = financial.filter(f => f.tipo === "saida").reduce((s, f) => s + (f.valor || 0), 0);
  const stockAlerts = stock.filter(s => s.quantidade < s.minimo);
  const filteredAppts = filterProf === 0 ? appointments : appointments.filter(a => a.profissional_id === filterProf);

  const s = {
    wrap: { minHeight: "100vh", background: "#FBF7F9", fontFamily: "'Segoe UI', sans-serif", display: "flex", position: "relative" },
    overlay: { position: "fixed", inset: 0, background: "#0005", zIndex: 40, display: sidebarOpen ? "block" : "none" },
    sidebar: {
      width: 220, background: "#2D1F2E", display: "flex", flexDirection: "column", minHeight: "100vh",
      position: window.innerWidth < 768 ? "fixed" : "relative",
      zIndex: 50, left: window.innerWidth < 768 ? (sidebarOpen ? 0 : -220) : 0,
      transition: "left .25s", top: 0, bottom: 0,
    },
    logo: { padding: "28px 20px 20px", borderBottom: "1px solid #4a3050" },
    logoTop: { fontSize: 11, color: "#C084A0", letterSpacing: 3, textTransform: "uppercase", marginBottom: 4 },
    logoName: { fontSize: 17, color: "#fff", fontWeight: 700, lineHeight: 1.2 },
    navItem: (active) => ({
      display: "flex", alignItems: "center", gap: 10, padding: "12px 20px", cursor: "pointer",
      background: active ? "#C084A0" : "transparent", color: active ? "#fff" : "#b09ab8",
      fontSize: 14, fontWeight: active ? 600 : 400,
      transition: "all .15s", borderLeft: active ? "3px solid #F2C4DC" : "3px solid transparent"
    }),
    mobileHeader: { display: window.innerWidth < 768 ? "flex" : "none", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", background: "#2D1F2E", position: "sticky", top: 0, zIndex: 30 },
    menuBtn: { background: "none", border: "none", color: "#fff", fontSize: 22, cursor: "pointer", padding: 4 },
    main: { flex: 1, padding: window.innerWidth < 768 ? "20px 16px" : "32px 36px", overflowY: "auto" },
    pageTitle: { fontSize: 22, fontWeight: 700, color: "#2D1F2E", marginBottom: 4 },
    subtitle: { fontSize: 13, color: "#9b8aa0", marginBottom: 28 },
    grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 14, marginBottom: 28 },
    card: (accent) => ({ background: "#fff", borderRadius: 14, padding: "18px 20px", borderTop: `4px solid ${accent}`, boxShadow: "0 2px 12px #d1b8d820" }),
    cardVal: { fontSize: 24, fontWeight: 800, color: "#2D1F2E", marginBottom: 2 },
    cardLabel: { fontSize: 11, color: "#9b8aa0", textTransform: "uppercase", letterSpacing: 1 },
    section: { background: "#fff", borderRadius: 14, padding: "20px 22px", marginBottom: 20, boxShadow: "0 2px 12px #d1b8d820" },
    sectionTitle: { fontSize: 15, fontWeight: 700, color: "#2D1F2E", marginBottom: 16 },
    row: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #f5eef7", flexWrap: "wrap", gap: 6 },
    badge: (color) => ({ background: color + "22", color: color, fontSize: 11, fontWeight: 600, borderRadius: 20, padding: "2px 10px" }),
    btn: (color) => ({ background: color, color: "#fff", border: "none", borderRadius: 8, padding: "8px 18px", fontSize: 13, fontWeight: 600, cursor: "pointer" }),
    btnOutline: { background: "transparent", border: "1.5px solid #C084A0", color: "#C084A0", borderRadius: 8, padding: "8px 18px", fontSize: 13, fontWeight: 600, cursor: "pointer" },
    input: { border: "1.5px solid #e8daf0", borderRadius: 8, padding: "9px 13px", fontSize: 14, width: "100%", outline: "none", color: "#2D1F2E", background: "#fdf9ff", boxSizing: "border-box" },
    select: { border: "1.5px solid #e8daf0", borderRadius: 8, padding: "9px 13px", fontSize: 14, width: "100%", outline: "none", color: "#2D1F2E", background: "#fdf9ff", boxSizing: "border-box" },
    modal: { position: "fixed", inset: 0, background: "#0007", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 16 },
    modalBox: { background: "#fff", borderRadius: 16, padding: 24, width: "100%", maxWidth: 380, boxShadow: "0 8px 40px #0002" },
    profChip: (active, color) => ({ padding: "6px 14px", borderRadius: 20, fontSize: 13, fontWeight: 600, cursor: "pointer", background: active ? color : "#f5eef7", color: active ? "#fff" : "#9b8aa0", border: "none", marginRight: 8, marginBottom: 8 }),
    alertBadge: { background: "#FEE2E2", color: "#DC2626", fontSize: 11, fontWeight: 700, borderRadius: 20, padding: "2px 10px" },
    okBadge: { background: "#D1FAE5", color: "#059669", fontSize: 11, fontWeight: 700, borderRadius: 20, padding: "2px 10px" },
    tag: (color) => ({ display: "inline-block", background: color + "18", color, fontSize: 11, borderRadius: 10, padding: "2px 9px", marginRight: 4 }),
  };

  const navClick = (id) => { setPage(id); setSidebarOpen(false); };

  if (loading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#FBF7F9", flexDirection: "column", gap: 12 }}>
      <div style={{ fontSize: 32 }}>🌸</div>
      <div style={{ color: "#C084A0", fontWeight: 600, fontFamily: "Segoe UI, sans-serif" }}>Carregando Nayara Beauty...</div>
    </div>
  );

  return (
    <div style={s.wrap}>
      {/* Overlay mobile */}
      <div style={s.overlay} onClick={() => setSidebarOpen(false)} />

      {/* Sidebar */}
      <div style={s.sidebar}>
        <div style={s.logo}>
          <div style={s.logoTop}>Beauty Studio</div>
          <div style={s.logoName}>Nayara Oliveira</div>
        </div>
        <div style={{ padding: "16px 0", flex: 1 }}>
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

      {/* Conteúdo */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        {/* Header mobile */}
        <div style={s.mobileHeader}>
          <button style={s.menuBtn} onClick={() => setSidebarOpen(true)}>☰</button>
          <span style={{ color: "#fff", fontWeight: 700, fontSize: 15 }}>🌸 Nayara Beauty</span>
          <div style={{ width: 30 }} />
        </div>

        <div style={s.main}>

          {/* DASHBOARD */}
          {page === "dashboard" && (
            <>
              <div style={s.pageTitle}>Bom dia, Nayara! 🌸</div>
              <div style={s.subtitle}>Terça-feira, 17 de Junho de 2026</div>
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
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontWeight: 700 }}>R$ {a.valor}</span>
                        <span style={s.badge(a.status === "confirmado" ? "#10B981" : "#F59E0B")}>{a.status}</span>
                      </div>
                    </div>
                  );
                })}
                <div style={{ marginTop: 14 }}>
                  <button style={s.btnOutline} onClick={() => setPage("agenda")}>Ver agenda completa →</button>
                </div>
              </div>

              <div style={s.section}>
                <div style={s.sectionTitle}>👩‍💼 Equipe</div>
                <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                  {PROFESSIONALS.map(p => {
                    const count = appointments.filter(a => a.profissional_id === p.id).length;
                    const rev = appointments.filter(a => a.profissional_id === p.id && a.status === "confirmado").reduce((s, a) => s + (a.valor || 0), 0);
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

          {/* AGENDA */}
          {page === "agenda" && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, flexWrap: "wrap", gap: 10 }}>
                <div><div style={s.pageTitle}>Agenda</div><div style={s.subtitle}>Gerencie os horários da equipe</div></div>
                <button style={s.btn("#C084A0")} onClick={() => setShowNewAppt(true)}>+ Novo</button>
              </div>
              <div style={{ marginBottom: 18, display: "flex", flexWrap: "wrap" }}>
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
                      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                        <span style={s.badge(a.status === "confirmado" ? "#10B981" : "#F59E0B")}>{a.status}</span>
                        {a.status === "pendente" && <button style={{ ...s.btn("#10B981"), padding: "4px 10px", fontSize: 12 }} onClick={() => confirmAppt(a.id)}>Confirmar</button>}
                        <button style={{ background: "#FEE2E2", color: "#DC2626", border: "none", borderRadius: 7, padding: "4px 10px", fontSize: 12, cursor: "pointer", fontWeight: 600 }} onClick={() => cancelAppt(a.id)}>Cancelar</button>
                      </div>
                    </div>
                  );
                })}
              </div>
              {showNewAppt && (
                <div style={s.modal}>
                  <div style={s.modalBox}>
                    <div style={{ fontWeight: 700, fontSize: 17, marginBottom: 18, color: "#2D1F2E" }}>Novo agendamento</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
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
                    <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
                      <button style={s.btn("#C084A0")} onClick={addAppt}>Salvar</button>
                      <button style={s.btnOutline} onClick={() => setShowNewAppt(false)}>Cancelar</button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* CLIENTES */}
          {page === "clientes" && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, flexWrap: "wrap", gap: 10 }}>
                <div><div style={s.pageTitle}>Clientes</div><div style={s.subtitle}>{clients.length} cadastradas</div></div>
                <button style={s.btn("#C084A0")} onClick={() => setShowNewClient(true)}>+ Nova</button>
              </div>
              <div style={s.section}>
                {clients.map(c => (
                  <div key={c.id} style={{ ...s.row, cursor: "pointer" }} onClick={() => setSelectedClient(selectedClient?.id === c.id ? null : c)}>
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
                    <div style={{ fontWeight: 700, fontSize: 17, marginBottom: 18, color: "#2D1F2E" }}>Nova cliente</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      <input style={s.input} placeholder="Nome completo" value={newClient.name} onChange={e => setNewClient(p => ({ ...p, name: e.target.value }))} />
                      <input style={s.input} placeholder="Telefone / WhatsApp" value={newClient.phone} onChange={e => setNewClient(p => ({ ...p, phone: e.target.value }))} />
                    </div>
                    <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
                      <button style={s.btn("#C084A0")} onClick={addClient}>Salvar</button>
                      <button style={s.btnOutline} onClick={() => setShowNewClient(false)}>Cancelar</button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* FINANCEIRO */}
          {page === "financeiro" && (
            <>
              <div style={s.pageTitle}>Financeiro</div>
              <div style={s.subtitle}>Controle de entradas e saídas</div>
              <div style={s.grid}>
                <div style={s.card("#10B981")}><div style={s.cardVal}>R$ {totalMes}</div><div style={s.cardLabel}>Entradas</div></div>
                <div style={s.card("#EF4444")}><div style={s.cardVal}>R$ {totalSaida}</div><div style={s.cardLabel}>Saídas</div></div>
                <div style={s.card("#C084A0")}><div style={s.cardVal}>R$ {totalMes - totalSaida}</div><div style={s.cardLabel}>Lucro</div></div>
              </div>
              <div style={s.section}>
                <div style={s.sectionTitle}>Últimas movimentações</div>
                {financial.map(f => (
                  <div key={f.id} style={s.row}>
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <span style={{ fontSize: 20 }}>{f.tipo === "entrada" ? "💚" : "🔴"}</span>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14, color: "#2D1F2E" }}>{f.descricao}</div>
                        <div style={{ fontSize: 12, color: "#9b8aa0" }}>{f.data} · {f.profissional}</div>
                      </div>
                    </div>
                    <span style={{ fontWeight: 700, color: f.tipo === "entrada" ? "#10B981" : "#EF4444", fontSize: 15 }}>
                      {f.tipo === "entrada" ? "+" : "-"}R$ {f.valor}
                    </span>
                  </div>
                ))}
              </div>
              <div style={s.section}>
                <div style={s.sectionTitle}>Comissões da equipe (40%)</div>
                {PROFESSIONALS.map(p => {
                  const total = appointments.filter(a => a.profissional_id === p.id && a.status === "confirmado").reduce((s, a) => s + (a.valor || 0), 0);
                  return (
                    <div key={p.id} style={s.row}>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <span>{p.emoji}</span>
                        <span style={{ fontWeight: 600, color: "#2D1F2E" }}>{p.name}</span>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 12, color: "#9b8aa0" }}>40% de R$ {total}</div>
                        <div style={{ fontWeight: 700, color: p.color }}>R$ {Math.round(total * 0.4)}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* ESTOQUE */}
          {page === "estoque" && (
            <>
              <div style={s.pageTitle}>Estoque</div>
              <div style={s.subtitle}>Controle de produtos e insumos</div>
              <div style={s.section}>
                <div style={s.sectionTitle}>Produtos cadastrados</div>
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
                        {item.quantidade < item.minimo ? "Estoque baixo" : "OK"}
                      </span>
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
            </>
          )}

        </div>
      </div>
    </div>
  );
}
