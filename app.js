const STORAGE_KEY = "forkliftops-mvp-v1";

const seed = {
  session: null,
  company: { id: "c1", name: "ACME Locações" },
  users: [
    { id: "u1", company_id: "c1", full_name: "Ana Gestora", email: "admin@acme.com", role: "admin", client_id: null },
    { id: "u2", company_id: "c1", full_name: "Otávio Operador", email: "operador@acme.com", role: "operator", client_id: null },
    { id: "u3", company_id: "c1", full_name: "Tiago Técnico", email: "tecnico@acme.com", role: "technician", client_id: null },
    { id: "u4", company_id: "c1", full_name: "Cliente Beta", email: "cliente@beta.com", role: "client", client_id: "cl2" }
  ],
  clients: [
    { id: "cl1", company_id: "c1", legal_name: "LogSul Transportes", document: "12.345.678/0001-10", primary_contact: "Mariana", phone: "(11) 99999-1111", email: "contato@logsul.com", address: "SP" },
    { id: "cl2", company_id: "c1", legal_name: "Beta Armazéns", document: "44.111.222/0001-98", primary_contact: "Paulo", phone: "(11) 98888-0000", email: "suporte@beta.com", address: "Campinas" }
  ],
  forklifts: [
    { id: "f1", company_id: "c1", code: "EMP-001", model: "H50", manufacturer: "Hyster", load_capacity_kg: 5000, fuel_type: "Diesel", hourmeter: 1740, year: 2020, serial_number: "HX001", status: "rented", current_location: "Beta Armazéns", notes: "" },
    { id: "f2", company_id: "c1", code: "EMP-002", model: "E35", manufacturer: "Toyota", load_capacity_kg: 3500, fuel_type: "Elétrica", hourmeter: 980, year: 2022, serial_number: "TY002", status: "maintenance", current_location: "Oficina", notes: "Troca de bomba" },
    { id: "f3", company_id: "c1", code: "EMP-003", model: "GC30", manufacturer: "Clark", load_capacity_kg: 3000, fuel_type: "GLP", hourmeter: 620, year: 2023, serial_number: "CK003", status: "available", current_location: "Pátio", notes: "" }
  ],
  contracts: [
    { id: "ct1", company_id: "c1", client_id: "cl2", forklift_id: "f1", start_date: "2026-03-01", end_date: "2026-05-01", monthly_value: 4800, hour_allowance: 180, exceeded_hours: 12, status: "closing", auto_renew: true, notes: "Renovar com reajuste" }
  ],
  maintenance_orders: [
    { id: "mo1", company_id: "c1", forklift_id: "f2", client_id: null, assigned_technician_id: "u3", title: "Vazamento hidráulico", problem_report: "Perda de pressão", priority: "critical", status: "in_progress", opened_at: "2026-04-12T09:00:00Z", service_description: "Vedação e teste", parts_replaced: "Kit de vedação" },
    { id: "mo2", company_id: "c1", forklift_id: "f1", client_id: "cl2", assigned_technician_id: "u3", title: "Ruído na torre", problem_report: "Ruído metálico intermitente", priority: "high", status: "open", opened_at: "2026-04-13T08:30:00Z", service_description: "", parts_replaced: "" }
  ],
  maintenance_logs: [
    { id: "ml1", company_id: "c1", maintenance_order_id: "mo1", service_description: "Inspeção inicial", parts_replaced: "", performed_at: "2026-04-12T10:00:00Z" }
  ],
  notifications: []
};

const routes = [
  ["dashboard", "Dashboard"],
  ["forklifts", "Empilhadeiras"],
  ["clients", "Clientes"],
  ["contracts", "Contratos"],
  ["tickets", "Chamados"],
  ["preventive", "Preventivas"],
  ["portal", "Portal Cliente"]
];

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : structuredClone(seed);
}
function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function uid(prefix) { return `${prefix}_${Math.random().toString(36).slice(2, 8)}`; }
function el(id) { return document.getElementById(id); }

let state = loadState();

function render() {
  const app = el("app");
  if (!state.session) return renderLogin(app);

  app.innerHTML = el("shell-template").innerHTML;
  const user = state.users.find(u => u.id === state.session.user_id);
  el("logged-user").textContent = `${user.full_name} (${user.role})`;
  el("logout-btn").onclick = () => { state.session = null; saveState(); render(); };
  renderMenu(user.role);
  renderRoute();
  window.onhashchange = renderRoute;
}

function renderLogin(root) {
  root.innerHTML = el("login-template").innerHTML;
  el("login-form").onsubmit = (e) => {
    e.preventDefault();
    const email = el("email").value.trim().toLowerCase();
    const user = state.users.find(u => u.email.toLowerCase() === email);
    if (!user) return alert("Usuário não encontrado nos mocks.");
    state.session = { user_id: user.id, company_id: user.company_id };
    saveState();
    location.hash = "#/dashboard";
    render();
  };
}

function renderMenu(role) {
  const blocked = role === "client" ? ["forklifts", "clients", "contracts", "tickets", "preventive"] : [];
  el("menu").innerHTML = routes
    .filter(([key]) => !blocked.includes(key) || key === "portal" || key === "dashboard")
    .map(([key, label]) => `<a href="#/${key}" data-key="${key}">${label}</a>`)
    .join("");
}

function data() {
  const company_id = state.session.company_id;
  return {
    user: state.users.find(u => u.id === state.session.user_id),
    clients: state.clients.filter(x => x.company_id === company_id),
    forklifts: state.forklifts.filter(x => x.company_id === company_id),
    contracts: state.contracts.filter(x => x.company_id === company_id),
    orders: state.maintenance_orders.filter(x => x.company_id === company_id),
    logs: state.maintenance_logs.filter(x => x.company_id === company_id)
  };
}

function renderRoute() {
  const key = (location.hash.split("/")[1] || "dashboard").split("?")[0];
  document.querySelectorAll("#menu a").forEach(a => a.classList.toggle("active", a.dataset.key === key));
  const views = { dashboard: renderDashboard, forklifts: renderForklifts, clients: renderClients, contracts: renderContracts, tickets: renderTickets, preventive: renderPreventive, portal: renderPortal };
  (views[key] || renderDashboard)();
}

function badge(v) { return `<span class="badge ${v}">${v}</span>`; }
function findName(arr, id, field = "legal_name") { return arr.find(x => x.id === id)?.[field] || "-"; }

function renderDashboard() {
  const d = data();
  const dueContracts = d.contracts.filter(c => ["active", "closing"].includes(c.status) && daysTo(c.end_date) <= 15);
  const criticalOrders = d.orders.filter(o => o.priority === "critical" && o.status !== "completed");
  const revisions = d.forklifts.filter(f => f.hourmeter >= 1000 || f.status === "maintenance");

  el("view").innerHTML = `
    <section class="grid">
      ${kpi("Total empilhadeiras", d.forklifts.length)}
      ${kpi("Disponíveis", d.forklifts.filter(f => f.status === "available").length)}
      ${kpi("Alugadas", d.forklifts.filter(f => f.status === "rented").length)}
      ${kpi("Em manutenção", d.forklifts.filter(f => f.status === "maintenance").length)}
      ${kpi("Contratos ativos", d.contracts.filter(c => ["active", "closing"].includes(c.status)).length)}
      ${kpi("Chamados abertos", d.orders.filter(o => o.status !== "completed").length)}
      ${kpi("Revisões próximas", revisions.length)}
    </section>
    <section class="card">
      <h3>Alertas importantes</h3>
      <div class="timeline">
        ${criticalOrders.map(o => `<div class="timeline-item">⚠️ Chamado crítico: ${o.title} (${findName(d.forklifts, o.forklift_id, "code")})</div>`).join("") || "<div class='timeline-item'>Sem chamados críticos</div>"}
        ${dueContracts.map(c => `<div class="timeline-item">📄 Contrato ${c.id} vencendo em ${daysTo(c.end_date)} dias</div>`).join("") || "<div class='timeline-item'>Sem contratos próximos</div>"}
      </div>
    </section>
  `;
}
function kpi(label, value) { return `<article class="card"><div>${label}</div><div class="kpi">${value}</div></article>`; }
function daysTo(date) { return Math.ceil((new Date(date) - new Date()) / 86400000); }

function renderForklifts() {
  const d = data();
  el("view").innerHTML = `
    <section class="card">
      <h3>Gestão de frota</h3>
      <form id="forklift-form" class="row">
        <input name="code" placeholder="Código" required />
        <input name="model" placeholder="Modelo" required />
        <input name="manufacturer" placeholder="Fabricante" />
        <input name="load_capacity_kg" type="number" placeholder="Capacidade kg" />
        <select name="status">
          <option value="available">available</option>
          <option value="rented">rented</option>
          <option value="maintenance">maintenance</option>
          <option value="inactive">inactive</option>
        </select>
        <button>Adicionar</button>
      </form>
    </section>
    ${table(["Código", "Modelo", "Status", "Local", "Cliente atual", "Ações"], d.forklifts.map(f => {
      const activeContract = d.contracts.find(c => c.forklift_id === f.id && ["active", "closing"].includes(c.status));
      return [f.code, `${f.manufacturer} ${f.model}`, badge(f.status), f.current_location || "-", activeContract ? findName(d.clients, activeContract.client_id) : "-", `<button data-del="${f.id}">Excluir</button> <button class='secondary' data-det='${f.id}'>Detalhe</button>`];
    }))}
    <section id="forklift-detail"></section>
  `;

  el("forklift-form").onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const status = fd.get("status");
    state.forklifts.push({
      id: uid("f"), company_id: state.session.company_id, code: fd.get("code"), model: fd.get("model"), manufacturer: fd.get("manufacturer"),
      load_capacity_kg: Number(fd.get("load_capacity_kg")) || 0, fuel_type: "", hourmeter: 0, year: new Date().getFullYear(), serial_number: "", status,
      current_location: "Pátio", notes: ""
    });
    saveState(); renderForklifts();
  };

  document.querySelectorAll("[data-del]").forEach(b => b.onclick = () => {
    state.forklifts = state.forklifts.filter(f => f.id !== b.dataset.del);
    saveState(); renderForklifts();
  });
  document.querySelectorAll("[data-det]").forEach(b => b.onclick = () => showForkliftDetail(b.dataset.det));
}

function showForkliftDetail(id) {
  const d = data();
  const f = d.forklifts.find(x => x.id === id);
  const contracts = d.contracts.filter(c => c.forklift_id === id);
  const orders = d.orders.filter(o => o.forklift_id === id);
  el("forklift-detail").innerHTML = `
    <section class="card">
      <h3>Detalhe da empilhadeira ${f.code}</h3>
      <p>Status: ${badge(f.status)} | Horímetro: ${f.hourmeter}h | Série: ${f.serial_number || "n/a"}</p>
      <h4>Histórico de contratos</h4>
      <div class="timeline">${contracts.map(c => `<div class="timeline-item">${c.id} - ${findName(d.clients, c.client_id)} - ${c.start_date} até ${c.end_date}</div>`).join("") || "Sem contratos"}</div>
      <h4>Histórico de manutenção</h4>
      <div class="timeline">${orders.map(o => `<div class="timeline-item">${o.opened_at.slice(0,10)} - ${o.title} (${o.status})</div>`).join("") || "Sem chamados"}</div>
    </section>
  `;
}

function renderClients() {
  const d = data();
  el("view").innerHTML = `
    <section class="card">
      <h3>Clientes</h3>
      <form id="client-form" class="row">
        <input name="legal_name" placeholder="Razão social" required />
        <input name="document" placeholder="CNPJ/CPF" required />
        <input name="primary_contact" placeholder="Contato" />
        <input name="phone" placeholder="Telefone" />
        <button>Adicionar</button>
      </form>
    </section>
    ${table(["Nome", "Documento", "Contato", "Máquinas em uso", "Ações"], d.clients.map(c => {
      const active = d.contracts.filter(x => x.client_id === c.id && ["active", "closing"].includes(x.status)).length;
      return [c.legal_name, c.document, c.primary_contact, active, `<button data-cdel="${c.id}">Excluir</button> <button class='secondary' data-cdet='${c.id}'>Detalhe</button>`];
    }))}
    <section id="client-detail"></section>
  `;
  el("client-form").onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    state.clients.push({ id: uid("cl"), company_id: state.session.company_id, legal_name: fd.get("legal_name"), document: fd.get("document"), primary_contact: fd.get("primary_contact"), phone: fd.get("phone"), email: "", address: "" });
    saveState(); renderClients();
  };
  document.querySelectorAll("[data-cdel]").forEach(b => b.onclick = () => { state.clients = state.clients.filter(c => c.id !== b.dataset.cdel); saveState(); renderClients(); });
  document.querySelectorAll("[data-cdet]").forEach(b => b.onclick = () => showClientDetail(b.dataset.cdet));
}

function showClientDetail(id) {
  const d = data();
  const c = d.clients.find(x => x.id === id);
  const contracts = d.contracts.filter(x => x.client_id === id);
  const tickets = d.orders.filter(x => x.client_id === id);
  el("client-detail").innerHTML = `
    <section class="card">
      <h3>${c.legal_name}</h3>
      <p>${c.document} | ${c.phone || "-"}</p>
      <h4>Contratos ativos/histórico</h4>
      <div class="timeline">${contracts.map(ct => `<div class='timeline-item'>${ct.id} - ${findName(d.forklifts, ct.forklift_id, "code")} - ${ct.status}</div>`).join("") || "Sem contratos"}</div>
      <h4>Histórico de chamados</h4>
      <div class="timeline">${tickets.map(t => `<div class='timeline-item'>${t.title} - ${t.status}</div>`).join("") || "Sem chamados"}</div>
    </section>
  `;
}

function renderContracts() {
  const d = data();
  el("view").innerHTML = `
    <section class="card">
      <h3>Contratos de locação</h3>
      <form id="contract-form" class="row">
        <select name="client_id">${d.clients.map(c => `<option value="${c.id}">${c.legal_name}</option>`)}</select>
        <select name="forklift_id">${d.forklifts.map(f => `<option value="${f.id}">${f.code} (${f.status})</option>`)}</select>
        <input type="date" name="start_date" required />
        <input type="date" name="end_date" required />
        <input type="number" name="monthly_value" placeholder="Valor mensal" required />
        <button>Criar contrato</button>
      </form>
    </section>
    ${table(["Cliente", "Empilhadeira", "Período", "Valor", "Status", "Ações"], d.contracts.map(c => [
      findName(d.clients, c.client_id), findName(d.forklifts, c.forklift_id, "code"), `${c.start_date} a ${c.end_date}`, `R$ ${Number(c.monthly_value).toFixed(2)}`, badge(c.status), `<button data-x="${c.id}">Encerrar</button>`
    ]))}
  `;

  el("contract-form").onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const forkliftId = fd.get("forklift_id");
    const f = state.forklifts.find(x => x.id === forkliftId);
    const hasActive = state.contracts.some(c => c.forklift_id === forkliftId && ["active", "closing"].includes(c.status));
    if (f.status === "maintenance") return alert("Empilhadeira em manutenção não pode ir para novo contrato.");
    if (hasActive) return alert("Empilhadeira já vinculada a contrato ativo.");

    state.contracts.push({
      id: uid("ct"), company_id: state.session.company_id, client_id: fd.get("client_id"), forklift_id: forkliftId,
      start_date: fd.get("start_date"), end_date: fd.get("end_date"), monthly_value: Number(fd.get("monthly_value")), hour_allowance: 0,
      exceeded_hours: 0, status: "active", auto_renew: false, notes: ""
    });
    f.status = "rented";
    saveState(); renderContracts();
  };

  document.querySelectorAll("[data-x]").forEach(b => b.onclick = () => {
    const contract = state.contracts.find(c => c.id === b.dataset.x);
    contract.status = "finished";
    const forklift = state.forklifts.find(f => f.id === contract.forklift_id);
    if (forklift.status !== "maintenance") forklift.status = "available";
    saveState(); renderContracts();
  });
}

function renderTickets() {
  const d = data();
  el("view").innerHTML = `
    <section class="card">
      <h3>Chamados e manutenção</h3>
      <form id="ticket-form" class="row">
        <select name="forklift_id">${d.forklifts.map(f => `<option value="${f.id}">${f.code}</option>`)}</select>
        <select name="client_id"><option value="">Sem cliente</option>${d.clients.map(c => `<option value="${c.id}">${c.legal_name}</option>`)}</select>
        <input name="title" placeholder="Título" required />
        <input name="problem_report" placeholder="Problema" required />
        <select name="priority"><option>low</option><option>medium</option><option>high</option><option>critical</option></select>
        <button>Abrir chamado</button>
      </form>
    </section>
    ${table(["Abertura", "Empilhadeira", "Problema", "Prioridade", "Status", "Ações"], d.orders.map(o => [
      o.opened_at.slice(0,10), findName(d.forklifts, o.forklift_id, "code"), o.title, badge(o.priority), badge(o.status),
      `<button data-progress='${o.id}'>Avançar</button> <button class='secondary' data-done='${o.id}'>Concluir</button>`
    ]))}
  `;

  el("ticket-form").onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const forkliftId = fd.get("forklift_id");
    state.maintenance_orders.push({
      id: uid("mo"), company_id: state.session.company_id, forklift_id: forkliftId, client_id: fd.get("client_id") || null,
      assigned_technician_id: null, title: fd.get("title"), problem_report: fd.get("problem_report"), priority: fd.get("priority"), status: "open",
      opened_at: new Date().toISOString(), service_description: "", parts_replaced: ""
    });
    const fk = state.forklifts.find(f => f.id === forkliftId);
    fk.status = "maintenance";
    saveState(); renderTickets();
  };

  document.querySelectorAll("[data-progress]").forEach(b => b.onclick = () => {
    const o = state.maintenance_orders.find(x => x.id === b.dataset.progress);
    o.status = o.status === "open" ? "in_progress" : o.status === "in_progress" ? "waiting_parts" : "in_progress";
    saveState(); renderTickets();
  });

  document.querySelectorAll("[data-done]").forEach(b => b.onclick = () => {
    const o = state.maintenance_orders.find(x => x.id === b.dataset.done);
    o.status = "completed";
    const hasOpen = state.maintenance_orders.some(x => x.forklift_id === o.forklift_id && x.status !== "completed");
    const fk = state.forklifts.find(f => f.id === o.forklift_id);
    const hasActiveContract = state.contracts.some(c => c.forklift_id === fk.id && ["active", "closing"].includes(c.status));
    fk.status = hasOpen ? "maintenance" : (hasActiveContract ? "rented" : "available");
    saveState(); renderTickets();
  });
}

function renderPreventive() {
  const d = data();
  const due = d.forklifts
    .filter(f => f.hourmeter >= 1000 || f.hourmeter % 500 > 450)
    .map(f => ({ code: f.code, hourmeter: f.hourmeter, reason: f.hourmeter >= 1000 ? "Revisão geral" : "Aproximando revisão periódica" }));

  el("view").innerHTML = `
    <section class="card">
      <h3>Agenda de preventivas</h3>
      <p>Alertas por horímetro (MVP). Em produção: combinar data + horímetro + notificações.</p>
      ${table(["Empilhadeira", "Horímetro", "Motivo"], due.map(d => [d.code, `${d.hourmeter}h`, d.reason]))}
    </section>
  `;
}

function renderPortal() {
  const d = data();
  if (d.user.role !== "client") {
    el("view").innerHTML = `<section class='card'><h3>Portal do cliente</h3><p>Somente perfil cliente visualiza dados restritos. Use login cliente@beta.com para testar.</p></section>`;
    return;
  }

  const myContracts = d.contracts.filter(c => c.client_id === d.user.client_id);
  const myTickets = d.orders.filter(t => t.client_id === d.user.client_id);

  el("view").innerHTML = `
    <section class="card"><h3>Minhas empilhadeiras alugadas</h3>
      <div class="timeline">${myContracts.map(c => `<div class='timeline-item'>${findName(d.forklifts, c.forklift_id, "code")} - contrato ${c.id} (${c.status})</div>`).join("") || "Sem contratos"}</div>
    </section>
    <section class="card"><h3>Meus chamados</h3>
      ${table(["Data", "Título", "Prioridade", "Status"], myTickets.map(t => [t.opened_at.slice(0,10), t.title, badge(t.priority), badge(t.status)]))}
    </section>
  `;
}

function table(headers, rows) {
  return `<div class="table-wrap"><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("") || `<tr><td colspan="${headers.length}">Sem registros</td></tr>`}</tbody></table></div>`;
}

render();
