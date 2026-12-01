(() => {
  "use strict";

  const STORAGE_KEY = "leadora.opportunities.v1";
  const STAGES = ["Discovery", "Proposal", "Negotiation", "Closed won", "Closed lost"];
  const PROBABILITIES = { Discovery: 25, Proposal: 50, Negotiation: 75, "Closed won": 100, "Closed lost": 0 };
  const today = new Date();
  const dateInDays = (days) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + days);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  };
  const starterDeals = [
    { id: "deal-northwind", name: "Growth Platform", account: "Northwind Labs", stage: "Proposal", amount: 84000, probability: 60, closeDate: dateInDays(18), priority: "High", owner: "Sara Kim" },
    { id: "deal-harbor", name: "Telemetry Expansion", account: "Harbor Retail", stage: "Discovery", amount: 36000, probability: 25, closeDate: dateInDays(34), priority: "Medium", owner: "Omar Chen" },
    { id: "deal-eastlake", name: "Renewal Upsell", account: "Eastlake Health", stage: "Negotiation", amount: 52500, probability: 80, closeDate: dateInDays(9), priority: "High", owner: "Priya Shah" },
    { id: "deal-brightlane", name: "Customer Analytics Suite", account: "Brightlane", stage: "Proposal", amount: 24000, probability: 55, closeDate: dateInDays(42), priority: "Medium", owner: "Sara Kim" },
    { id: "deal-cove", name: "Cove Commerce Rollout", account: "Cove & Co", stage: "Discovery", amount: 18500, probability: 30, closeDate: dateInDays(28), priority: "Low", owner: "Daniel Ross" },
    { id: "deal-meridian", name: "Meridian Service Plan", account: "Meridian Works", stage: "Closed won", amount: 31200, probability: 100, closeDate: dateInDays(-5), priority: "Medium", owner: "Lina Ortiz" },
  ];

  const byId = (id) => document.getElementById(id);
  const rows = byId("opportunity-rows");
  const dialog = byId("deal-dialog");
  const form = byId("deal-form");
  const fields = {
    id: byId("deal-id"), name: byId("deal-name"), account: byId("deal-account"), amount: byId("deal-amount"),
    stage: byId("deal-stage"), probability: byId("deal-probability"), closeDate: byId("deal-close-date"),
    owner: byId("deal-owner"), priority: byId("deal-priority"),
  };
  let deals = loadDeals();
  let toastTimer;

  function loadDeals() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === null) return starterDeals.map((deal) => ({ ...deal }));
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed.filter(isValidDeal);
    } catch (error) {
      console.warn("Could not load saved opportunities.", error);
    }
    return starterDeals.map((deal) => ({ ...deal }));
  }

  function isValidDeal(deal) {
    return deal && typeof deal.id === "string" && typeof deal.name === "string" && typeof deal.account === "string" &&
      STAGES.includes(deal.stage) && Number.isFinite(Number(deal.amount)) && Number.isFinite(Number(deal.probability));
  }

  function persist() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(deals));
      return true;
    } catch (error) {
      console.warn("Could not save opportunities in this browser.", error);
      return false;
    }
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
  }

  function money(value) {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number(value) || 0);
  }

  function shortMoney(value) {
    const amount = Number(value) || 0;
    if (amount >= 1000000) return `$${(amount / 1000000).toFixed(amount >= 10000000 ? 0 : 1)}M`;
    if (amount >= 1000) return `$${(amount / 1000).toFixed(amount >= 100000 ? 0 : 1)}K`;
    return money(amount);
  }

  function formatDate(value) {
    if (!value) return "Not set";
    const date = new Date(`${value}T12:00:00`);
    return Number.isNaN(date.getTime()) ? "Not set" : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(date);
  }

  function visibleDeals() {
    const query = byId("search-deals").value.trim().toLowerCase();
    const stage = byId("stage-filter").value;
    const priority = byId("priority-filter").value;
    const sort = byId("sort-deals").value;
    const filtered = deals.filter((deal) => {
      const matchesQuery = !query || `${deal.name} ${deal.account} ${deal.owner || ""}`.toLowerCase().includes(query);
      return matchesQuery && (!stage || deal.stage === stage) && (!priority || deal.priority === priority);
    });
    const comparators = {
      "close-asc": (a, b) => String(a.closeDate || "9999").localeCompare(String(b.closeDate || "9999")),
      "amount-desc": (a, b) => Number(b.amount) - Number(a.amount),
      "amount-asc": (a, b) => Number(a.amount) - Number(b.amount),
      "name-asc": (a, b) => a.name.localeCompare(b.name),
    };
    return filtered.sort(comparators[sort] || comparators["close-asc"]);
  }

  function renderMetrics() {
    const openDeals = deals.filter((deal) => !["Closed won", "Closed lost"].includes(deal.stage));
    const pipeline = openDeals.reduce((total, deal) => total + Number(deal.amount), 0);
    const weighted = openDeals.reduce((total, deal) => total + Number(deal.amount) * Number(deal.probability) / 100, 0);
    const average = openDeals.length ? pipeline / openDeals.length : 0;
    const now = new Date();
    const closesThisMonth = deals.filter((deal) => {
      if (["Closed won", "Closed lost"].includes(deal.stage) || !deal.closeDate) return false;
      const date = new Date(`${deal.closeDate}T12:00:00`);
      return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
    });
    const closeValue = closesThisMonth.reduce((total, deal) => total + Number(deal.amount) * Number(deal.probability) / 100, 0);
    byId("open-pipeline").textContent = shortMoney(pipeline);
    byId("open-count").textContent = `${openDeals.length} active ${openDeals.length === 1 ? "deal" : "deals"}`;
    byId("weighted-forecast").textContent = shortMoney(weighted);
    byId("average-deal").textContent = shortMoney(average);
    byId("closing-month").textContent = shortMoney(closeValue);
    byId("closing-count").textContent = `${closesThisMonth.length} ${closesThisMonth.length === 1 ? "deal" : "deals"} scheduled`;
    byId("forecast-total").textContent = money(weighted);
    byId("forecast-caption").textContent = `${money(weighted)} weighted forecast across ${openDeals.length} open ${openDeals.length === 1 ? "opportunity" : "opportunities"}.`;

    const stageValues = [
      { stage: "Discovery", className: "discovery" }, { stage: "Proposal", className: "proposal" },
      { stage: "Negotiation", className: "negotiation" },
    ].map(({ stage, className }) => ({ className, value: openDeals.filter((deal) => deal.stage === stage).reduce((sum, deal) => sum + Number(deal.amount) * Number(deal.probability) / 100, 0) }));
    const stageTotal = stageValues.reduce((sum, item) => sum + item.value, 0);
    byId("stage-forecast").innerHTML = stageValues.map((item) => `<span class="stage-segment ${item.className}" title="${item.className}: ${money(item.value)}" style="width:${stageTotal ? Math.max(item.value / stageTotal * 100, item.value ? 1 : 0) : 0}%"></span>`).join("");
  }

  function stageOptions(selected) {
    return STAGES.map((stage) => `<option${stage === selected ? " selected" : ""}>${stage}</option>`).join("");
  }

  function renderRows() {
    const filtered = visibleDeals();
    byId("visible-count").textContent = `${filtered.length} ${filtered.length === 1 ? "opportunity" : "opportunities"} · ${deals.length} total`;
    byId("empty-state").hidden = filtered.length !== 0;
    rows.hidden = filtered.length === 0;
    rows.innerHTML = filtered.map((deal) => {
      const probability = Math.max(0, Math.min(100, Number(deal.probability) || 0));
      const priority = ["High", "Medium", "Low"].includes(deal.priority) ? deal.priority : "Medium";
      return `<tr data-id="${escapeHTML(deal.id)}">
        <td><div class="deal-name"><button type="button" data-action="edit" data-id="${escapeHTML(deal.id)}">${escapeHTML(deal.name)}</button><small><span class="deal-owner">${escapeHTML(deal.owner || "Unassigned")}</span><span class="deal-account">${escapeHTML(deal.account)}</span></small></div></td>
        <td>${escapeHTML(deal.account)}</td>
        <td><select class="stage-select" data-action="stage" data-id="${escapeHTML(deal.id)}" aria-label="Stage for ${escapeHTML(deal.name)}">${stageOptions(deal.stage)}</select></td>
        <td class="amount-cell">${money(deal.amount)}</td>
        <td class="probability-cell"><div class="probability-label"><span>${probability}%</span><span>${money(Number(deal.amount) * probability / 100)}</span></div><div class="probability-track"><div class="probability-fill" style="width:${probability}%"></div></div></td>
        <td>${escapeHTML(formatDate(deal.closeDate))}</td>
        <td><select class="priority-select ${priority.toLowerCase()}" data-action="priority" data-id="${escapeHTML(deal.id)}" aria-label="Priority for ${escapeHTML(deal.name)}"><option${priority === "High" ? " selected" : ""}>High</option><option${priority === "Medium" ? " selected" : ""}>Medium</option><option${priority === "Low" ? " selected" : ""}>Low</option></select></td>
        <td><div class="row-actions"><button type="button" class="icon-btn" data-action="edit" data-id="${escapeHTML(deal.id)}" aria-label="Edit ${escapeHTML(deal.name)}" title="Edit opportunity"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg></button></div></td>
      </tr>`;
    }).join("");
  }

  function render() {
    renderMetrics();
    renderRows();
  }

  function showToast(message) {
    const toast = byId("toast");
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2600);
  }

  function openDialog(deal) {
    form.reset();
    byId("form-error").hidden = true;
    fields.id.value = deal?.id || "";
    fields.name.value = deal?.name || "";
    fields.account.value = deal?.account || "";
    fields.amount.value = deal?.amount ?? "";
    fields.stage.value = deal?.stage || "Discovery";
    fields.probability.value = deal?.probability ?? PROBABILITIES[fields.stage.value];
    fields.closeDate.value = deal?.closeDate || dateInDays(30);
    fields.owner.value = deal?.owner || "";
    fields.priority.value = deal?.priority || "Medium";
    byId("dialog-title").textContent = deal ? "Edit opportunity" : "New opportunity";
    byId("save-deal").textContent = deal ? "Save changes" : "Create opportunity";
    byId("delete-deal").hidden = !deal;
    dialog.showModal();
    fields.name.focus();
  }

  function closeDialog() {
    dialog.close();
    byId("new-opportunity").focus();
  }

  function saveDeal(event) {
    event.preventDefault();
    const amount = Number(fields.amount.value);
    const probability = Number(fields.probability.value);
    if (!fields.name.value.trim() || !fields.account.value.trim() || !fields.closeDate.value || !Number.isFinite(amount) || amount < 0 || !Number.isInteger(probability) || probability < 0 || probability > 100) {
      byId("form-error").textContent = "Add a name, account, valid amount, probability from 0 to 100, and close date.";
      byId("form-error").hidden = false;
      return;
    }
    const id = fields.id.value || `deal-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const deal = {
      id, name: fields.name.value.trim(), account: fields.account.value.trim(), amount, stage: fields.stage.value,
      probability, closeDate: fields.closeDate.value, owner: fields.owner.value.trim(), priority: fields.priority.value,
    };
    const existingIndex = deals.findIndex((item) => item.id === id);
    if (existingIndex < 0) deals.unshift(deal);
    else deals[existingIndex] = deal;
    const saved = persist();
    render();
    closeDialog();
    showToast(saved ? (existingIndex < 0 ? "Opportunity created." : "Opportunity updated.") : "Changes applied for this session; browser storage is unavailable.");
  }

  function removeDeal() {
    const deal = deals.find((item) => item.id === fields.id.value);
    if (!deal || !window.confirm(`Delete “${deal.name}”? This cannot be undone.`)) return;
    deals = deals.filter((item) => item.id !== deal.id);
    const saved = persist();
    render();
    closeDialog();
    showToast(saved ? "Opportunity deleted." : "Opportunity deleted for this session.");
  }

  function exportCSV() {
    const records = visibleDeals();
    if (!records.length) {
      showToast("There are no visible opportunities to export.");
      return;
    }
    const columns = ["Opportunity", "Account", "Stage", "Amount", "Probability", "Close date", "Priority", "Owner"];
    const values = records.map((deal) => [deal.name, deal.account, deal.stage, deal.amount, deal.probability, deal.closeDate, deal.priority, deal.owner || ""]);
    const csv = [columns, ...values].map((line) => line.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `leadora-opportunities-${dateInDays(0)}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(`${records.length} ${records.length === 1 ? "opportunity" : "opportunities"} exported.`);
  }

  byId("new-opportunity").addEventListener("click", () => openDialog(null));
  byId("empty-create").addEventListener("click", () => openDialog(null));
  byId("close-dialog").addEventListener("click", closeDialog);
  byId("cancel-dialog").addEventListener("click", closeDialog);
  byId("delete-deal").addEventListener("click", removeDeal);
  byId("export-csv").addEventListener("click", exportCSV);
  form.addEventListener("submit", saveDeal);
  fields.stage.addEventListener("change", () => { fields.probability.value = PROBABILITIES[fields.stage.value]; });
  ["search-deals", "stage-filter", "priority-filter", "sort-deals"].forEach((id) => byId(id).addEventListener(id === "search-deals" ? "input" : "change", renderRows));
  byId("clear-filters").addEventListener("click", () => {
    byId("search-deals").value = "";
    byId("stage-filter").value = "";
    byId("priority-filter").value = "";
    byId("sort-deals").value = "close-asc";
    renderRows();
  });
  rows.addEventListener("click", (event) => {
    const button = event.target.closest('[data-action="edit"]');
    if (button) openDialog(deals.find((deal) => deal.id === button.dataset.id));
  });
  rows.addEventListener("change", (event) => {
    const select = event.target.closest("select[data-action]");
    if (!select) return;
    const deal = deals.find((item) => item.id === select.dataset.id);
    if (!deal) return;
    if (select.dataset.action === "stage") {
      deal.stage = select.value;
      deal.probability = PROBABILITIES[deal.stage];
    } else if (select.dataset.action === "priority") {
      deal.priority = select.value;
    }
    const saved = persist();
    render();
    showToast(saved ? "Opportunity updated." : "Changes applied for this session; browser storage is unavailable.");
  });
  dialog.addEventListener("click", (event) => { if (event.target === dialog) closeDialog(); });
  dialog.addEventListener("close", () => { if (document.activeElement === document.body) byId("new-opportunity").focus(); });

  render();
})();