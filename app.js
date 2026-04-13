const STORAGE_KEY = "forkliftops-mvp-v2";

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
    { id: "f1", company_id: "c1", code: "EMP-001", model: "H50", manufacturer: "Hyster", load_capacity_kg: 5000, fuel_type: "Diesel", hourmeter: 1740, next_review_hours: 2000, year: 2020, serial_number: "HX001", status: "rented", current_location: "Beta Armazéns", notes: "Operação contínua" },
    { id: "f2", company_id: "c1", code: "EMP-002", model: "E35", manufacturer: "Toyota", load_capacity_kg: 3500, fuel_type: "Elétrica", hourmeter: 980, next_review_hours: 1000, year: 2022, serial_number: "TY002", status: "maintenance", current_location: "Oficina", notes: "Troca de bomba" },
    { id: "f3", company_id: "c1", code: "EMP-003", model: "GC30", manufacturer: "Clark", load_capacity_kg: 3000, fuel_type: "GLP", hourmeter: 620, next_review_hours: 1000, year: 2023, serial_number: "CK003", status: "available", current_location: "Pátio", notes: "" }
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
  ["dashboard", "📊", "Dashboard"],
  ["forklifts", "🛠️", "Frota"],
  ["clients", "🏢", "Clientes"],
  ["contracts", "📄", "Contratos"],
  ["tickets", "🚨", "Chamados"],
  ["preventive", "🗓️", "Preventivas"],
  ["portal", "🤝", "Portal Cliente"]
];

let state = loadState();

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : structuredClone(seed);
}
function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function uid(prefix) { return `${prefix}_${Math.random().toString(36).slice(2, 8)}`; }
function el(id) { return document.getElementById(id); }

function render() {
  const app = el("app");
  if (!state.session) return renderLogin(app);

  app.innerHTML = el("shell-template").innerHTML;
  const user = state.users.find(u => u.id === state.session.user_id);
  el("logged-user").textContent = `${user.full_name} · ${translateRole(user.role)}`;
  el("logout-btn").onclick = () => { state.session = null; saveState(); render(); };

  renderMenu(user.role);
  const search = el("global-search");
  search.oninput = () => renderRoute(search.value.trim().toLowerCase());

  renderRoute();
  window.onhashchange = () => renderRoute(search.value.trim().toLowerCase());
}

function renderLogin(root) {
  root.innerHTML = el("login-template").innerHTML;
  el("login-form").onsubmit = (e) => {
    e.preventDefault();
    const email = el("email").value.trim().toLowerCase();
    const user = state.users.find(u => u.email.toLowerCase() === email);
    if (!user) return toast("Usuário não encontrado nos mocks.");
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
    .map(([key, icon, label]) => `<a href="#/${key}" data-key="${key}"><span>${icon}</span>${label}</a>`)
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

function renderRoute(searchTerm = "") {
  const key = (location.hash.split("/")[1] || "dashboard").split("?")[0];
  document.querySelectorAll("#menu a").forEach(a => a.classList.toggle("active", a.dataset.key === key));

  const views = {
    dashboard: renderDashboard,
    forklifts: renderForklifts,
    clients: renderClients,
    contracts: renderContracts,
    tickets: renderTickets,
    preventive: renderPreventive,
    portal: renderPortal
  };
  (views[key] || renderDashboard)(searchTerm);
}

function renderDashboard() {
  const d = data();
  const contractsAtivos = d.contracts.filter(c => ["active", "closing"].includes(c.status));
  const dueContracts = contractsAtivos.filter(c => daysTo(c.end_date) <= 15);
  const criticalOrders = d.orders.filter(o => o.priority === "critical" && o.status !== "completed");
  const revisions = d.forklifts.filter(f => f.next_review_hours - f.hourmeter <= 120 || f.status === "maintenance");

  el("view").innerHTML = `
    ${pageHeader("Dashboard operacional", "Leitura rápida da saúde da operação e ações urgentes.", "<div class='quick-actions'><a href='#/tickets'><button>Ver chamados</button></a><a href='#/contracts'><button class='secondary'>Novo contrato</button></a></div>")}

    <section class="grid">
      ${kpiCard("Máquinas disponíveis", d.forklifts.filter(f => f.status === "available").length, "Prontas para nova locação")}
      ${kpiCard("Máquinas alugadas", d.forklifts.filter(f => f.status === "rented").length, "Em contrato ativo")}
      ${kpiCard("Em manutenção", d.forklifts.filter(f => f.status === "maintenance").length, "Impactam disponibilidade")}
      ${kpiCard("Contratos vencendo", dueContracts.length, "Próximos 15 dias")}
      ${kpiCard("Chamados em aberto", d.orders.filter(o => o.status !== "completed").length, "Fila de atendimento")}
      ${kpiCard("Revisões próximas", revisions.length, "Por horímetro")}
    </section>

    <section class="split">
      <article class="panel">
        <div class="panel-header"><h3>Alertas prioritários</h3><span class='muted'>Foco no que precisa ação</span></div>
        <div class="panel-body alert-list">
          ${criticalOrders.map(o => `<div class='alert-item'><strong>🚨 ${o.title}</strong><div>${findForkliftCode(o.forklift_id)} · prioridade ${badge(o.priority)}</div></div>`).join("") || `<div class='empty'>Sem chamados críticos no momento.</div>`}
          ${dueContracts.map(c => `<div class='alert-item'><strong>📄 Contrato ${c.id} vencendo</strong><div>${findClientName(c.client_id)} · em ${daysTo(c.end_date)} dias</div></div>`).join("") || `<div class='empty'>Sem contratos urgentes.</div>`}
        </div>
      </article>

      <div class="card-stack">
        <article class="panel">
          <div class="panel-header"><h3>Chamados recentes</h3></div>
          <div class="panel-body timeline">
            ${d.orders.slice(0, 4).map(o => `<div class='timeline-item'>${formatDate(o.opened_at)} · ${o.title}<br><small class='muted'>${findForkliftCode(o.forklift_id)} · ${translateStatus(o.status)}</small></div>`).join("") || `<div class='empty'>Sem chamados recentes.</div>`}
          </div>
        </article>
        <article class="panel">
          <div class="panel-header"><h3>Contratos próximos</h3></div>
          <div class="panel-body timeline">
            ${contractsAtivos.slice(0, 4).map(c => `<div class='timeline-item'>${findClientName(c.client_id)} · ${findForkliftCode(c.forklift_id)}<br><small class='muted'>Fim ${formatDate(c.end_date)} · ${badge(c.status)}</small></div>`).join("") || `<div class='empty'>Sem contratos ativos.</div>`}
          </div>
        </article>
      </div>
    </section>
  `;
}

function renderForklifts(searchTerm = "") {
  const d = data();
  const filtered = d.forklifts.filter(f => `${f.code} ${f.model} ${f.manufacturer} ${f.current_location}`.toLowerCase().includes(searchTerm));

  el("view").innerHTML = `
    ${pageHeader("Gestão de frota", "Controle de disponibilidade, contrato atual e revisão.")}

    <section class="panel">
      <div class="panel-header"><h3>Nova empilhadeira</h3><span class='muted'>Cadastro rápido</span></div>
      <div class="panel-body">
        <form id="forklift-form" class="inline-form">
          <input name="code" placeholder="Código" required />
          <input name="model" placeholder="Modelo" required />
          <input name="manufacturer" placeholder="Fabricante" />
          <input name="load_capacity_kg" type="number" placeholder="Capacidade kg" />
          <input name="next_review_hours" type="number" placeholder="Próx. revisão (h)" />
          <select name="status">
            <option value="available">Disponível</option>
            <option value="rented">Alugada</option>
            <option value="maintenance">Manutenção</option>
            <option value="inactive">Inativa</option>
          </select>
          <button>Cadastrar</button>
        </form>
      </div>
    </section>

    ${table(["Código", "Modelo", "Cliente atual", "Status", "Horímetro", "Próx. revisão", "Ações"], filtered.map(f => {
      const activeContract = d.contracts.find(c => c.forklift_id === f.id && ["active", "closing"].includes(c.status));
      return [
        `<strong>${f.code}</strong><br><small class='muted'>${f.serial_number || "Sem série"}</small>`,
        `${f.manufacturer} ${f.model}`,
        activeContract ? findClientName(activeContract.client_id) : "-",
        badge(f.status),
        `${f.hourmeter}h`,
        `${f.next_review_hours || "-"}h`,
        `<button data-det='${f.id}' class='secondary'>Detalhe</button> <button data-del='${f.id}' class='ghost'>Excluir</button>`
      ];
    }))}
    <section id="forklift-detail"></section>
  `;

  el("forklift-form").onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    state.forklifts.push({
      id: uid("f"), company_id: state.session.company_id,
      code: fd.get("code"), model: fd.get("model"), manufacturer: fd.get("manufacturer"),
      load_capacity_kg: Number(fd.get("load_capacity_kg")) || 0, fuel_type: "", hourmeter: 0,
      next_review_hours: Number(fd.get("next_review_hours")) || 500, year: new Date().getFullYear(), serial_number: "",
      status: fd.get("status"), current_location: "Pátio", notes: ""
    });
    saveState();
    toast("Empilhadeira cadastrada.");
    renderForklifts(searchTerm);
  };

  bindClicks({
    "[data-del]": (btn) => {
      state.forklifts = state.forklifts.filter(f => f.id !== btn.dataset.del);
      saveState();
      renderForklifts(searchTerm);
    },
    "[data-det]": (btn) => showForkliftDetail(btn.dataset.det)
  });
}

function showForkliftDetail(id) {
  const d = data();
  const f = d.forklifts.find(x => x.id === id);
  const contracts = d.contracts.filter(c => c.forklift_id === id);
  const orders = d.orders.filter(o => o.forklift_id === id);

  el("forklift-detail").innerHTML = `
    <section class='split'>
      <article class='panel'>
        <div class='panel-header'><h3>Visão geral · ${f.code}</h3></div>
        <div class='panel-body timeline'>
          <div class='timeline-item'><strong>Status:</strong> ${badge(f.status)}</div>
          <div class='timeline-item'><strong>Modelo:</strong> ${f.manufacturer} ${f.model}</div>
          <div class='timeline-item'><strong>Horímetro:</strong> ${f.hourmeter}h · <strong>Próxima revisão:</strong> ${f.next_review_hours}h</div>
          <div class='timeline-item'><strong>Observações:</strong> ${f.notes || "Sem observações"}</div>
        </div>
      </article>

      <div class='card-stack'>
        <article class='panel'>
          <div class='panel-header'><h3>Contrato atual / histórico</h3></div>
          <div class='panel-body timeline'>
            ${contracts.map(c => `<div class='timeline-item'>${c.id} · ${findClientName(c.client_id)}<br><small class='muted'>${c.start_date} → ${c.end_date} · ${badge(c.status)}</small></div>`).join("") || "<div class='empty'>Sem contratos.</div>"}
          </div>
        </article>
        <article class='panel'>
          <div class='panel-header'><h3>Histórico de manutenção</h3></div>
          <div class='panel-body timeline'>
            ${orders.map(o => `<div class='timeline-item'>${formatDate(o.opened_at)} · ${o.title}<br><small class='muted'>${translateStatus(o.status)} · ${badge(o.priority)}</small></div>`).join("") || "<div class='empty'>Sem manutenções registradas.</div>"}
          </div>
        </article>
      </div>
    </section>
  `;
}

function renderClients(searchTerm = "") {
  const d = data();
  const filtered = d.clients.filter(c => `${c.legal_name} ${c.document} ${c.primary_contact}`.toLowerCase().includes(searchTerm));

  el("view").innerHTML = `
    ${pageHeader("Clientes", "Painel de conta com contratos, máquinas em uso e relacionamento.")}

    <section class="panel">
      <div class="panel-header"><h3>Novo cliente</h3></div>
      <div class="panel-body">
        <form id="client-form" class="inline-form">
          <input name="legal_name" placeholder="Razão social" required />
          <input name="document" placeholder="CNPJ/CPF" required />
          <input name="primary_contact" placeholder="Contato" />
          <input name="phone" placeholder="Telefone" />
          <button>Adicionar</button>
        </form>
      </div>
    </section>

    ${table(["Cliente", "Contato", "Contratos ativos", "Chamados", "Ações"], filtered.map(c => {
      const activeContracts = d.contracts.filter(x => x.client_id === c.id && ["active", "closing"].includes(x.status)).length;
      const openTickets = d.orders.filter(x => x.client_id === c.id && x.status !== "completed").length;
      return [
        `<strong>${c.legal_name}</strong><br><small class='muted'>${c.document}</small>`,
        `${c.primary_contact || "-"}<br><small class='muted'>${c.phone || ""}</small>`,
        activeContracts,
        openTickets,
        `<button data-cdet='${c.id}' class='secondary'>Abrir painel</button> <button data-cdel='${c.id}' class='ghost'>Excluir</button>`
      ];
    }))}
    <section id='client-detail'></section>
  `;

  el("client-form").onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    state.clients.push({
      id: uid("cl"), company_id: state.session.company_id,
      legal_name: fd.get("legal_name"), document: fd.get("document"),
      primary_contact: fd.get("primary_contact"), phone: fd.get("phone"), email: "", address: ""
    });
    saveState();
    toast("Cliente cadastrado.");
    renderClients(searchTerm);
  };

  bindClicks({
    "[data-cdel]": (btn) => {
      state.clients = state.clients.filter(c => c.id !== btn.dataset.cdel);
      saveState();
      renderClients(searchTerm);
    },
    "[data-cdet]": (btn) => showClientDetail(btn.dataset.cdet)
  });
}

function showClientDetail(id) {
  const d = data();
  const client = d.clients.find(c => c.id === id);
  const contracts = d.contracts.filter(c => c.client_id === id);
  const tickets = d.orders.filter(o => o.client_id === id);
  const inUse = contracts.filter(c => ["active", "closing"].includes(c.status));

  el("client-detail").innerHTML = `
    <section class='split'>
      <article class='panel'>
        <div class='panel-header'><h3>Painel da conta · ${client.legal_name}</h3></div>
        <div class='panel-body timeline'>
          <div class='timeline-item'><strong>Documento:</strong> ${client.document}</div>
          <div class='timeline-item'><strong>Contato:</strong> ${client.primary_contact || "-"} · ${client.phone || "-"}</div>
          <div class='timeline-item'><strong>Máquinas em uso:</strong> ${inUse.length}</div>
        </div>
      </article>

      <div class='card-stack'>
        <article class='panel'><div class='panel-header'><h3>Contratos</h3></div><div class='panel-body timeline'>${contracts.map(c => `<div class='timeline-item'>${c.id} · ${findForkliftCode(c.forklift_id)}<br><small class='muted'>${formatDate(c.end_date)} · ${badge(c.status)}</small></div>`).join("") || "<div class='empty'>Sem contratos.</div>"}</div></article>
        <article class='panel'><div class='panel-header'><h3>Chamados recentes</h3></div><div class='panel-body timeline'>${tickets.map(t => `<div class='timeline-item'>${t.title}<br><small class='muted'>${translateStatus(t.status)} · ${badge(t.priority)}</small></div>`).join("") || "<div class='empty'>Sem chamados.</div>"}</div></article>
      </div>
    </section>
  `;
}

function renderContracts(searchTerm = "") {
  const d = data();
  const filtered = d.contracts.filter(c => `${c.id} ${findClientName(c.client_id)} ${findForkliftCode(c.forklift_id)}`.toLowerCase().includes(searchTerm));

  el("view").innerHTML = `
    ${pageHeader("Contratos de locação", "Cadastre e acompanhe vencimentos, valor e horas contratadas.")}

    <section class='panel'>
      <div class='panel-header'><h3>Novo contrato</h3><span class='muted'>Formulário em blocos lógicos</span></div>
      <div class='panel-body'>
        <form id='contract-form' class='inline-form'>
          <select name='client_id'>${d.clients.map(c => `<option value='${c.id}'>Cliente: ${c.legal_name}</option>`).join("")}</select>
          <select name='forklift_id'>${d.forklifts.map(f => `<option value='${f.id}'>Máquina: ${f.code} (${translateStatus(f.status)})</option>`).join("")}</select>
          <input type='date' name='start_date' required />
          <input type='date' name='end_date' required />
          <input type='number' name='monthly_value' placeholder='Valor mensal' required />
          <input type='number' name='hour_allowance' placeholder='Franquia de horas' />
          <button>Criar contrato</button>
        </form>
      </div>
    </section>

    ${table(["Cliente", "Máquina", "Período", "Valor", "Situação", "Ações"], filtered.map(c => {
      const dueSoon = ["active", "closing"].includes(c.status) && daysTo(c.end_date) <= 15;
      return [
        findClientName(c.client_id),
        findForkliftCode(c.forklift_id),
        `${formatDate(c.start_date)} → ${formatDate(c.end_date)}`,
        `R$ ${Number(c.monthly_value).toFixed(2)}<br><small class='muted'>Franquia: ${c.hour_allowance || 0}h</small>`,
        dueSoon ? `${badge("vencendo")} ${badge(c.status)}` : badge(c.status),
        `<button data-end='${c.id}' class='ghost'>Encerrar</button>`
      ];
    }))}
  `;

  el("contract-form").onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const forkliftId = fd.get("forklift_id");
    const forklift = state.forklifts.find(f => f.id === forkliftId);
    const hasActive = state.contracts.some(c => c.forklift_id === forkliftId && ["active", "closing"].includes(c.status));

    if (forklift.status === "maintenance") return toast("Empilhadeira em manutenção não pode entrar em contrato.");
    if (hasActive) return toast("Empilhadeira já vinculada a contrato ativo.");

    state.contracts.push({
      id: uid("ct"), company_id: state.session.company_id,
      client_id: fd.get("client_id"), forklift_id: forkliftId,
      start_date: fd.get("start_date"), end_date: fd.get("end_date"),
      monthly_value: Number(fd.get("monthly_value")), hour_allowance: Number(fd.get("hour_allowance")) || 0,
      exceeded_hours: 0, status: "active", auto_renew: false, notes: ""
    });
    forklift.status = "rented";
    saveState();
    toast("Contrato criado.");
    renderContracts(searchTerm);
  };

  bindClicks({
    "[data-end]": (btn) => {
      const contract = state.contracts.find(c => c.id === btn.dataset.end);
      contract.status = "finished";
      const forklift = state.forklifts.find(f => f.id === contract.forklift_id);
      if (forklift.status !== "maintenance") forklift.status = "available";
      saveState();
      renderContracts(searchTerm);
    }
  });
}

function renderTickets(searchTerm = "") {
  const d = data();
  const filtered = d.orders.filter(o => `${o.title} ${o.problem_report} ${findForkliftCode(o.forklift_id)}`.toLowerCase().includes(searchTerm));

  el("view").innerHTML = `
    ${pageHeader("Chamados e manutenção", "Priorize urgências e acompanhe evolução por etapa.")}

    <section class='panel'>
      <div class='panel-header'><h3>Abrir chamado técnico</h3></div>
      <div class='panel-body'>
        <form id='ticket-form' class='inline-form'>
          <select name='forklift_id'>${d.forklifts.map(f => `<option value='${f.id}'>${f.code}</option>`).join("")}</select>
          <select name='client_id'><option value=''>Sem cliente</option>${d.clients.map(c => `<option value='${c.id}'>${c.legal_name}</option>`).join("")}</select>
          <input name='title' placeholder='Título' required />
          <input name='problem_report' placeholder='Descrição do problema' required />
          <select name='priority'><option>low</option><option>medium</option><option>high</option><option>critical</option></select>
          <button>Abrir chamado</button>
        </form>
      </div>
    </section>

    ${table(["Chamado", "Prioridade", "Status", "Tempo em aberto", "Técnico", "Ações"], filtered.map(o => {
      const openHours = hoursSince(o.opened_at);
      const tech = state.users.find(u => u.id === o.assigned_technician_id)?.full_name || "Não atribuído";
      return [
        `<strong>${o.title}</strong><br><small class='muted'>${findForkliftCode(o.forklift_id)} · ${o.problem_report}</small>`,
        badge(o.priority),
        `${statusSteps(o.status)}<br><small class='muted'>${translateStatus(o.status)}</small>`,
        `${openHours}h`,
        tech,
        `<button data-step='${o.id}' class='secondary'>Avançar</button> <button data-done='${o.id}' class='ghost'>Concluir</button>`
      ];
    }))}
  `;

  el("ticket-form").onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const forkliftId = fd.get("forklift_id");
    state.maintenance_orders.push({
      id: uid("mo"), company_id: state.session.company_id, forklift_id: forkliftId, client_id: fd.get("client_id") || null,
      assigned_technician_id: "u3", title: fd.get("title"), problem_report: fd.get("problem_report"),
      priority: fd.get("priority"), status: "open", opened_at: new Date().toISOString(), service_description: "", parts_replaced: ""
    });
    const forklift = state.forklifts.find(f => f.id === forkliftId);
    forklift.status = "maintenance";
    saveState();
    toast("Chamado aberto.");
    renderTickets(searchTerm);
  };

  bindClicks({
    "[data-step]": (btn) => {
      const order = state.maintenance_orders.find(o => o.id === btn.dataset.step);
      order.status = order.status === "open" ? "in_progress" : order.status === "in_progress" ? "waiting_parts" : "in_progress";
      saveState();
      renderTickets(searchTerm);
    },
    "[data-done]": (btn) => {
      const order = state.maintenance_orders.find(o => o.id === btn.dataset.done);
      order.status = "completed";
      const forklift = state.forklifts.find(f => f.id === order.forklift_id);
      const hasOpen = state.maintenance_orders.some(o => o.forklift_id === order.forklift_id && o.status !== "completed");
      const activeContract = state.contracts.some(c => c.forklift_id === order.forklift_id && ["active", "closing"].includes(c.status));
      forklift.status = hasOpen ? "maintenance" : (activeContract ? "rented" : "available");
      saveState();
      renderTickets(searchTerm);
    }
  });
}

function renderPreventive() {
  const d = data();
  const due = d.forklifts
    .map(f => ({ ...f, remaining: (f.next_review_hours || 0) - f.hourmeter }))
    .filter(f => f.remaining <= 120);

  el("view").innerHTML = `
    ${pageHeader("Agenda de preventivas", "Antecipe paradas e reduza manutenção reativa.")}
    <section class='panel'>
      <div class='panel-header'><h3>Revisões próximas</h3></div>
      <div class='panel-body'>
        ${table(["Máquina", "Horímetro", "Próxima revisão", "Janela", "Status"], due.map(f => [
          f.code,
          `${f.hourmeter}h`,
          `${f.next_review_hours}h`,
          f.remaining <= 0 ? "Vencida" : `Faltam ${f.remaining}h`,
          f.remaining <= 0 ? badge("critical") : badge("medium")
        ]))}
      </div>
    </section>
  `;
}

function renderPortal(searchTerm = "") {
  const d = data();
  if (d.user.role !== "client") {
    el("view").innerHTML = `${pageHeader("Portal do cliente", "Experiência simplificada para acompanhamento e chamados.")}
    <section class='panel'><div class='panel-body'><div class='empty'>Use o login <strong>cliente@beta.com</strong> para ver a experiência de cliente.</div></div></section>`;
    return;
  }

  const myContracts = d.contracts.filter(c => c.client_id === d.user.client_id);
  const myTickets = d.orders.filter(o => o.client_id === d.user.client_id && `${o.title} ${o.problem_report}`.toLowerCase().includes(searchTerm));

  el("view").innerHTML = `
    ${pageHeader("Meu painel", "Visão simples de máquinas, contratos e atendimento.")}

    <section class='split'>
      <article class='panel'>
        <div class='panel-header'><h3>Máquinas alugadas</h3></div>
        <div class='panel-body timeline'>
          ${myContracts.map(c => `<div class='timeline-item'><strong>${findForkliftCode(c.forklift_id)}</strong><br><small class='muted'>Contrato ${c.id} · ${badge(c.status)}</small></div>`).join("") || "<div class='empty'>Você não possui máquinas ativas.</div>"}
        </div>
      </article>

      <article class='panel'>
        <div class='panel-header'><h3>Atendimentos</h3></div>
        <div class='panel-body timeline'>
          ${myTickets.map(t => `<div class='timeline-item'>${t.title}<br><small class='muted'>${translateStatus(t.status)} · ${badge(t.priority)}</small></div>`).join("") || "<div class='empty'>Sem chamados registrados.</div>"}
        </div>
      </article>
    </section>

    <section class='panel'>
      <div class='panel-header'><h3>Abrir chamado</h3></div>
      <div class='panel-body'>
        <form id='portal-ticket-form' class='inline-form'>
          <select name='forklift_id'>${myContracts.map(c => `<option value='${c.forklift_id}'>${findForkliftCode(c.forklift_id)}</option>`).join("")}</select>
          <input name='title' placeholder='Assunto' required />
          <input name='problem_report' placeholder='Descreva o problema' required />
          <button>Enviar</button>
        </form>
      </div>
    </section>
  `;

  const form = el("portal-ticket-form");
  if (form) {
    form.onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      state.maintenance_orders.push({
        id: uid("mo"), company_id: state.session.company_id, client_id: d.user.client_id,
        forklift_id: fd.get("forklift_id"), assigned_technician_id: "u3", priority: "medium", status: "open",
        title: fd.get("title"), problem_report: fd.get("problem_report"), opened_at: new Date().toISOString(),
        service_description: "", parts_replaced: ""
      });
      saveState();
      toast("Chamado enviado. Nossa equipe irá retornar em breve.");
      renderPortal(searchTerm);
    };
  }
}

function pageHeader(title, subtitle, actions = "") {
  return `<section class='page-header'><div><h2>${title}</h2><p>${subtitle}</p></div>${actions}</section>`;
}
function kpiCard(title, value, foot) {
  return `<article class='panel'><div class='panel-body'><div class='kpi-title'>${title}</div><div class='kpi-value'>${value}</div><div class='kpi-foot'>${foot}</div></div></article>`;
}
function table(headers, rows) {
  return `<div class='table-wrap'><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.length ? rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("") : `<tr><td colspan='${headers.length}'><div class='empty'>Sem registros para os filtros atuais.</div></td></tr>`}</tbody></table></div>`;
}
function bindClicks(map) {
  Object.entries(map).forEach(([selector, fn]) => {
    document.querySelectorAll(selector).forEach(btn => btn.onclick = () => fn(btn));
  });
}

function translateRole(role) {
  const map = { admin: "Administrador", operator: "Operação", technician: "Técnico", client: "Cliente" };
  return map[role] || role;
}
function translateStatus(s) {
  const map = {
    available: "Disponível", rented: "Alugada", maintenance: "Em manutenção", inactive: "Inativa",
    active: "Ativo", closing: "Vencendo", expired: "Vencido", finished: "Finalizado",
    open: "Aberto", in_progress: "Em atendimento", waiting_parts: "Aguardando peça", completed: "Concluído"
  };
  return map[s] || s;
}
function badge(value) {
  const labels = { critical: "Crítica", high: "Alta", medium: "Média", low: "Baixa", vencendo: "Vencendo" };
  return `<span class='badge ${value}'>${labels[value] || translateStatus(value)}</span>`;
}
function statusSteps(status) {
  const step = { open: 1, in_progress: 2, waiting_parts: 3, completed: 4 }[status] || 1;
  return `●`.repeat(step) + `○`.repeat(4 - step);
}

function findClientName(id) {
  return state.clients.find(c => c.id === id)?.legal_name || "-";
}
function findForkliftCode(id) {
  return state.forklifts.find(f => f.id === id)?.code || "-";
}
function daysTo(date) {
  return Math.ceil((new Date(date) - new Date()) / 86400000);
}
function formatDate(date) {
  return new Date(date).toLocaleDateString("pt-BR");
}
function hoursSince(date) {
  return Math.max(1, Math.floor((Date.now() - new Date(date).getTime()) / 36e5));
}
function toast(message) {
  alert(message);
}

render();
