const STORAGE_KEY = "sitio-sao-bento:v2";

const seedData = {
  entries: [
    makeEntry("expense", "Insumos", today(-12), 1850, "Adubo para area de mandioca", "Adubo NPK"),
    makeEntry("expense", "Equipamentos", today(-6), 420, "Diesel para entrega", "Caminhao"),
    makeEntry("expense", "Manutencao", today(-4), 760, "Troca de oleo do trator", "Trator"),
    makeEntry("income", "Venda de mandioca", today(-2), 3200, "Venda para Mercado Central", "Mercado Central")
  ],
  equipment: [
    { id: crypto.randomUUID(), name: "Caminhao", tracking: "km", current: 128400 },
    { id: crypto.randomUUID(), name: "Trator", tracking: "horas", current: 3420 }
  ],
  inputs: [
    { id: crypto.randomUUID(), name: "Adubo NPK", tracking: "sacos", current: 18 },
    { id: crypto.randomUUID(), name: "Maniva", tracking: "unidades", current: 6000 }
  ],
  people: [{ id: crypto.randomUUID(), name: "Equipe de plantio", role: "Plantio e limpeza", tracking: "diaria" }],
  suppliers: [{ id: crypto.randomUUID(), name: "Agropecuaria Sao Bento", phone: "(65) 99999-1111", type: "Insumos" }],
  clients: [{ id: crypto.randomUUID(), name: "Mercado Central", phone: "(65) 99999-0000", city: "Cuiaba/MT" }],
  deliveries: [{ id: crypto.randomUUID(), client: "Mercado Central", date: today(3), product: "Mandioca", quantity: 850, unit: "kg", amount: 2550, status: "Programada" }]
};

let state = loadState();
const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

const registryConfig = {
  equipment: { form: "equipment-form", tab: "equipment-registry", list: "equipment-list", detail: (item) => `${item.current || 0} ${item.tracking}` },
  inputs: { form: "input-form", tab: "input-registry", list: "input-list", detail: (item) => `${item.current || 0} ${item.tracking} em estoque` },
  people: { form: "person-form", tab: "labor-registry", list: "person-list", detail: (item) => `${item.role || "Sem funcao"} | ${item.tracking}` },
  suppliers: { form: "supplier-form", tab: "supplier-registry", list: "supplier-list", detail: (item) => `${item.phone || "Sem telefone"} | ${item.type || "Sem tipo"}` },
  clients: { form: "client-form", tab: "client-registry", list: "client-list", detail: (item) => `${item.phone || "Sem telefone"} | ${item.city || "Sem cidade"}` }
};

const expenseTabs = {
  Equipamentos: "equipment-expenses",
  Manutencao: "maintenance-expenses",
  Insumos: "input-expenses",
  Documentacao: "document-expenses"
};

document.addEventListener("DOMContentLoaded", async () => {
  setupNavigation();
  setupTabs();
  setupForms();
  setupItemActions();
  setDefaultDates();
  await loadRemoteState();
  render();
});

function makeEntry(kind, category, date, amount, description, linkedTo = "") {
  return { id: crypto.randomUUID(), kind, category, date, amount, description, linkedTo };
}

function today(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toISOString().slice(0, 10);
}

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return structuredClone(seedData);
  return { suppliers: [], ...structuredClone(seedData), ...JSON.parse(saved) };
}

async function loadRemoteState() {
  if (!window.SaoBentoDatabase?.enabled) return;
  const remote = await window.SaoBentoDatabase.load();
  if (remote) {
    state = { suppliers: [], ...state, ...remote };
    saveLocalState();
  }
}

function saveLocalState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

async function persistState() {
  saveLocalState();
  if (window.SaoBentoDatabase?.enabled) await window.SaoBentoDatabase.save(state);
}

function setupNavigation() {
  document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => showView(button.dataset.view)));
  document.querySelectorAll("[data-view-link]").forEach((button) => button.addEventListener("click", () => showView(button.dataset.viewLink)));
  document.querySelector("[data-open-quick-entry]").addEventListener("click", () => {
    showView("expenses");
    document.querySelector("#equipment-expenses input[name='amount']").focus();
  });
}

function setupTabs() {
  document.querySelectorAll("[data-tab-group]").forEach((button) => button.addEventListener("click", () => showTab(button.dataset.tabGroup, button.dataset.tab)));
}

function showView(viewId) {
  const titles = { dashboard: "Painel", expenses: "Gastos", registry: "Cadastros", deliveries: "Entregas", reports: "Relatorios" };
  document.querySelectorAll(".view").forEach((view) => view.classList.toggle("is-active", view.id === viewId));
  document.querySelectorAll(".nav-item").forEach((button) => button.classList.toggle("is-active", button.dataset.view === viewId));
  document.querySelector("#view-title").textContent = titles[viewId] || "Painel";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showTab(group, target) {
  if (!target) return;
  document.querySelectorAll(`[data-tab-group="${group}"]`).forEach((tab) => tab.classList.toggle("is-active", tab.dataset.tab === target));
  document.querySelectorAll(`[data-tab-panel="${group}"]`).forEach((panel) => panel.classList.toggle("is-active", panel.id === target));
}

function setupForms() {
  document.querySelectorAll("form").forEach((form) => {
    const button = form.querySelector("button[type='submit']");
    if (button) form.dataset.defaultSubmit = button.textContent;
  });

  document.querySelectorAll(".expense-form").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      const entry = makeEntry("expense", form.dataset.expenseCategory, data.date, Number(data.amount), data.description, data.linkedTo);
      if (form.dataset.editId) updateItem("entries", form.dataset.editId, entry);
      else state.entries.unshift(entry);
      resetForm(form);
      await persistState();
      render();
    });
  });

  bindForm("equipment-form", (data, form) => upsertFromForm("equipment", form, { id: crypto.randomUUID(), name: data.name, tracking: data.tracking, current: Number(data.current || 0) }));
  bindForm("input-form", (data, form) => upsertFromForm("inputs", form, { id: crypto.randomUUID(), name: data.name, tracking: data.tracking, current: Number(data.current || 0) }));
  bindForm("person-form", (data, form) => upsertFromForm("people", form, { id: crypto.randomUUID(), name: data.name, role: data.role, tracking: data.tracking }));
  bindForm("supplier-form", (data, form) => upsertFromForm("suppliers", form, { id: crypto.randomUUID(), name: data.name, phone: data.phone, type: data.type }));
  bindForm("client-form", (data, form) => upsertFromForm("clients", form, { id: crypto.randomUUID(), name: data.name, phone: data.phone, city: data.city }));
  bindForm("delivery-form", (data, form) => {
    const delivery = { id: crypto.randomUUID(), client: data.client, date: data.date, product: data.product, quantity: Number(data.quantity), unit: data.unit, amount: Number(data.amount || 0), status: "Programada" };
    if (form.dataset.editId) {
      delivery.id = form.dataset.editId;
      updateItem("deliveries", form.dataset.editId, delivery);
    } else state.deliveries.push(delivery);
    syncDeliveryIncome(delivery);
    resetForm(form);
  });

  document.querySelector("#export-csv").addEventListener("click", exportCsv);
}

function bindForm(id, onSubmit) {
  const form = document.getElementById(id);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    onSubmit(Object.fromEntries(new FormData(form).entries()), form);
    await persistState();
    render();
  });
}

function upsertFromForm(collection, form, item) {
  if (form.dataset.editId) {
    item.id = form.dataset.editId;
    updateItem(collection, form.dataset.editId, item);
  } else state[collection].push(item);
  resetForm(form);
}

function updateItem(collection, id, replacement) {
  const index = state[collection].findIndex((item) => item.id === id);
  if (index >= 0) state[collection][index] = { ...state[collection][index], ...replacement, id };
}

function resetForm(form) {
  form.reset();
  delete form.dataset.editId;
  const button = form.querySelector("button[type='submit']");
  if (button && form.dataset.defaultSubmit) button.textContent = form.dataset.defaultSubmit;
  setDefaultDates();
}

function syncDeliveryIncome(delivery) {
  const amount = Number(delivery.amount || 0);
  const incomeIndex = state.entries.findIndex((entry) => entry.sourceDeliveryId === delivery.id);
  if (amount <= 0 && incomeIndex >= 0) {
    state.entries.splice(incomeIndex, 1);
    return;
  }
  if (amount > 0 && incomeIndex >= 0) {
    state.entries[incomeIndex] = { ...state.entries[incomeIndex], date: delivery.date, amount, description: `Entrega para ${delivery.client}`, linkedTo: delivery.client };
    return;
  }
  if (amount > 0) state.entries.unshift({ ...makeEntry("income", "Venda de mandioca", delivery.date, amount, `Entrega para ${delivery.client}`, delivery.client), sourceDeliveryId: delivery.id });
}

function setupItemActions() {
  document.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const { action, id, collection } = button.dataset;

    if (action === "edit-entry") return editEntry(id);
    if (action === "edit-registry") return editRegistryItem(collection, id);
    if (action === "edit-delivery") return editDelivery(id);

    if (action === "delete-entry") {
      if (!confirm("Excluir este lancamento?")) return;
      state.entries = state.entries.filter((entry) => entry.id !== id);
    }
    if (action === "delete-registry") {
      if (!confirm("Excluir este cadastro?")) return;
      state[collection] = state[collection].filter((item) => item.id !== id);
    }
    if (action === "delete-delivery") {
      if (!confirm("Excluir esta entrega?")) return;
      state.deliveries = state.deliveries.filter((delivery) => delivery.id !== id);
      state.entries = state.entries.filter((entry) => entry.sourceDeliveryId !== id);
    }
    await persistState();
    render();
  });
}

function setDefaultDates() {
  document.querySelectorAll("input[type='date']").forEach((input) => {
    if (!input.value) input.value = today();
  });
}

function render() {
  renderSelectOptions();
  renderDashboard();
  renderExpenseLists();
  renderTables();
  renderRegistry();
  renderDeliveries();
  renderReports();
}

function renderSelectOptions() {
  fillSelects("equipment", state.equipment.map((item) => item.name), "Cadastre um equipamento");
  fillSelects("inputs", state.inputs.map((item) => item.name), "Cadastre um insumo");
  const clientSelect = document.querySelector("#delivery-form select[name='client']");
  clientSelect.innerHTML = state.clients.length ? state.clients.map((client) => `<option>${escapeHtml(client.name)}</option>`).join("") : `<option value="">Cadastre um cliente primeiro</option>`;
}

function fillSelects(source, values, emptyLabel) {
  document.querySelectorAll(`select[data-source="${source}"]`).forEach((select) => {
    select.innerHTML = values.length ? values.map((name) => `<option>${escapeHtml(name)}</option>`).join("") : `<option value="">${emptyLabel}</option>`;
  });
}

function renderDashboard() {
  const totals = calculateTotals();
  document.getElementById("income-total").textContent = money.format(totals.income);
  document.getElementById("expense-total").textContent = money.format(totals.expense);
  document.getElementById("balance-total").textContent = money.format(totals.balance);
  const nextDeliveries = state.deliveries.slice().sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  document.getElementById("next-deliveries").innerHTML = nextDeliveries.length ? nextDeliveries.map(deliveryCard).join("") : `<p class="empty">Nenhuma entrega programada.</p>`;
  renderExpenseBars();
}

function renderExpenseBars() {
  const grouped = state.entries.filter((entry) => entry.kind === "expense").reduce((acc, entry) => {
    acc[entry.category] = (acc[entry.category] || 0) + Number(entry.amount);
    return acc;
  }, {});
  const max = Math.max(...Object.values(grouped), 0);
  const rows = Object.entries(grouped).sort((a, b) => b[1] - a[1]);
  document.getElementById("expense-bars").innerHTML = rows.length ? rows.map(([category, value]) => {
    const width = max ? Math.max((value / max) * 100, 8) : 0;
    return `<div class="bar-row"><span><strong>${escapeHtml(category)}</strong><em>${money.format(value)}</em></span><div class="bar-track"><div class="bar-fill" style="width:${width}%"></div></div></div>`;
  }).join("") : `<p class="empty">Sem gastos registrados.</p>`;
}

function renderExpenseLists() {
  document.querySelectorAll("[data-expense-list]").forEach((container) => {
    const category = container.dataset.expenseList;
    const rows = state.entries.filter((entry) => entry.kind === "expense" && entry.category === category).sort((a, b) => b.date.localeCompare(a.date));
    container.innerHTML = rows.length ? rows.map(simpleEntryCard).join("") : `<p class="empty">Nenhum gasto registrado.</p>`;
  });
}

function renderTables() {
  const sorted = state.entries.slice().sort((a, b) => b.date.localeCompare(a.date));
  document.getElementById("recent-entries").innerHTML = sorted.slice(0, 8).map(entryRow).join("") || emptyTableRow(4, "Nenhum movimento recente.");
}

function renderRegistry() {
  Object.entries(registryConfig).forEach(([collection, config]) => fillCards(config.list, collection, state[collection], config.detail));
}

function fillCards(id, collection, items, detail) {
  document.getElementById(id).innerHTML = items.length ? items.map((item) => `<article class="item-card"><strong>${escapeHtml(item.name)}</strong><span>${escapeHtml(detail(item))}</span><div class="card-actions"><button class="mini-button" data-action="edit-registry" data-collection="${collection}" data-id="${item.id}" type="button">Editar</button><button class="mini-button danger" data-action="delete-registry" data-collection="${collection}" data-id="${item.id}" type="button">Excluir</button></div></article>`).join("") : `<p class="empty">Nenhum cadastro.</p>`;
}

function renderDeliveries() {
  const sorted = state.deliveries.slice().sort((a, b) => a.date.localeCompare(b.date));
  document.getElementById("delivery-list").innerHTML = sorted.length ? sorted.map(deliveryCard).join("") : `<p class="empty">Nenhuma entrega programada.</p>`;
}

function renderReports() {
  const totals = calculateTotals();
  const margin = totals.income ? (totals.balance / totals.income) * 100 : 0;
  document.getElementById("report-income").textContent = money.format(totals.income);
  document.getElementById("report-expense").textContent = money.format(totals.expense);
  document.getElementById("report-margin").textContent = `${margin.toFixed(1)}%`;
  document.getElementById("report-equipment").textContent = state.equipment.length;
  document.getElementById("report-inputs").textContent = state.inputs.length;
  document.getElementById("report-suppliers").textContent = state.suppliers.length;
  document.getElementById("report-clients").textContent = state.clients.length;
  document.getElementById("report-open-deliveries").textContent = state.deliveries.length;
}

function calculateTotals() {
  return state.entries.reduce((acc, entry) => {
    if (entry.kind === "income") acc.income += Number(entry.amount);
    if (entry.kind === "expense") acc.expense += Number(entry.amount);
    acc.balance = acc.income - acc.expense;
    return acc;
  }, { income: 0, expense: 0, balance: 0 });
}

function entryRow(entry) {
  const valueClass = entry.kind === "income" ? "positive" : "negative";
  const sign = entry.kind === "income" ? "" : "-";
  return `<tr><td>${formatDate(entry.date)}</td><td>${escapeHtml(entry.category)}</td><td>${escapeHtml(entry.description)}<br><small>${escapeHtml(entry.linkedTo || "Sem vinculo")}</small></td><td class="${valueClass}">${sign}${money.format(Number(entry.amount))}</td></tr>`;
}

function simpleEntryCard(entry) {
  return `<article class="item-card"><strong>${formatDate(entry.date)} | ${money.format(Number(entry.amount))}</strong><span>${escapeHtml(entry.description)}</span><span>${escapeHtml(entry.linkedTo || "Sem vinculo")}</span><div class="card-actions"><button class="mini-button" data-action="edit-entry" data-id="${entry.id}" type="button">Editar</button><button class="mini-button danger" data-action="delete-entry" data-id="${entry.id}" type="button">Excluir</button></div></article>`;
}

function deliveryCard(delivery) {
  return `<article class="item-card"><strong>${formatDate(delivery.date)} | ${escapeHtml(delivery.client)}</strong><span>${escapeHtml(delivery.product)}: ${delivery.quantity} ${escapeHtml(delivery.unit)} | ${money.format(Number(delivery.amount || 0))}</span><span>${escapeHtml(delivery.status)}</span><div class="card-actions"><button class="mini-button" data-action="edit-delivery" data-id="${delivery.id}" type="button">Editar</button><button class="mini-button danger" data-action="delete-delivery" data-id="${delivery.id}" type="button">Excluir</button></div></article>`;
}

function editEntry(id) {
  const entry = state.entries.find((item) => item.id === id);
  const form = entry ? document.querySelector(`.expense-form[data-expense-category="${entry.category}"]`) : null;
  if (!form) return;
  form.dataset.editId = id;
  form.elements.linkedTo.value = entry.linkedTo || "";
  form.elements.date.value = entry.date;
  form.elements.amount.value = entry.amount;
  form.elements.description.value = entry.description;
  setSubmitLabel(form, "Salvar alteracoes");
  showView("expenses");
  showTab("expenses", expenseTabs[entry.category]);
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function editRegistryItem(collection, id) {
  const item = state[collection].find((record) => record.id === id);
  const config = registryConfig[collection];
  const form = config ? document.getElementById(config.form) : null;
  if (!item || !form) return;
  form.dataset.editId = id;
  Object.keys(item).forEach((key) => {
    if (form.elements[key]) form.elements[key].value = item[key];
  });
  setSubmitLabel(form, "Salvar alteracoes");
  showView("registry");
  showTab("registry", config.tab);
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function editDelivery(id) {
  const delivery = state.deliveries.find((item) => item.id === id);
  const form = document.getElementById("delivery-form");
  if (!delivery || !form) return;
  form.dataset.editId = id;
  Object.keys(delivery).forEach((key) => {
    if (form.elements[key]) form.elements[key].value = delivery[key];
  });
  setSubmitLabel(form, "Salvar alteracoes");
  showView("deliveries");
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function setSubmitLabel(form, label) {
  const button = form.querySelector("button[type='submit']");
  if (button) button.textContent = label;
}

function exportCsv() {
  const rows = [["Tipo", "Setor", "Data", "Descricao", "Vinculo", "Valor"], ...state.entries.map((entry) => [entry.kind === "income" ? "Receita" : "Gasto", entry.category, formatDate(entry.date), entry.description, entry.linkedTo, Number(entry.amount).toFixed(2).replace(".", ",")])];
  const csv = rows.map((row) => row.map(csvCell).join(";")).join("\n");
  const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `relatorio-sitio-sao-bento-${today()}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function csvCell(value) {
  return `"${String(value || "").replaceAll('"', '""')}"`;
}

function emptyTableRow(columns, text) {
  return `<tr><td colspan="${columns}">${escapeHtml(text)}</td></tr>`;
}

function formatDate(value) {
  if (!value) return "";
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

function escapeHtml(value) {
  return String(value || "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
}
