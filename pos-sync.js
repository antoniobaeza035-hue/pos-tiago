"use strict";

const posCollections = ["products", "sales", "cancelledSales", "quotes", "warehouseEntries",
  "expenses", "customers", "suppliers", "tasks", "users", "shiftReports", "productionContacts"];
const posSettings = ["shift", "warehouseLogoData", "expenseConcepts", "nextQuoteFolio"];

function posEqual(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => Object.hasOwn(b, key) && posEqual(a[key], b[key]));
}

function posChanges(previous, next) {
  const changes = [];
  for (const section of posCollections) {
    if (posEqual(previous[section], next[section])) continue;
    const before = new Map((previous[section] || []).map((record) => [record.id, record]));
    const after = new Map((next[section] || []).map((record) => [record.id, record]));
    for (const [id, record] of after) {
      const old = before.get(id);
      if (!old) {
        changes.push({ section, id, kind: "insert", after: record });
        continue;
      }
      const fields = [...new Set([...Object.keys(old), ...Object.keys(record)])]
        .filter((key) => key !== "id" && !posEqual(old[key] ?? null, record[key] ?? null))
        .map((key) => ({ key, before: old[key] ?? null, after: record[key] ?? null }));
      if (fields.length) changes.push({ section, id, kind: "update", fields });
    }
    for (const [id, record] of before) {
      if (!after.has(id)) changes.push({ section, id, kind: "delete", before: record });
    }
  }
  for (const section of posSettings) {
    if (!posEqual(previous[section], next[section])) {
      changes.push({ section, kind: "setting", before: previous[section] ?? null, after: next[section] ?? null });
    }
  }
  return changes;
}

function posOperationLabel(changes, next) {
  const find = (section, kind) => changes.find((item) => item.section === section && (!kind || item.kind === kind));
  const title = (change, label) => {
    const record = change.after || change.before || next[change.section]?.find((entry) => entry.id === change.id);
    return record?.folio ? `${label} · folio ${String(record.folio).padStart(4, "0")}` : label;
  };
  const sale = find("sales");
  if (find("cancelledSales", "insert")) return title(find("cancelledSales", "insert"), "Cancelar venta");
  if (sale?.kind === "insert") return title(sale, "Venta");
  if (sale?.kind === "update") {
    const label = sale.fields.some(({ key, before, after }) => key === "payments" && !posEqual(before?.history || [], after?.history || [])) ? "Abono"
      : sale.fields.some(({ key }) => key === "orderAdditions") ? "Ampliación o avance de pedido"
      : sale.fields.some(({ key }) => key === "orderRoster") ? "Lista del pedido"
      : sale.fields.some(({ key }) => key === "payments") ? "Actualizar saldo"
      : "Actualizar nota o pedido";
    return title(sale, label);
  }
  if (find("shiftReports", "insert")) return title(find("shiftReports", "insert"), "Cierre de turno");
  if (find("shift")) return next.shift ? "Apertura de turno" : "Actualizar turno";
  for (const [section, label] of Object.entries({
    expenses: "Gasto", quotes: "Cotización", warehouseEntries: "Movimiento de almacén",
    products: "Inventario", customers: "Clientes", suppliers: "Proveedores", tasks: "Tareas",
    users: "Usuarios", warehouseLogoData: "Logotipo", expenseConcepts: "Conceptos de gasto",
  })) {
    const change = find(section);
    if (change) return title(change, change.kind === "delete" ? `Eliminar · ${label}` : label);
  }
  return "Actualizar POS";
}

function posCreateOperation(previous, next, label) {
  const changes = posChanges(previous, next);
  if (!changes.length) return null;
  return {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    label: label || posOperationLabel(changes, next),
    actor: next.activeUserId || previous.activeUserId || "",
    changes,
    inventoryDelta: changes.some((change) => change.section === "sales" || change.section === "warehouseEntries"),
    paymentShift: changes.some((change) => change.section === "sales" && change.kind === "update"
      && change.fields.some(({ key, before, after }) => key === "payments"
        && (!posEqual(before?.history || [], after?.history || []) || !posEqual(before?.balanceCancellations || [], after?.balanceCancellations || []))))
      ? previous.shift?.startedAt || null : null,
    // A close must see the same cash movements that were used to build its report.
    shiftGuard: changes.some((change) => change.section === "shiftReports" && change.kind === "insert")
      ? posShiftPayments(previous) : null,
  };
}

function posShiftPayments(snapshot) {
  const startedAt = snapshot.shift?.startedAt;
  if (!startedAt) return {};
  const payments = {};
  const currency = (value) => Math.round(value * 100) / 100;
  for (const sale of snapshot.sales || []) {
    const entries = Array.isArray(sale.payments?.history) ? sale.payments.history : [];
    const number = (raw) => Number(raw) || 0;
    const cash = Math.max(number(sale.payments?.cash) - entries.reduce((sum, p) => sum + number(p.cash), 0), 0);
    const card = Math.max(number(sale.payments?.card) - entries.reduce((sum, p) => sum + number(p.card), 0), 0);
    if (String(sale.createdAt || sale.date || "") >= startedAt) payments[sale.id] = [currency(cash), currency(card), currency(number(sale.payments?.balance))];
    entries.forEach((p) => {
      if (String(p.createdAt || "") >= startedAt) payments[`${sale.id}/${p.id || p.createdAt}`] =
        [currency(number(p.cash)), currency(number(p.card)), currency(number(p.amount) || number(p.cash) + number(p.card))];
    });
    const cancellations = Array.isArray(sale.payments?.balanceCancellations) ? sale.payments.balanceCancellations : [];
    cancellations.forEach((p) => {
      if (String(p.createdAt || "") >= startedAt) payments[`${sale.id}/cancel/${p.id || p.createdAt}`] = Number(p.amount) || 0;
    });
  }
  return payments;
}

function posReadJournal(storage, key) {
  const raw = storage.getItem(key);
  if (!raw) return null;
  const journal = JSON.parse(raw);
  if (!journal?.view || !Array.isArray(journal.pending) || !Array.isArray(journal.confirmed)) {
    throw new Error("La cola local no se pudo leer.");
  }
  return journal;
}

function posWriteJournal(storage, key, journal) {
  storage.setItem(key, JSON.stringify(journal));
}

function posAppendOperation(journal, next, operation) {
  return { ...journal, view: next, pending: operation ? [...journal.pending, operation] : journal.pending };
}

function posConfirmOperation(journal, id, confirmedAt, folios = {}) {
  const [operation, ...pending] = journal.pending;
  if (operation?.id !== id) throw new Error("La confirmación no coincide con la operación pendiente.");
  const { label, createdAt } = operation;
  const finalFolio = Object.values(folios)[0];
  const finalLabel = finalFolio ? label.replace(/folio \d+/, `folio ${String(finalFolio).padStart(4, "0")}`) : label;
  const confirmed = [{ id, label: finalLabel, createdAt, confirmedAt }, ...journal.confirmed].slice(0, 30);
  return { ...journal, pending, confirmed, block: null };
}

const posSyncKey = "pos-operaciones-v1";
let posJournal;
let posJournalError = "";
let posWritable = false;
let posBaseline;
let posSyncRunning = false;
let posCloudVerified = false;
let posSyncTimer;
let posRetryDelay = 2000;
let posLiveStateRefresh = false;

function posInitialState() {
  const key = posJournalKey();
  if (!key) return null;
  try {
    posJournal = posReadJournal(localStorage, key);
    if (!posJournal) return null;
    posBaseline = posSnapshot(normalizeLoadedState(posJournal.view));
    return posBaseline;
  } catch (error) {
    posJournalError = "No se pudo leer la cola de este navegador. Conserva los datos del sitio y revisa el almacenamiento.";
    return null;
  }
}

function posJournalKey() {
  if (!supabaseRemoteEnabled()) return "";
  return `${posSyncKey}:${supabaseRemote.url}:${supabaseRemote.rowId}`;
}

function posSnapshot(value) {
  return JSON.parse(JSON.stringify(value));
}

function posMergeView(current, operations) {
  const view = posSnapshot(current);
  for (const operation of operations) {
    for (const change of operation.changes) {
      const { section, id, kind } = change;
      if (kind === "setting") {
        view[section] = change.after;
        continue;
      }
      const records = view[section] ||= [];
      const index = records.findIndex((record) => record.id === id);
      if (kind === "insert" && index < 0) records.push(change.after);
      if (kind === "delete" && index >= 0) records.splice(index, 1);
      if (kind === "update" && index >= 0) {
        records[index] = { ...records[index] };
        for (const field of change.fields) {
          const currentValue = records[index][field.key];
          const stockDelta = operation.inventoryDelta && section === "products" && field.key === "stock"
            && [currentValue, field.before, field.after].every(Number.isFinite);
          if (stockDelta) {
            records[index][field.key] = currentValue + field.after - field.before;
          } else if (operation.inventoryDelta && section === "products" && field.key === "variantItems"
            && [currentValue, field.before, field.after].every(Array.isArray)) {
            const previousItems = new Map(field.before.map((item) => [item.id, item]));
            const proposedItems = new Map(field.after.map((item) => [item.id, item]));
            records[index][field.key] = currentValue.map((item) => {
              const before = previousItems.get(item.id)?.stock;
              const after = proposedItems.get(item.id)?.stock;
              return [item.stock, before, after].every(Number.isFinite)
                ? { ...item, stock: item.stock + after - before } : item;
            });
          } else {
            records[index][field.key] = field.after;
          }
        }
      }
    }
  }
  return view;
}

function posStoreJournal(journal, adoptState = true) {
  posWriteJournal(localStorage, posJournalKey(), journal);
  posJournal = journal;
  if (adoptState) {
    posBaseline = journal.view;
    state = posSnapshot(journal.view);
  }
}

function posSaveLocally(next) {
  if (posJournalError) throw new Error(posJournalError);
  if (!posWritable) throw new Error("Abre una sola pestaña del POS por navegador para registrar operaciones.");
  if (!posJournal) {
    throw new Error("Este navegador necesita sincronizar con Supabase una vez antes de registrar operaciones.");
  }

  const snapshot = posSnapshot(next);
  const operation = posCreateOperation(posBaseline, snapshot);
  if (!operation && posEqual(posBaseline, snapshot)) return;
  const stored = posReadJournal(localStorage, posJournalKey());
  if (stored && !posEqual(stored, posJournal)) {
    // Another tab may have acknowledged a write or added an operation during this session.
    const sameView = posEqual(stored.view, posBaseline);
    if (!sameView) {
      posNotifyOtherTab();
      throw new Error("Otra pestaña actualizó el POS. Revisa el cambio y vuelve a intentar la operación.");
    }
    posJournal = stored;
  }
  posStoreJournal(posAppendOperation(posJournal, snapshot, operation), false);
  posBaseline = snapshot;
  if (operation) {
    posRenderSync();
    posScheduleSync(0);
  }
}

function posNotifyOtherTab() {
  const stored = posReadJournal(localStorage, posJournalKey());
  if (!stored || !posJournal || posEqual(stored, posJournal)) return;
  if (posEqual(stored.view, posJournal.view)) {
    posJournal = stored;
    posRenderSync();
    return;
  }
  posLiveStateRefresh = true;
  posCloudVerified = false;
  posRenderSync();
}

function posSaveError(message) {
  const output = document.getElementById("posPersistenceMessage");
  if (output) {
    output.textContent = message;
    output.hidden = !message;
  }
}

function posRenderSync() {
  const panel = document.getElementById("posSync");
  if (!panel) return;
  panel.hidden = !supabaseRemoteEnabled();
  if (panel.hidden) return;

  const operations = posJournal?.pending || [];
  const blocked = posJournal?.block;
  const badge = document.getElementById("posSyncBadge");
  const last = posJournal?.confirmed[0];
  const status = blocked?.permanent
    ? operations.length ? `${operations.length} pendiente${operations.length === 1 ? "" : "s"} · Requiere revisión` : "Requiere revisión"
    : operations.length ? `${operations.length} pendiente${operations.length === 1 ? "" : "s"} de sincronizar`
    : posCloudVerified ? "Guardado en Supabase" : "Sin confirmación de Supabase";
  badge.textContent = status;
  badge.dataset.state = blocked?.permanent ? "blocked" : posCloudVerified && !operations.length ? "saved" : "pending";
  const message = posJournalError || (!posWritable ? "Abre una sola pestaña del POS por navegador para registrar operaciones." : "")
    || blocked?.message
    || (posSyncRunning ? "Conectando con Supabase…" : "")
    || (operations.length ? "Las operaciones están guardadas en este navegador." : "")
    || (last ? `Última confirmación: ${formatDateTime(last.confirmedAt)}` : "");
  document.getElementById("posSyncMessage").textContent = message;
  const list = document.getElementById("posSyncEntries");
  list.replaceChildren();
  for (const [items, label] of [[operations, "Pendiente"], [posJournal?.confirmed.slice(0, 6) || [], "Guardada"]]) {
    for (const entry of items) {
      const row = document.createElement("li");
      const name = document.createElement("strong");
      const reference = document.createElement("small");
      name.textContent = `${label} · ${entry.label}`;
      reference.textContent = `${formatDateTime(entry.createdAt)} · ${entry.id}`;
      row.append(name, reference);
      list.append(row);
    }
  }
  document.getElementById("posSyncRetry").disabled = posSyncRunning || !posWritable || Boolean(posJournalError);
  document.getElementById("posSyncExport").hidden = !operations.length || activeUser()?.role !== "manager";
  posRenderReceiptSync();
}

function posScheduleSync(delay) {
  clearTimeout(posSyncTimer);
  posSyncTimer = setTimeout(runPosSync, delay);
}

function posScheduleRetry() {
  posScheduleSync(posRetryDelay);
  posRetryDelay = Math.min(posRetryDelay * 2, 60000);
}

async function posFetch(path, operation) {
  const response = await fetch(`${supabaseRemote.url}/rest/v1/${path}`, {
    method: operation ? "POST" : "GET",
    headers: supabaseHeaders(),
    body: operation ? JSON.stringify({ p_operation: operation }) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) {
    const error = new Error(response.status === 404
      ? "Falta habilitar la sincronización por operaciones en Supabase."
      : response.status === 401 || response.status === 403
        ? "Supabase no autorizó el guardado. Revisa la configuración de esta caja."
        : response.status === 400 || response.status === 409 || response.status === 413
          ? "Supabase no pudo aplicar esta operación. Está conservada para revisión."
          : "No se pudo conectar con Supabase. Se reintentará automáticamente.");
    error.permanent = [400, 401, 403, 404, 409, 413].includes(response.status);
    throw error;
  }
  return response.json();
}

async function posFetchSnapshot() {
  const snapshot = await posFetch("rpc/pos_sync_snapshot");
  if (!snapshot || typeof snapshot !== "object") throw new Error("Falta la configuración inicial de Supabase.");
  return snapshot;
}

function posReconcileView(view) {
  const normalized = normalizeLoadedState(view);
  normalized.activeUserId = state.activeUserId;
  return posSnapshot(normalized);
}

function posUpdateVisibleState(view) {
  posBaseline = view;
  if (posEqual(state, view)) return;
  const receiptId = posReceiptSaleId || activeReceiptQuoteId;
  const isQuote = Boolean(activeReceiptQuoteId);
  const section = isQuote ? "quotes" : "sales";
  const currentReceipt = receiptId && view[section].find((receipt) => receipt.id === receiptId);
  const previousRoster = orderRoster(productionSale());
  state = posSnapshot(view);
  renderShift();
  renderReports();
  renderPendingOrders();
  renderQuotes();
  renderExpenses();
  renderInventory();
  renderCustomers();
  renderSuppliers();
  renderTasks();
  renderUsers();
  updateActiveUserBadge();
  applyAccessRules();
  if (orderProductionSaleId) {
    const order = productionSale(orderProductionSaleId);
    if (order) {
      const heading = document.getElementById("orderProductionSheet")?.querySelector(".order-sheet-header span");
      if (heading) heading.textContent = `Nota de venta ${saleFolio(order, state.sales.indexOf(order))}`;
      if (!posEqual(previousRoster, orderRoster(order))) {
        const roster = document.getElementById("orderRosterContent");
        if (roster) {
          // No se re-renderiza el cajón si el texto que el usuario está
          // escribiendo ya equivale a la lista nueva (no se pierde el texto
          // ni se mueve el cursor por el eco de la sincronización).
          const textarea = roster.querySelector("#orderRosterText");
          const pending = textarea ? parseOrderRosterText(textarea.value) : null;
          if (!pending || !posEqual(pending, orderRoster(order))) roster.innerHTML = orderRosterContent(order);
        }
      }
    }
  }
  if (currentReceipt && !els.receiptModal.classList.contains("hidden")) {
    openReceiptModal(isQuote ? { ...currentReceipt, documentType: "quote" } : currentReceipt);
  }
}

function posBusyEditing() {
  return editingSaleId || editingQuoteId || orderProductionBusy || actionConfirmResolver
    || document.querySelector(".modal:not(.hidden):not(#receiptModal):not(#orderProductionModal), dialog[open]");
}

async function runPosSync(manual = false) {
  if (posSyncRunning || posJournalError || !posWritable) return;
  if (posJournal?.block?.permanent && manual !== true) return;
  posSyncRunning = true;
  posRenderSync();
  const sync = async () => {
    const key = posJournalKey();
    const onDisk = posReadJournal(localStorage, key);
    if (onDisk) posJournal = onDisk;
    if (posJournal?.block?.permanent && manual !== true) return;

    if (!posJournal) {
      const view = posReconcileView(await posFetchSnapshot());
      posStoreJournal({ view, pending: [], confirmed: [], block: null });
      render();
      showLoginScreen();
    } else {
      // Keep pending changes visible on top of the confirmed database state.
      let sharedState;
      let changed = false;
      const hydrate = manual === true || !posCloudVerified || posLiveStateRefresh;
      while (posJournal.pending.length) {
        const { id, ...rest } = posJournal.pending[0];
        const ack = await posFetch("rpc/pos_apply_operation", { id, ...rest });
        const latest = posReadJournal(localStorage, key);
        if (!latest || latest.pending[0]?.id !== id) {
          posJournal = latest;
          throw new Error("Otra pestaña está sincronizando. Se comprobará el estado de nuevo.");
        }
        posJournal = latest;
        if (ack?.conflict) {
          const error = new Error(ack.conflict);
          error.permanent = true;
          throw error;
        }
        if (ack?.id !== id || !ack?.state || !ack?.synced_at) throw new Error("Supabase no confirmó la operación.");
        sharedState = ack.state;
        const confirmed = posConfirmOperation(latest, id, ack.synced_at, ack.folios);
        const remoteView = posReconcileView(sharedState);
        const view = confirmed.pending.length ? posMergeView(remoteView, confirmed.pending) : remoteView;
        const busyEditing = posBusyEditing();
        posStoreJournal({ ...confirmed, view: busyEditing ? confirmed.view : view }, false);
        changed = true;
        posCloudVerified = true;
        posRenderSync();
        if (busyEditing) {
          posLiveStateRefresh = true;
        } else {
          posUpdateVisibleState(view);
          posLiveStateRefresh = false;
        }
      }
      if (!changed && hydrate && !posBusyEditing()) {
        sharedState = await posFetchSnapshot();
        const latest = posReadJournal(localStorage, key);
        if (latest?.pending.length) {
          posJournal = latest;
          posScheduleSync(0);
          return;
        }
        if (latest) posJournal = latest;
        const view = posReconcileView(sharedState);
        if (!posBusyEditing()) {
          posStoreJournal({ ...posJournal, view, block: null }, false);
          posUpdateVisibleState(view);
          posLiveStateRefresh = false;
        } else {
          posLiveStateRefresh = true;
        }
      }
    }
    posCloudVerified = true;
    posSaveError("");
    posRetryDelay = 2000;
  };

  try {
    await sync();
  } catch (error) {
    const message = error.permanent ? error.message : "No se pudo confirmar la conexión. Los cambios pendientes se reintentarán.";
    posCloudVerified = false;
    if (posJournal) {
      const latest = posReadJournal(localStorage, posJournalKey()) || posJournal;
      const block = { message, permanent: Boolean(error.permanent) };
      try { posStoreJournal({ ...latest, block }, false); }
      catch { posJournal = { ...latest, block }; }
    } else {
      posSaveError(error.message);
    }
    if (!error.permanent) posScheduleRetry();
  } finally {
    posSyncRunning = false;
    posRenderSync();
  }
}

function posPendingFolio(section, recordId) {
  return Boolean(posJournal?.pending.some((operation) => operation.changes.some(
    (change) => change.section === section && change.id === recordId && change.kind === "insert")));
}

function posRenderReceiptSync() {
  const note = document.getElementById("posReceiptSync");
  if (!note) return;
  const id = posReceiptSaleId || activeReceiptQuoteId;
  const section = activeReceiptQuoteId ? "quotes" : "sales";
  const pending = id && posJournal?.pending.some((operation) =>
    operation.changes.some((change) => change.id === id && change.section === section));
  const oldFolio = posProvisionalFolio && posProvisionalFolio.id === id;
  note.textContent = posPendingFolio(section, id) ? "Pendiente de sincronizar · Folio provisional"
    : oldFolio ? "Folio provisional · Vuelve a abrir la nota para ver el folio confirmado"
    : pending ? "Cambios pendientes de sincronizar" : "";
  note.hidden = !note.textContent;
}

function posExportPending() {
  if (!posJournal?.pending.length) return;
  const restricted = new Set(["users", "warehouseLogoData"]);
  const pending = posJournal.pending.map(({ id, createdAt, label, changes }) => ({
    id, createdAt, label, changes: changes.filter((change) => !restricted.has(change.section)),
  }));
  const backup = { exportedAt: new Date().toISOString(), pending };
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `pos-operaciones-pendientes-${today()}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function initRemoteState() {
  if (!supabaseRemoteEnabled()) return Promise.resolve();
  els.seedData.hidden = true;
  posRenderSync();
  document.getElementById("posSyncRetry").addEventListener("click", () => runPosSync(true));
  document.getElementById("posSyncExport").addEventListener("click", () => {
    if (activeUser()?.role === "manager") posExportPending();
  });
  window.addEventListener("storage", (event) => {
    if (event.key === posJournalKey()) posNotifyOtherTab();
  });
  window.addEventListener("online", () => {
    posLiveStateRefresh = true;
    runPosSync();
  });
  window.addEventListener("offline", () => { posCloudVerified = false; posRenderSync(); });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      posLiveStateRefresh = true;
      runPosSync();
    }
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) location.reload();
  });
  setInterval(() => {
    if (!document.hidden && posLiveStateRefresh && !posJournal?.pending.length) runPosSync();
  }, 2000);
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./pos-offline.js").catch(() => {});
  if (!navigator.locks) {
    posSaveError("Este navegador no admite el bloqueo de caja. Abre el POS en un navegador actualizado.");
    return Promise.resolve();
  }
  // Keep the writer lock for the lifetime of this document. Tabs in separate devices sync via PostgreSQL.
  return new Promise((ready) => {
    navigator.locks.request(`${posJournalKey()}:writer`, { ifAvailable: true }, async (lock) => {
      if (!lock) {
        posRenderSync();
        ready();
        return;
      }
      const onLeave = new Promise((release) => window.addEventListener("pagehide", release, { once: true }));
      posWritable = true;
      await Promise.race([runPosSync(), onLeave]);
      ready();
      await onLeave;
      posWritable = false;
      posRenderSync();
    }).catch(() => {
      posSaveError("No se pudo abrir el guardado local de esta caja.");
      ready();
    });
  });
}
