"use strict";

let orderProductionSaleId = "";
let orderTicketReturn = "";
let orderProductionTrigger = null;
let orderProductionBusy = false;
let orderFileDb;
let orderFileView = 0;
let orderDeliveryEdit = null;
let orderDesignEdit = null;
const orderFileUrls = new Map();
const orderProgressLabels = {
  pending: "Pendiente",
  design: "Diseño",
  printed: "Impreso",
  production: "Producción",
  done: "Realizado",
};
const orderFileTypes = {
  "design-1": { label: "Diseño 1", accept: "image/jpeg,image/png,image/webp" },
  "design-2": { label: "Diseño 2", accept: "image/jpeg,image/png,image/webp" },
};

function orderAdditions(sale) {
  return Array.isArray(sale?.orderAdditions) ? sale.orderAdditions : [];
}

function pendingProductionAdditions(sale) {
  return orderAdditions(sale).filter((entry) => entry.status !== "done");
}

function isProductionComplete(sale) {
  return Boolean(sale.orderCompleted) && pendingProductionAdditions(sale).length === 0;
}

function productionStatusText(sale) {
  return pendingProductionAdditions(sale).length ? "Ampliación pendiente" : orderStatusText(sale);
}

function productionCancelledBalance(sale, cutoff = "") {
  const history = cxcBalanceCancellationHistory(sale);
  if (!cutoff && Number(sale.payments?.cancelledBalance) > 0) return Number(sale.payments.cancelledBalance);
  if (!cutoff) return history.reduce((sum, entry) => sum + entry.amount, 0);
  return history.filter((entry) => !entry.createdAt || entry.createdAt <= cutoff).reduce((sum, entry) => sum + entry.amount, 0);
}

function saleTotalAtProductionCutoff(sale, cutoff = "") {
  const addedLater = cutoff ? orderAdditions(sale)
    .filter((entry) => entry.createdAt > cutoff)
    .reduce((sum, entry) => sum + entry.amount, 0) : 0;
  return roundCurrency((Number(sale.total) || 0) - addedLater);
}

function saleAtProductionCutoff(sale, cutoff) {
  if (!sale || !cutoff || !orderAdditions(sale).length) return sale;
  const laterIds = new Set(orderAdditions(sale).filter((entry) => entry.createdAt > cutoff).map((entry) => entry.id));
  return { ...sale, total: saleTotalAtProductionCutoff(sale, cutoff), items: sale.items.filter((item) => !laterIds.has(item.orderAdditionId)) };
}

function productionSale(id = orderProductionSaleId) {
  return state.sales.find((sale) => sale.id === id && !sale.cancelledAt && !isShowroomSale(sale));
}

function productionAdditionItem(products, { productId, variantId, quantity, unitPrice }) {
  const product = products.find((entry) => entry.id === productId);
  if (!product) throw new Error("Selecciona un producto del inventario.");
  const variant = product.variantItems.find((entry) => entry.id === variantId);
  if (product.variantGroups.length && !variant) throw new Error("Selecciona la variante del producto.");
  if (!Number.isSafeInteger(quantity) || quantity < 1) throw new Error("Agrega una cantidad entera mayor que cero.");
  if (!Number.isFinite(unitPrice) || unitPrice < 0.01 || roundCurrency(unitPrice) !== unitPrice
    || !Number.isSafeInteger(Math.round(unitPrice * quantity * 100))) {
    throw new Error("Captura un precio válido por pieza.");
  }
  const available = variant ? variant.stock : product.stock;
  if (product.itemType !== "service" && available !== null && (!Number.isFinite(available) || quantity > available)) {
    throw new Error(`Stock insuficiente. Disponibles: ${available || 0} pieza(s).`);
  }
  return {
    productId: product.id, name: product.name, variantItemId: variant?.id || null,
    selections: variant?.selections || {}, qty: quantity, price: unitPrice,
    listPrice: roundCurrency(productUnitPriceForQuantity(product, quantity)), cost: Number(product.cost) || 0,
  };
}

function applyProductionAddition(snapshot, saleId, input, user, createdAt, additionId) {
  const sale = snapshot.sales.find((entry) => entry.id === saleId && !entry.cancelledAt && !isShowroomSale(entry));
  if (!sale || !user) throw new Error("El pedido ya no está disponible.");
  if (orderAdditions(sale).some((entry) => entry.id === additionId)) throw new Error("Esta ampliación ya está guardada.");
  const item = productionAdditionItem(snapshot.products, input);
  const amount = roundCurrency(item.qty * item.price);
  const addition = {
    id: additionId, createdAt, userId: user.id, userName: user.name,
    status: "pending", amount,
  };

  sale.items = [...sale.items, { ...item, orderAdditionId: additionId }];
  sale.orderAdditions = [...orderAdditions(sale), addition];
  sale.total = roundCurrency((Number(sale.total) || 0) + amount);
  sale.subtotal = roundCurrency((Number(sale.subtotal ?? (sale.total - amount)) || 0) + item.qty * item.listPrice);
  sale.discount = roundCurrency((Number(sale.discount) || 0) + item.qty * Math.max(item.listPrice - item.price, 0));
  sale.profit = roundCurrency((Number(sale.profit) || 0) + item.qty * (item.price - item.cost));
  sale.payments = { ...sale.payments, balance: roundCurrency(saleBalance(sale) + amount) };
  sale.paymentMethod = "Credito";
  sale.updatedAt = createdAt;
  deductSaleStock({ items: [item] }, snapshot.products);
  const customer = snapshot.customers.find((entry) => entry.id === sale.customerId);
  if (customer) {
    customer.pending = roundCurrency(snapshot.sales.filter((entry) => entry.customerId === customer.id)
      .reduce((sum, entry) => sum + saleBalance(entry), 0));
    customer.updatedAt = createdAt;
  }
  return addition;
}

function persistOrderProduction(mutator) {
  const run = async () => {
    if (!supabaseRemoteEnabled() && localStorage.getItem(storeKey) !== lastLocalState) {
      throw new Error("Este pedido se modificó en otra pestaña. Recarga el POS antes de guardar.");
    }
    const next = cloneData(state);
    const result = mutator(next);
    try {
      if (supabaseRemoteEnabled()) posSaveLocally(next);
      else cacheLocalState(next);
    } catch (error) {
      throw new Error(error.name === "QuotaExceededError" ? "El navegador no tiene espacio para guardar el pedido." : error.message);
    }
    state = next;
    return result;
  };
  return navigator.locks ? navigator.locks.request(storeKey, run) : run();
}

function orderField(id) {
  return document.getElementById(id);
}

function orderItemText(item) {
  const variants = Object.entries(item.selections || {}).map(([name, value]) => `${name}: ${value}`).join(" · ");
  return variants ? `${item.name} · ${variants}` : item.name;
}

function orderInfo(label, value) {
  return `<div><dt>${label}</dt><dd>${escapeHtml(value)}</dd></div>`;
}

function orderDeliveryControl(sale) {
  return `<button type="button" class="order-edit-trigger" data-edit-order-delivery="${escapeHtml(sale.id)}"
    title="Doble clic para cambiar la fecha de entrega" aria-label="Fecha de entrega: ${escapeHtml(formatDateOnly(sale.deliveryDate))}. Cambiar fecha.">
    ${escapeHtml(formatDateOnly(sale.deliveryDate))}
  </button>`;
}

function editOrderDelivery(trigger, scope) {
  if (orderProductionBusy || !activeUser()) return;
  const sale = productionSale(trigger.dataset.editOrderDelivery);
  const dialog = orderField("orderDeliveryDialog");
  if (!sale || dialog.open) return;
  const previousDate = sale.deliveryDate || "";
  orderDeliveryEdit = { saleId: sale.id, previousDate, scope };
  orderField("orderDeliveryContext").textContent = `Folio ${saleFolio(sale, state.sales.indexOf(sale))} · ${sale.customerName || "Cliente general"}`;
  orderField("orderDeliveryDate").value = previousDate.slice(0, 10);
  orderField("orderDeliveryMessage").textContent = "";
  dialog.showModal();
  orderField("orderDeliveryDate").focus();
}

function setOrderDelivery(snapshot, saleId, previousDate, newDate, updatedAt) {
  const date = dateOnly(newDate);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate) || !date || localDateKey(date) !== newDate) {
    throw new Error("Selecciona una fecha de entrega válida.");
  }
  const sale = snapshot.sales.find((entry) => entry.id === saleId && !entry.cancelledAt && !isShowroomSale(entry));
  if (!sale) throw new Error("El pedido ya no está disponible.");
  if ((sale.deliveryDate || "") !== previousDate) throw new Error("La fecha cambió. Vuelve a abrir el editor para revisarla.");
  sale.deliveryDate = newDate;
  sale.updatedAt = updatedAt;
}

async function saveOrderDelivery(event) {
  event.preventDefault();
  if (orderProductionBusy || !orderDeliveryEdit || !activeUser()) return;
  const { saleId, previousDate } = orderDeliveryEdit;
  const dialog = orderField("orderDeliveryDialog");
  const input = orderField("orderDeliveryDate");
  const newDate = input.value;
  if (!input.reportValidity()) return;
  if (newDate === previousDate) {
    dialog.close();
    return;
  }
  const controls = [...event.currentTarget.querySelectorAll("input, button")];
  controls.forEach((control) => { control.disabled = true; });
  orderField("orderDeliveryMessage").textContent = "";
  orderProductionBusy = true;
  try {
    await persistOrderProduction((snapshot) => setOrderDelivery(snapshot, saleId, previousDate, newDate, new Date().toISOString()));
    renderPendingOrders();
    const sale = productionSale(saleId);
    if (sale && orderProductionSaleId === saleId) {
      const sheet = orderField("orderProductionSheet");
      sheet.querySelector("#orderSheetDelivery").innerHTML = orderDeliveryControl(sale);
      sheet.querySelector(".order-sheet-status").textContent = productionStatusText(sale);
      sheet.querySelector("#orderSheetOriginalStatus").textContent = orderStatusText(sale);
    }
    dialog.close();
  } catch (error) {
    orderField("orderDeliveryMessage").textContent = error.message;
  } finally {
    orderProductionBusy = false;
    controls.forEach((control) => { control.disabled = false; });
  }
}

function orderDesignName(sale, slot) {
  return sale?.orderDesignNames?.[slot]?.trim() || orderFileTypes[slot].label;
}

function setOrderDesignName(snapshot, saleId, slot, previousName, value) {
  const name = value.trim();
  if (!Object.hasOwn(orderFileTypes, slot) || !name || name.length > 80) {
    throw new Error("Escribe un nombre de entre 1 y 80 caracteres.");
  }
  const sale = snapshot.sales.find((entry) => entry.id === saleId && !entry.cancelledAt && !isShowroomSale(entry));
  if (!sale) throw new Error("El pedido ya no está disponible.");
  if (orderDesignName(sale, slot) !== previousName) throw new Error("El nombre cambió. Vuelve a abrir el editor.");
  sale.orderDesignNames = { ...sale.orderDesignNames, [slot]: name };
  sale.updatedAt = new Date().toISOString();
  return name;
}

function editOrderDesign(trigger) {
  const dialog = orderField("orderDesignDialog");
  const sale = productionSale();
  const slot = trigger.dataset.editOrderDesign;
  if (!sale || !activeUser() || orderProductionBusy || dialog.open || !Object.hasOwn(orderFileTypes, slot)) return;
  const previousName = orderDesignName(sale, slot);
  orderDesignEdit = { saleId: sale.id, slot, previousName, trigger };
  const input = orderField("orderDesignName");
  input.value = previousName;
  orderField("orderDesignMessage").textContent = "";
  dialog.showModal();
  input.focus();
  input.select();
}

async function saveOrderDesign(event) {
  event.preventDefault();
  if (orderProductionBusy || !orderDesignEdit || !activeUser()) return;
  const { saleId, slot, previousName, trigger } = orderDesignEdit;
  const dialog = orderField("orderDesignDialog");
  const input = orderField("orderDesignName");
  const message = orderField("orderDesignMessage");
  const newName = input.value.trim();
  if (newName === previousName) {
    dialog.close();
    return;
  }
  if (!newName) {
    message.textContent = "Escribe un nombre para el diseño.";
    input.focus();
    return;
  }

  const controls = [...event.currentTarget.querySelectorAll("input, button")];
  controls.forEach((control) => { control.disabled = true; });
  message.textContent = "";
  orderProductionBusy = true;
  try {
    const name = await persistOrderProduction((snapshot) => setOrderDesignName(snapshot, saleId, slot, previousName, newName));
    const card = trigger.closest(".order-design-slot");
    trigger.textContent = name;
    trigger.setAttribute("aria-label", `${name}. Cambiar nombre del diseño.`);
    card.querySelector("[data-order-file]").setAttribute("aria-label", `Foto de ${name}`);
    const image = card.querySelector("img");
    if (image) image.alt = name;
    dialog.close();
    await refreshFullprintExcel(saleId, { announce: true });
  } catch (error) {
    message.textContent = error.message;
  } finally {
    orderProductionBusy = false;
    controls.forEach((control) => { control.disabled = false; });
  }
}

function orderAttachmentSlot(sale, slot) {
  const { accept } = orderFileTypes[slot];
  const name = escapeHtml(orderDesignName(sale, slot));
  return `<div class="order-file-slot order-design-slot">
    <strong><button type="button" class="order-edit-trigger" data-edit-order-design="${slot}"
      title="Doble clic para cambiar el nombre" aria-label="${name}. Cambiar nombre del diseño.">${name}</button></strong>
    <div class="order-file-preview" data-order-file-content="${slot}">Sin diseño</div>
    <label class="order-file-upload order-screen-only"><span>Cargar o reemplazar foto</span>
      <input type="file" accept="${accept}" data-order-file="${slot}" aria-label="Foto de ${name}" />
    </label></div>`;
}

function renderOrderProduction(sale) {
  const folio = saleFolio(sale, state.sales.indexOf(sale));
  const customer = state.customers.find((entry) => entry.id === sale.customerId);
  const completed = isProductionComplete(sale);
  const status = productionStatusText(sale);
  const additions = orderAdditions(sale);
  const paid = sale.payments?.paid ?? ((Number(sale.payments?.cash) || 0) + (Number(sale.payments?.card) || 0));
  const cancelled = productionCancelledBalance(sale);
  // Si el cajón de la lista tiene texto sin guardar, se conserva al
  // re-renderizar la ficha (el guardado con debounce lo persiste después).
  const pendingRosterText = orderField("orderRosterText")?.value ?? null;
  orderField("orderProductionSheet").innerHTML = `
    <header class="order-sheet-header">
      <div><p>TIAGO · PRODUCCIÓN</p><h2 id="orderProductionTitle">Ficha de pedido</h2><span>Nota de venta ${escapeHtml(folio)}</span></div>
      <strong class="order-sheet-status ${completed ? "is-complete" : ""}">${escapeHtml(status)}</strong>
    </header>
    <dl class="order-sheet-meta">
      ${orderInfo("Nombre", sale.customerName || "Cliente general")}
      ${orderInfo("Número de teléfono", customer?.phone || "—")}
      ${orderInfo("Fecha del pedido", formatDateOnly(sale.createdAt || sale.date))}
      ${orderInfo("Atendió", sale.sellerName || "—")}
      <div><dt>Avance</dt><dd id="orderSheetOriginalStatus">${escapeHtml(orderStatusText(sale))}</dd></div>
      <div><dt>Entrega</dt><dd id="orderSheetDelivery">${orderDeliveryControl(sale)}</dd></div>
    </dl>
    <section class="order-sheet-section order-sheet-summary">
      <h3>Piezas del pedido</h3>
      <table class="order-sheet-table">
        <thead><tr><th>Producto</th><th>Piezas</th><th>Precio unitario</th><th>Importe</th></tr></thead>
        <tbody>${sale.items.map((item) => `<tr>
          <td>${escapeHtml(orderItemText(item))}${item.orderAdditionId ? '<small>Ampliación</small>' : ""}</td><td>${escapeHtml(item.qty)}</td>
          <td>${money.format(Number(item.price) || 0)}</td><td>${money.format(item.qty * item.price)}</td></tr>`).join("")}</tbody>
      </table>
      <dl class="order-sheet-totals">
        ${orderInfo("Total de la nota", money.format(sale.total || 0))}
        ${orderInfo("Abonos registrados", money.format(paid))}
        ${cancelled ? orderInfo("Saldo cancelado", money.format(cancelled)) : ""}
        ${orderInfo("Saldo pendiente", money.format(saleBalance(sale)))}
      </dl>
      ${sale.observations ? `<div class="order-sheet-notes"><strong>Observaciones</strong><p>${escapeHtml(sale.observations)}</p></div>` : ""}
    </section>
    <div class="order-sheet-section order-production-layout">
      <section class="order-design-column" aria-label="Diseños">
        <div class="order-production-heading"><h3>Diseños</h3></div>
        <div class="order-design-grid">${orderAttachmentSlot(sale, "design-1")}${orderAttachmentSlot(sale, "design-2")}</div>
        <p id="orderFileStatus" class="form-message order-screen-only" role="status"></p>
      </section>
      <section class="order-roster-section" aria-labelledby="orderRosterHeading">
        <div class="order-production-heading">
          <h3 id="orderRosterHeading">Lista del pedido</h3>
          <button id="chooseOrderRoster" type="button" class="primary-button order-screen-only">Subir Excel</button>
          <input id="orderRosterFile" type="file" accept=".xlsx,.xls" hidden />
        </div>
        <div id="orderRosterContent">${orderRosterContent(sale)}</div>
        <p id="orderRosterStatus" class="form-message order-screen-only" role="status"></p>
      </section>
    </div>
    <section class="order-sheet-section order-fullprint-box" aria-label="Tallas y nombres Fullprint">
      <div id="orderFullprintBox">${fullprintBoxContent(sale)}</div>
    </section>
    <section class="order-sheet-section order-screen-only order-share-section" aria-label="Excel y WhatsApp">
      <h3>Excel y WhatsApp</h3>
      <p id="orderExcelStatus" class="form-message" role="status">${fullprintExcelStatusText(sale)}</p>
      <div class="order-share-buttons">
        <button id="downloadFullprintExcel" type="button" class="secondary-button">Descargar Excel de tallas</button>
        <button id="uploadFullprintExcel" type="button" class="secondary-button">Guardar Excel en Drive</button>
        <button id="whatsappOrderClient" type="button" class="primary-button">WhatsApp al cliente</button>
        <button id="whatsappOrderProduction" type="button" class="primary-button">WhatsApp a producción</button>
      </div>
      <div id="orderProductionContacts" class="order-production-contacts hidden"></div>
    </section>
    ${additions.length ? `<section class="order-sheet-section"><h3>Historial de ampliaciones</h3>
      <ul class="order-addition-history">${additions.map((entry) => {
        const item = sale.items.find((line) => line.orderAdditionId === entry.id);
        const label = orderProgressLabels[entry.status] || orderProgressLabels.pending;
        return `<li><div><strong>${item ? `${escapeHtml(item.qty)} × ${escapeHtml(orderItemText(item))}` : "Ampliación"} · ${money.format(entry.amount)}</strong>
          <small>${escapeHtml(formatDateTime(entry.createdAt))} · ${escapeHtml(entry.userName || "—")}</small></div>
          <span class="order-print-only">${label}</span>
          <label class="order-screen-only"><span>Avance de las piezas añadidas</span><select data-order-progress="${escapeHtml(entry.id)}">
            ${Object.entries(orderProgressLabels).map(([status, text]) => `<option value="${status}" ${label === text ? "selected" : ""}>${text}</option>`).join("")}
          </select></label></li>`;
      }).join("")}</ul></section>` : ""}
    `;
  if (pendingRosterText !== null) {
    const textarea = orderField("orderRosterText");
    if (textarea && textarea.value !== pendingRosterText) {
      textarea.value = pendingRosterText;
      scheduleSaveOrderRosterText();
    }
  }
}

function showOrderMessage(message, isError = false, id = "orderAdditionMessage") {
  const output = orderField(id);
  output.textContent = message;
  output.classList.toggle("error", isError);
  if (isError && id === "orderAdditionMessage") output.scrollIntoView({ block: "nearest" });
}

function openOrderProduction(saleId, trigger = null) {
  const sale = productionSale(saleId);
  if (!sale || !activeUser()) return;
  orderProductionSaleId = sale.id;
  if (trigger) orderProductionTrigger = trigger;
  showOrderMessage("");
  toggleProductionAddition(false);
  renderOrderProduction(sale);
  orderField("orderProductionModal").classList.remove("hidden");
  orderField("orderProductionModal").scrollTop = 0;
  orderField("closeOrderProduction").focus();
  if (sale.fullprintExcel?.driveStatus === "pending") refreshFullprintExcel(sale.id);
  return loadOrderFiles();
}

function closeOrderProduction({ restoreFocus = true } = {}) {
  if (orderProductionBusy) return false;
  orderProductionSaleId = "";
  orderField("orderProductionModal").classList.add("hidden");
  releaseOrderFileUrls();
  if (restoreFocus) {
    if (orderProductionTrigger?.isConnected) orderProductionTrigger.focus();
    else if (orderField("pedidos").classList.contains("active")) orderField("pendingOrderSearch").focus();
    orderProductionTrigger = null;
  }
  return true;
}

function toggleProductionAddition(show) {
  const form = orderField("orderAdditionForm");
  const toggle = orderField("showOrderAddition");
  form.classList.toggle("hidden", !show);
  orderField("orderAdditionHeadingRow").classList.toggle("hidden", !show);
  toggle.setAttribute("aria-expanded", String(show));
  toggle.classList.toggle("hidden", show);
  if (!show) return;
  const sale = productionSale();
  form.reset();
  const originalProduct = sale?.items.find((item) => state.products.some((product) => product.id === item.productId));
  form.elements.product.innerHTML = '<option value="">Selecciona un producto</option>' + state.products
    .map((product) => `<option value="${escapeHtml(product.id)}">${escapeHtml(product.name)}${product.sku ? ` · ${escapeHtml(product.sku)}` : ""}</option>`).join("");
  form.elements.product.value = originalProduct?.productId || "";
  renderProductionVariants(originalProduct?.variantItemId);
  applyProductionPrice();
  form.elements.product.focus();
  form.scrollIntoView({ block: "nearest" });
}

function selectedProductionProduct() {
  return state.products.find((item) => item.id === orderField("orderAdditionForm").elements.product.value);
}

function renderProductionVariants(preferred = "") {
  const product = selectedProductionProduct();
  orderField("orderAdditionVariants").innerHTML = product?.variantGroups.length ? `
    <label><span>Variante</span><select name="variant" required>
      <option value="">Selecciona una variante</option>
      ${product.variantItems.map((variant) => `<option value="${escapeHtml(variant.id)}" ${preferred === variant.id ? "selected" : ""}>
        ${escapeHtml(Object.values(variant.selections).join(" / ") || variant.sku)}${variant.stock === null ? "" : ` · ${variant.stock} disponibles`}</option>`).join("")}
    </select></label>` : "";
}

function productionAdditionValues() {
  const { elements } = orderField("orderAdditionForm");
  return {
    productId: elements.product.value,
    variantId: elements.variant?.value || "",
    quantity: elements.quantity.valueAsNumber,
    unitPrice: elements.price.valueAsNumber,
  };
}

function applyProductionPrice() {
  const form = orderField("orderAdditionForm");
  const product = selectedProductionProduct();
  const quantity = form.elements.quantity.valueAsNumber;
  form.elements.price.value = product ? productUnitPriceForQuantity(product, quantity).toFixed(2) : "";
  updateProductionTotals();
}

function updateProductionTotals() {
  const sale = productionSale();
  if (!sale) return;
  const { quantity, unitPrice } = productionAdditionValues();
  const amount = quantity > 0 && unitPrice > 0 ? roundCurrency(quantity * unitPrice) : 0;
  orderField("orderAdditionTotals").innerHTML = `<dl>
    ${orderInfo("Importe adicional", money.format(amount))}
    ${orderInfo("Nuevo total", money.format(roundCurrency((Number(sale.total) || 0) + amount)))}
    ${orderInfo("Nuevo saldo", money.format(roundCurrency(saleBalance(sale) + amount)))}
  </dl>`;
}

async function submitProductionAddition(event) {
  event.preventDefault();
  if (orderProductionBusy) return;
  const form = event.currentTarget;
  const sale = productionSale();
  const user = activeUser();
  if (!sale || !user || !form.reportValidity()) return;
  const expectedSale = JSON.stringify(sale);
  const submit = event.submitter || form.querySelector("[type=submit]");
  orderProductionBusy = true;
  submit.disabled = true;
  try {
    const input = productionAdditionValues();
    const item = productionAdditionItem(state.products, input);
    if (editingSaleId === sale.id) throw new Error("Cierra la edición de la nota antes de agregar piezas.");
    const amount = roundCurrency(item.qty * item.price);
    const confirmed = await confirmAction({
      action: "Guardar",
      title: "Confirmar ampliación",
      message: `Se agregarán ${item.qty} pieza(s) por ${money.format(amount)} a la nota ${saleFolio(sale, state.sales.indexOf(sale))}. Nuevo saldo: ${money.format(roundCurrency(saleBalance(sale) + amount))}.`,
    });
    if (!confirmed) {
      form.elements.quantity.focus();
      return;
    }
    const createdAt = new Date().toISOString();
    await persistOrderProduction((snapshot) => {
      if (JSON.stringify(snapshot.sales.find((entry) => entry.id === sale.id)) !== expectedSale) {
        throw new Error("El pedido cambió durante la confirmación. Vuelve a revisar el saldo.");
      }
      return applyProductionAddition(snapshot, sale.id, input, user, createdAt, uid());
    });
    render();
    renderOrderProduction(productionSale());
    toggleProductionAddition(false);
    loadOrderFiles();
    showOrderMessage(`Se agregaron ${item.qty} pieza(s). Saldo actual: ${money.format(saleBalance(productionSale()))}.`);
    orderField("showOrderAddition").focus();
  } catch (error) {
    showOrderMessage(error.message, true);
  } finally {
    orderProductionBusy = false;
    submit.disabled = false;
  }
}

async function changeProductionProgress(select) {
  const saleId = orderProductionSaleId;
  const user = activeUser();
  const original = orderAdditions(productionSale()).find((entry) => entry.id === select.dataset.orderProgress);
  if (!user || !original || !Object.hasOwn(orderProgressLabels, select.value)) return;
  const status = select.value;
  if (orderProductionBusy) {
    select.value = original.status;
    return;
  }
  orderProductionBusy = true;
  select.disabled = true;
  try {
    await persistOrderProduction((snapshot) => {
      const sale = snapshot.sales.find((entry) => entry.id === saleId);
      const addition = orderAdditions(sale).find((entry) => entry.id === original.id);
      if (!addition) throw new Error("La ampliación ya no está disponible.");
      addition.status = status;
      addition.statusUpdatedAt = new Date().toISOString();
      addition.statusUpdatedBy = user.name;
      addition.completedAt = status === "done" ? addition.statusUpdatedAt : "";
    });
    renderPendingOrders();
    renderOrderProduction(productionSale());
    loadOrderFiles();
    showOrderMessage("Avance de las piezas adicionales actualizado.");
  } catch (error) {
    select.value = original.status;
    showOrderMessage(error.message, true);
  } finally {
    select.disabled = false;
    orderProductionBusy = false;
  }
}

function productionFileDb() {
  if (!orderFileDb) {
    orderFileDb = new Promise((resolve, reject) => {
      const opening = indexedDB.open("pos-order-production", 1);
      opening.onupgradeneeded = () => opening.result.createObjectStore("files");
      opening.onsuccess = () => resolve(opening.result);
      opening.onerror = () => reject(opening.error);
    });
  }
  return orderFileDb;
}

async function localProductionFile(key, file) {
  const db = await productionFileDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("files", file ? "readwrite" : "readonly");
    const files = transaction.objectStore("files");
    const request = file ? files.put(file, key) : files.get(key);
    transaction.oncomplete = () => resolve(request.result || null);
    transaction.onabort = () => reject(transaction.error);
  });
}

async function sharedProductionFile(key, file) {
  const fallbackLocal = async (reasonText) => {
    if (typeof showOrderMessage === "function") {
      showOrderMessage(`${reasonText} Se usará respaldo local (${key}).`, false, "orderFileStatus");
    }
    return await localProductionFile(key, file);
  };

  if (!supabaseRemoteEnabled()) {
    return await localProductionFile(key, file);
  }

  const token = posStaffToken();
  if (!token) {
    return await fallbackLocal("Sin sesión activa en el POS.");
  }

  const [order, slot] = key.split("/");
  const path = new URLSearchParams({ order, slot });
  const headers = {
    apikey: supabaseRemote.key,
    "x-pos-session": token,
  };
  if (file) headers["Content-Type"] = file.type;

  let response;
  try {
    response = await fetch(`${supabaseRemote.url}/functions/v1/pos-order-photos?${path}`, {
      method: file ? "POST" : "GET",
      headers,
      body: file || undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    return await fallbackLocal("Sin conexión con las fotos en la nube.");
  }

  if (response.ok) return file ? null : response.blob();

  const details = await response.json().catch(() => ({}));
  if (!file && response.status === 404 && details.message === "Sin diseño.") return null;
  if (response.status === 409) {
    throw new Error("Espera a que se sincronice el pedido y vuelve a abrir la ficha.");
  }
  if (response.status === 401 || response.status === 403) {
    return await fallbackLocal("La sesión del POS expiró.");
  }

  return await fallbackLocal(
    file ? "No se pudo subir la foto a la nube." : "No se pudo abrir la foto desde la nube."
  );
}

function releaseOrderFileUrls() {
  orderFileView += 1;
  for (const url of orderFileUrls.values()) URL.revokeObjectURL(url);
  orderFileUrls.clear();
}

async function showProductionFile(slot, file) {
  if (!file?.size) return;
  const target = orderField("orderProductionSheet").querySelector(`[data-order-file-content="${slot}"]`);
  if (!target) return;
  const url = URL.createObjectURL(file);
  orderFileUrls.set(slot, url);
  const image = document.createElement("img");
  image.src = url;
  image.alt = orderDesignName(productionSale(), slot);
  target.replaceChildren(image);
  await image.decode().catch(() => {});
}

async function loadOrderFiles() {
  releaseOrderFileUrls();
  const view = orderFileView;
  const sale = productionSale();
  if (!sale) return;
  showOrderMessage("", false, "orderFileStatus");
  const inputs = orderField("orderProductionSheet").querySelectorAll("[data-order-file]");
  inputs.forEach((input) => { input.disabled = true; });
  const previews = orderField("orderProductionSheet").querySelectorAll("[data-order-file-content]");
  previews.forEach((preview) => { preview.textContent = "Cargando…"; });
  const userId = activeUser()?.id;
  const print = orderField("printOrderProduction");
  print.disabled = true;
  const results = await Promise.allSettled(Object.keys(orderFileTypes).map(async (slot) => {
    const file = await sharedProductionFile(`${sale.id}/${slot}`);
    if (view !== orderFileView || activeUser()?.id !== userId) return;
    if (file) await showProductionFile(slot, file);
    else orderField("orderProductionSheet").querySelector(`[data-order-file-content="${slot}"]`).textContent = "Sin diseño";
  }));
  if (view !== orderFileView || activeUser()?.id !== userId) return;
  const failed = results.find((result) => result.status === "rejected");
  if (failed) {
    previews.forEach((preview) => { if (preview.textContent === "Cargando…") preview.textContent = "Archivo no disponible"; });
    showOrderMessage(failed.reason?.message || "No se pudieron abrir los archivos del pedido.", true, "orderFileStatus");
  }
  inputs.forEach((input) => { input.disabled = Boolean(failed); });
  print.disabled = false;
}

async function prepareProductionFile(file, slot) {
  const limit = 12 * 1024 * 1024;
  if (!file.size || file.size > limit) throw new Error(`El archivo debe pesar entre 1 byte y ${limit / (1024 * 1024)} MB.`);
  if (!orderFileTypes[slot]?.accept.split(",").includes(file.type)) throw new Error("Elige una foto JPG, PNG o WebP.");
  const data = await fileToDataUrl(file);
  if (!await loadImageElement(data)) throw new Error("La foto no se pudo leer.");
  const optimized = await optimizeImageDataUrl(data, { maxWidth: 1600, maxHeight: 1600, maxBytes: 450 * 1024, mimeType: "image/webp" });
  if (!optimized.startsWith("data:image/webp;") || dataUrlBytes(optimized) > 550 * 1024) throw new Error("No se pudo preparar la foto. Intenta con una imagen más pequeña.");
  return (await fetch(optimized)).blob();
}

async function replaceProductionFile(input) {
  const file = input.files[0];
  input.value = "";
  const slot = input.dataset.orderFile;
  const sale = productionSale();
  const user = activeUser();
  if (!file || !sale || !user || !Object.hasOwn(orderFileTypes, slot) || orderProductionBusy) return;
  orderProductionBusy = true;
  input.disabled = true;
  showOrderMessage("Guardando archivo…", false, "orderFileStatus");
  try {
    const prepared = await prepareProductionFile(file, slot);
    if (!productionSale(sale.id) || activeUser()?.id !== user.id) throw new Error("La sesión o el pedido cambió durante la carga.");
    await sharedProductionFile(`${sale.id}/${slot}`, prepared);
    await saveOrderRosterText();
    renderOrderProduction(productionSale());
    await loadOrderFiles();
    await refreshFullprintExcel(sale.id, { announce: true });
    if (!orderField("orderFileStatus").textContent) showOrderMessage("Archivo guardado.", false, "orderFileStatus");
  } catch (error) {
    showOrderMessage(error.message, true, "orderFileStatus");
  } finally {
    orderProductionBusy = false;
    input.disabled = false;
  }
}

/* ===== Excel de tallas Fullprint + WhatsApp (agregado 9 dic 2026) =====
   Las fotos del Excel son exactamente Diseño 1 y Diseño 2 subidas en esta
   nota (las mismas que muestra la ficha, vía sharedProductionFile). Si la
   nota se edita y cambian las fotos o la lista, el Excel se regenera con
   los datos y fotos nuevos. */

const orderChildSizes = ["2", "4", "6", "8", "10", "12"];
let orderExcelBusy = false;

function isChildSize(size) {
  return orderChildSizes.includes(String(size));
}

function fullprintExcelFileName(sale) {
  const clean = (value) => String(value || "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const folio = clean(saleFolio(sale, state.sales.indexOf(sale)) || sale.folio || sale.id);
  const client = clean(sale.customerName || "Cliente");
  return `${client}-${folio}.xlsx`;
}

function fullprintRosterRows(sale) {
  const order = [...orderRosterSizeGroups[0].sizes, ...orderRosterSizeGroups[1].sizes];
  const rank = (size) => {
    const index = order.indexOf(String(size));
    return index < 0 ? order.length : index;
  };
  return [...orderRoster(sale)].sort((a, b) => (rank(a.size) - rank(b.size))
    || String(a.name).localeCompare(String(b.name), "es"));
}

function fullprintBoxContent(sale) {
  const rows = fullprintRosterRows(sale);
  const groups = orderRosterSizeGroups.map(({ title, sizes }) => {
    const groupRows = rows.filter((row) => sizes.includes(String(row.size)));
    if (!groupRows.length) return "";
    const bySize = sizes.map((size) => {
      const sizeRows = groupRows.filter((row) => String(row.size) === size);
      if (!sizeRows.length) return "";
      return `<div class="order-size-group"><h5>Talla ${escapeHtml(size)} · ${sizeRows.length} pieza(s)</h5><ul>${sizeRows.map((row) => `<li>${escapeHtml(row.name)}${row.number ? ` · N.º ${escapeHtml(row.number)}` : ""}${row.notes ? ` · ${escapeHtml(row.notes)}` : ""}</li>`).join("")}</ul></div>`;
    }).join("");
    return `<div class="order-size-summary-block"><h4>${escapeHtml(title)}</h4>${bySize}</div>`;
  }).join("");
  const noSizeRows = rows.filter((row) => !orderRosterSizes.includes(String(row.size)));
  const noSizeBlock = noSizeRows.length
    ? `<div class="order-size-summary-block"><h4>Sin talla</h4><div class="order-size-group"><h5>Sin talla · ${noSizeRows.length} pieza(s)</h5><ul>${noSizeRows.map((row) => `<li>${escapeHtml(row.name)}${row.number ? ` · N.º ${escapeHtml(row.number)}` : ""}${row.notes ? ` · ${escapeHtml(row.notes)}` : ""}</li>`).join("")}</ul></div></div>`
    : "";
  return `
    <h3>Tallas y nombres · Fullprint</h3>
    ${rows.length ? `${groups}${noSizeBlock}` : `<p class="order-roster-empty">Sin lista de nombres. Escribe la lista en el cajón o sube el Excel de la lista para generar el desglose.</p>`}
    <p class="order-fullprint-total"><strong>Total de piezas: ${rows.length}</strong></p>`;
}

function fullprintExcelStatusText(sale) {
  const meta = sale?.fullprintExcel;
  if (!meta) return "Excel de tallas aún no generado para esta nota.";
  const when = meta.updatedAt ? ` · ${escapeHtml(formatDateTime(meta.updatedAt))}` : "";
  if (meta.driveStatus === "saved") return `Excel guardado en Drive · ${escapeHtml(meta.fileName || "")}${when}`;
  if (meta.driveStatus === "pending") return `Excel generado, pendiente de subir a Drive · ${escapeHtml(meta.fileName || "")}${when}. Usa "Guardar Excel en Drive" para reintentarlo o "Descargar Excel de tallas".`;
  return `Excel generado · ${escapeHtml(meta.fileName || "")}${when}`;
}

/* Estilo de impresión del Excel (cambio 9 dic 2026, tercera parte): la hoja
   "Tallas" se imprime en carta, sencilla y profesional. SheetJS local (CE) no
   escribe estilos de celda, así que buildFullprintWorkbook devuelve un mapa
   de estilos por celda y orderXlsxApplyPrintStyles lo inyecta en el XML. */
const ORDER_XLSX_PRINT_STYLES = {
  TITLE: 1, FOLIO: 2, META: 3, SECTION: 4, DESIGN_LABEL: 5, TABLE_HEAD: 6,
  CELL_TEXT: 7, CELL_CENTER: 8, TOTAL_LABEL: 9, TOTAL_VALUE: 10,
  GRAND_LABEL: 11, GRAND_VALUE: 12,
};

/* Excel de tallas en UNA hoja (cambio 9 dic 2026, formato cómodo 9 dic 2026,
   tablas compactas 9 dic 2026): una sola hoja "Tallas" con arriba las fotos
   de Diseño 1 y 2 subidas en la nota, luego el desglose de jugadores (N.º,
   Nombre, Talla, Grupo) ordenado por talla y al final las cantidades por
   talla. La hoja se ajusta a una página carta al imprimir. El encabezado y
   los diseños van con aire; el desglose y las cantidades van compactos, para
   que los dos juntos ocupen más o menos lo mismo que los diseños. */
function buildFullprintWorkbook(sale, images = []) {
  const xlsx = globalThis.XLSX;
  if (!xlsx) throw new Error("El lector de Excel no está disponible. Recarga el POS y vuelve a intentarlo.");
  const folio = saleFolio(sale, state.sales.indexOf(sale));
  const customer = state.customers.find((entry) => entry.id === sale.customerId);
  const rows = fullprintRosterRows(sale);
  const totals = orderRosterTotals(orderRoster(sale));
  const S = ORDER_XLSX_PRINT_STYLES;
  const cellStyles = {};
  const rowHeights = [];
  const aoa = [];
  const merges = [];
  const colLetter = (c) => String.fromCharCode(65 + c);
  // Agrega una fila y registra su estilo (un índice para toda la fila o uno
  // por columna) y su alto opcional en puntos.
  const addRow = (cells, style, heightPt) => {
    const r = aoa.length + 1; // fila Excel (1-based)
    aoa.push(cells);
    if (heightPt) rowHeights[r - 1] = { hpt: heightPt };
    if (style !== undefined && style !== null) {
      const styles = Array.isArray(style) ? style : [style, style, style, style];
      styles.forEach((s, c) => {
        if (s !== null && s !== undefined) cellStyles[`${colLetter(c)}${r}`] = s;
      });
    }
    return r;
  };
  const addMerge = (r) => merges.push({ s: { r: r - 1, c: 0 }, e: { r: r - 1, c: 3 } });
  let r = addRow(["TIAGO · Sublimación y Publicidad"], S.TITLE, 26);
  addMerge(r);
  r = addRow([`Nota de venta ${folio}`], S.FOLIO, 20);
  addMerge(r);
  r = addRow([`Cliente: ${sale.customerName || "Cliente general"}`], S.META, 17);
  addMerge(r);
  r = addRow([`Teléfono: ${customer?.phone || sale.customerPhone || "—"}`], S.META, 17);
  addMerge(r);
  r = addRow([`Fecha: ${formatDateOnly(sale.createdAt || sale.date)}`], S.META, 17);
  addMerge(r);
  r = addRow([`Entrega: ${sale.deliveryDate ? formatDateOnly(sale.deliveryDate) : "Sin fecha"}`], S.META, 17);
  addMerge(r);
  addRow([], null, 8);
  const anchors = [];
  if (images.length) {
    r = addRow(["Diseños"], S.SECTION, 22);
    addMerge(r);
    for (const image of images) {
      r = addRow([`${image.label}: ${orderDesignName(sale, image.slot)}`], S.DESIGN_LABEL, 17);
      addMerge(r);
      anchors.push({ ...image, row: aoa.length });
      // Altura explícita de 18 pt en las filas reservadas: sin ella el lector
      // usa su alto por defecto (menor) y la foto tapa la etiqueta siguiente.
      // Se reserva una fila extra de margen.
      const span = Math.max(1, Math.ceil((image.height * 0.75) / 18)) + 1;
      for (let i = 0; i < span; i++) addRow([], null, 18);
    }
    addRow([], null, 8);
  }
  r = addRow(["Desglose de jugadores"], S.SECTION, 19);
  addMerge(r);
  addRow(["N.º", "Nombre", "Talla", "Grupo"], [S.TABLE_HEAD, S.TABLE_HEAD, S.TABLE_HEAD, S.TABLE_HEAD], 17);
  for (const row of rows) {
    addRow([row.number || "", row.name, String(row.size) || "Sin talla",
      isChildSize(row.size) ? "Niño" : (String(row.size) ? "Adulto" : "—")],
      [S.CELL_CENTER, S.CELL_TEXT, S.CELL_CENTER, S.CELL_CENTER], 16);
  }
  addRow([], null, 8);
  r = addRow(["Cantidades por talla"], S.SECTION, 19);
  addMerge(r);
  addRow(["Talla", "Grupo", "Piezas"], [S.TABLE_HEAD, S.TABLE_HEAD, S.TABLE_HEAD, S.TABLE_HEAD], 17);
  for (const { sizes, group } of [
    { sizes: orderRosterSizeGroups[0].sizes, group: "Adulto" },
    { sizes: orderRosterSizeGroups[1].sizes, group: "Niño" },
  ]) {
    for (const size of sizes) {
      if (totals[size] > 0) addRow([size, group, totals[size]], [S.TOTAL_LABEL, S.TOTAL_LABEL, S.TOTAL_VALUE, null], 16);
    }
  }
  const totalAdult = orderRosterSizeGroups[0].sizes.reduce((sum, size) => sum + totals[size], 0);
  const totalChild = orderRosterSizeGroups[1].sizes.reduce((sum, size) => sum + totals[size], 0);
  // La etiqueta del gran total es más ancha que la columna A: ocupa A:B para
  // que no se corte ni se encime con la columna de grupo.
  const addGrandTotal = (label, value) => {
    const r = addRow([label, "", value], [S.GRAND_LABEL, null, S.GRAND_VALUE, null], 16);
    merges.push({ s: { r: r - 1, c: 0 }, e: { r: r - 1, c: 1 } });
  };
  addGrandTotal("Total adulto", totalAdult);
  addGrandTotal("Total niño", totalChild);
  addGrandTotal("Total de piezas", rows.length);
  const wb = xlsx.utils.book_new();
  const ws = xlsx.utils.aoa_to_sheet(aoa);
  ws["!cols"] = [{ wch: 8 }, { wch: 44 }, { wch: 10 }, { wch: 10 }];
  ws["!merges"] = merges;
  // Nota: la librería SheetJS local no escribe la configuración de página ni
  // los estilos de celda; ambos se inyectan después en el XML
  // (orderXlsxApplyPageSetup y orderXlsxApplyPrintStyles).
  if (rowHeights.length) ws["!rows"] = rowHeights;
  xlsx.utils.book_append_sheet(wb, ws, "Tallas");
  return { wb, anchors, cellStyles };
}

async function dataUrlToJpeg(dataUrl, maxDim = 1200) {
  const image = await loadImageElement(dataUrl);
  const scale = Math.min(1, maxDim / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  return { dataUrl: canvas.toDataURL("image/jpeg", 0.85), width, height };
}

const orderXlsxCrcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function orderXlsxCrc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = orderXlsxCrcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

async function orderXlsxInflate(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function orderXlsxReadEntries(buffer) {
  const view = new DataView(buffer);
  let eocd = -1;
  for (let i = buffer.byteLength - 22; i >= Math.max(0, buffer.byteLength - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("No se pudo leer el archivo Excel.");
  const count = view.getUint16(eocd + 10, true);
  let p = view.getUint32(eocd + 16, true);
  const entries = [];
  for (let i = 0; i < count; i++) {
    if (view.getUint32(p, true) !== 0x02014b50) throw new Error("No se pudo leer el archivo Excel.");
    const method = view.getUint16(p + 10, true);
    const compSize = view.getUint32(p + 20, true);
    const nameLen = view.getUint16(p + 28, true);
    const extraLen = view.getUint16(p + 30, true);
    const commentLen = view.getUint16(p + 32, true);
    const localOffset = view.getUint32(p + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(buffer, p + 46, nameLen));
    const localNameLen = view.getUint16(localOffset + 26, true);
    const localExtraLen = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const raw = new Uint8Array(buffer, dataStart, compSize);
    let data;
    if (method === 8) data = await orderXlsxInflate(raw);
    else if (method === 0) data = raw;
    else throw new Error("No se pudo leer el archivo Excel.");
    entries.push({ name, data });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function orderXlsxWriteZip(entries) {
  const parts = [];
  const central = [];
  let offset = 0;
  const enc = new TextEncoder();
  for (const entry of entries) {
    const nameBytes = enc.encode(entry.name);
    const crc = orderXlsxCrc32(entry.data);
    const header = new DataView(new ArrayBuffer(30));
    header.setUint32(0, 0x04034b50, true);
    header.setUint16(4, 20, true);
    header.setUint16(6, 0x0800, true);
    header.setUint16(8, 0, true);
    header.setUint16(10, 0, true);
    header.setUint16(12, 0, true);
    header.setUint32(14, crc, true);
    header.setUint32(18, entry.data.length, true);
    header.setUint32(22, entry.data.length, true);
    header.setUint16(26, nameBytes.length, true);
    header.setUint16(28, 0, true);
    parts.push(header.buffer, nameBytes, entry.data);
    const cd = new DataView(new ArrayBuffer(46));
    cd.setUint32(0, 0x02014b50, true);
    cd.setUint16(4, 20, true);
    cd.setUint16(6, 20, true);
    cd.setUint16(8, 0x0800, true);
    cd.setUint16(10, 0, true);
    cd.setUint16(12, 0, true);
    cd.setUint16(14, 0, true);
    cd.setUint32(16, crc, true);
    cd.setUint32(20, entry.data.length, true);
    cd.setUint32(24, entry.data.length, true);
    cd.setUint16(28, nameBytes.length, true);
    cd.setUint16(30, 0, true);
    cd.setUint16(32, 0, true);
    cd.setUint16(34, 0, true);
    cd.setUint16(36, 0, true);
    cd.setUint32(38, 0, true);
    cd.setUint32(42, offset, true);
    central.push(cd.buffer, nameBytes);
    offset += 30 + nameBytes.length + entry.data.length;
  }
  const cdSize = central.reduce((sum, part) => sum + part.byteLength, 0);
  const eocd = new DataView(new ArrayBuffer(22));
  eocd.setUint32(0, 0x06054b50, true);
  eocd.setUint16(8, entries.length, true);
  eocd.setUint16(10, entries.length, true);
  eocd.setUint32(12, cdSize, true);
  eocd.setUint32(16, offset, true);
  return new Blob([...parts, ...central, eocd.buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

function orderXlsxDrawingXml(images) {
  const pics = images.map((image, index) => {
    const id = index + 1;
    const cx = Math.round(image.width * 9525);
    const cy = Math.round(image.height * 9525);
    return `<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${image.row}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:ext cx="${cx}" cy="${cy}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${id}" name="${escapeHtml(image.label)}"/><xdr:cNvPicPr/></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId${id}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`;
  }).join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${pics}</xdr:wsDr>`;
}

/* Estilo limpio y profesional para imprimir en carta (9 dic 2026): título
   sobrio, encabezados de tabla con fondo azul oscuro y letra blanca, bordes
   finos grises, totales con fondo gris claro. Calibri 11; títulos 12–14.
   Fuentes: 0 normal 11 · 1 título 14 negrita · 2 sección 12 negrita ·
   3 encabezado 11 negrita blanca · 4 negrita 11. Rellenos: 1 azul #1F3864 ·
   2 gris claro #F2F2F2 · 3 gris #D9D9D9. Bordes: 1 fino #BFBFBF · 2 solo abajo.
   cellXfs: 0 normal · 1 título · 2 folio · 3 meta · 4 sección · 5 etiqueta de
   diseño · 6 encabezado de tabla · 7 texto (nombre, con ajuste) · 8 centrado ·
   9 etiqueta de total · 10 valor de total · 11 etiqueta de gran total ·
   12 valor de gran total. */
const ORDER_XLSX_STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="0"/><fonts count="5"><font><sz val="12"/><color theme="1"/><name val="Calibri"/><family val="2"/><scheme val="minor"/></font><font><b/><sz val="16"/><color theme="1"/><name val="Calibri"/><family val="2"/><scheme val="minor"/></font><font><b/><sz val="13"/><color theme="1"/><name val="Calibri"/><family val="2"/><scheme val="minor"/></font><font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/><scheme val="minor"/></font><font><b/><sz val="12"/><color theme="1"/><name val="Calibri"/><family val="2"/><scheme val="minor"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F3864"/><bgColor rgb="FF1F3864"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF2F2F2"/><bgColor rgb="FFF2F2F2"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9D9D9"/><bgColor rgb="FFD9D9D9"/></patternFill></fill></fills><borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFBFBFBF"/></left><right style="thin"><color rgb="FFBFBFBF"/></right><top style="thin"><color rgb="FFBFBFBF"/></top><bottom style="thin"><color rgb="FFBFBFBF"/></bottom><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FFBFBFBF"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="13"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf><xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf><xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf><xf numFmtId="0" fontId="3" fillId="1" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="4" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf><xf numFmtId="0" fontId="4" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="4" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf><xf numFmtId="0" fontId="4" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><dxfs count="0"/><tableStyles count="0" defaultTableStyle="TableStyleMedium9" defaultPivotStyle="PivotStyleMedium4"/></styleSheet>`;

/* Inyecta los estilos de celda del Excel para imprimir. SheetJS CE no escribe
   estilos, así que se reemplaza xl/styles.xml por uno propio y se agrega el
   atributo s="N" a cada celda del mapa devuelto por buildFullprintWorkbook. */
async function orderXlsxApplyPrintStyles(arrayBuffer, cellStyles = {}) {
  const entries = await orderXlsxReadEntries(arrayBuffer);
  const sheetName = "xl/worksheets/sheet1.xml";
  const sheet = entries.find((entry) => entry.name === sheetName);
  if (!sheet) return arrayBuffer;
  let sheetXml = new TextDecoder().decode(sheet.data);
  for (const [ref, style] of Object.entries(cellStyles)) {
    sheetXml = sheetXml.replace(
      new RegExp(`<c r="${ref}"(?=[\\s>])`),
      `<c r="${ref}" s="${style}"`,
    );
  }
  const bytesOf = (value) => new TextEncoder().encode(value);
  let contentTypes = new TextDecoder().decode(entries.find((entry) => entry.name === "[Content_Types].xml")?.data || new Uint8Array());
  if (!contentTypes.includes("/xl/styles.xml")) {
    contentTypes = contentTypes.replace("</Types>", `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`);
  }
  const out = entries.map((entry) => {
    if (entry.name === sheetName) return { name: entry.name, data: bytesOf(sheetXml) };
    if (entry.name === "xl/styles.xml") return { name: entry.name, data: bytesOf(ORDER_XLSX_STYLES_XML) };
    if (entry.name === "[Content_Types].xml") return { name: entry.name, data: bytesOf(contentTypes) };
    return entry;
  });
  return orderXlsxWriteZip(out).arrayBuffer();
}

async function orderXlsxInjectImages(arrayBuffer, images) {
  const entries = await orderXlsxReadEntries(arrayBuffer);
  const byName = new Map(entries.map((entry) => [entry.name, entry]));
  const textOf = (name) => new TextDecoder().decode(byName.get(name)?.data || new Uint8Array());
  const bytesOf = (value) => new TextEncoder().encode(value);
  const designSheetIndex = 1; // "Tallas" es la única hoja del libro
  const sheetName = `xl/worksheets/sheet${designSheetIndex}.xml`;
  const relsName = `xl/worksheets/_rels/sheet${designSheetIndex}.xml.rels`;
  let contentTypes = textOf("[Content_Types].xml");
  const overrides = [`<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`,
    ...images.map((_, i) => `<Override PartName="/xl/media/image${i + 1}.jpg" ContentType="image/jpeg"/>`)].join("");
  contentTypes = contentTypes.replace("</Types>", `${overrides}</Types>`);
  let sheetXml = textOf(sheetName);
  if (!sheetXml.includes("xmlns:r=")) {
    sheetXml = sheetXml.replace("<worksheet ", `<worksheet xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" `);
  }
  if (!sheetXml.includes("<drawing ")) {
    sheetXml = sheetXml.replace("</worksheet>", `<drawing r:id="rId1"/></worksheet>`);
  }
  let rels = byName.has(relsName)
    ? textOf(relsName)
    : `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>`;
  if (!rels.includes("drawing1.xml")) {
    rels = rels.replace("</Relationships>", `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>`);
  }
  const drawingRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${images.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image${i + 1}.jpg"/>`).join("")}</Relationships>`;
  const out = [];
  for (const entry of entries) {
    if (entry.name === "[Content_Types].xml") out.push({ name: entry.name, data: bytesOf(contentTypes) });
    else if (entry.name === sheetName) out.push({ name: entry.name, data: bytesOf(sheetXml) });
    else if (entry.name === relsName) out.push({ name: entry.name, data: bytesOf(rels) });
    else out.push(entry);
  }
  if (!byName.has(relsName)) out.push({ name: relsName, data: bytesOf(rels) });
  out.push({ name: "xl/drawings/drawing1.xml", data: bytesOf(orderXlsxDrawingXml(images)) });
  out.push({ name: "xl/drawings/_rels/drawing1.xml.rels", data: bytesOf(drawingRels) });
  for (let i = 0; i < images.length; i++) out.push({ name: `xl/media/image${i + 1}.jpg`, data: images[i].bytes });
  return orderXlsxWriteZip(out);
}

async function generateFullprintExcel(sale) {
  const xlsx = globalThis.XLSX;
  if (!xlsx) throw new Error("El lector de Excel no está disponible. Recarga el POS y vuelve a intentarlo.");
  const fileName = fullprintExcelFileName(sale);
  // Fotos exactamente de esta nota (Diseño 1 y Diseño 2 subidas en la nota).
  // Se preparan primero para reservar su espacio en la hoja única.
  const prepared = [];
  for (const slot of ["design-1", "design-2"]) {
    let blob = null;
    try { blob = await sharedProductionFile(`${sale.id}/${slot}`); } catch { blob = null; }
    if (!blob?.size) continue;
    const jpeg = await dataUrlToJpeg(await fileToDataUrl(blob), 420);
    const bytes = Uint8Array.from(atob(jpeg.dataUrl.split(",")[1]), (ch) => ch.charCodeAt(0));
    // Tamaño contenido para imprimir en carta: la foto se ve nítida pero no se
    // come la hoja (máx. ~3.3 pulg. de ancho × ~2 pulg. de alto en pantalla;
    // el archivo JPEG se guarda a 420 px para no perder nitidez).
    const displayScale = Math.min(1, 320 / jpeg.width, 190 / jpeg.height);
    prepared.push({ slot, label: orderDesignName(sale, slot), bytes,
      width: Math.max(1, Math.round(jpeg.width * displayScale)),
      height: Math.max(1, Math.round(jpeg.height * displayScale)) });
  }
  const { wb, anchors, cellStyles } = buildFullprintWorkbook(sale, prepared);
  let base = xlsx.write(wb, { bookType: "xlsx", type: "array" });
  base = await orderXlsxApplyPageSetup(base);
  base = await orderXlsxApplyPrintStyles(base, cellStyles);
  const images = anchors.map((anchor, index) => ({ ...prepared[index], row: anchor.row }));
  const blob = images.length
    ? await orderXlsxInjectImages(base, images)
    : new Blob([base], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  return { blob, fileName, designs: images.map((image) => image.label) };
}

/* La librería SheetJS local no escribe la configuración de página, así que
   se inyecta aquí en el XML de la hoja: carta (Letter, paperSize 1), vertical,
   márgenes estrechos de 0.4 pulg., ajuste a 1 página de ancho × 1 de alto y
   sin líneas de cuadrícula (ni en pantalla ni al imprimir). */
async function orderXlsxApplyPageSetup(arrayBuffer) {
  const entries = await orderXlsxReadEntries(arrayBuffer);
  const sheetName = "xl/worksheets/sheet1.xml";
  const sheet = entries.find((entry) => entry.name === sheetName);
  if (!sheet) return arrayBuffer;
  let sheetXml = new TextDecoder().decode(sheet.data);
  if (!sheetXml.includes("<pageSetUpPr")) {
    sheetXml = sheetXml.replace(/(<worksheet[^>]*>)/, '$1<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>');
  }
  if (!sheetXml.includes("showGridLines")) {
    sheetXml = sheetXml.replace(/<sheetView([^>]*)\/>/, '<sheetView$1 showGridLines="0"/>');
  }
  if (!sheetXml.includes("<pageSetup ")) {
    // El orden del esquema pide printOptions y pageMargins antes de pageSetup.
    const block = '<printOptions gridLines="0"/><pageMargins left="0.4" right="0.4" top="0.4" bottom="0.4" header="0.3" footer="0.3"/><pageSetup orientation="portrait" paperSize="1" fitToWidth="1" fitToHeight="1"/>';
    sheetXml = sheetXml.includes("<ignoredErrors")
      ? sheetXml.replace("<ignoredErrors", `${block}<ignoredErrors`)
      : sheetXml.replace("</worksheet>", `${block}</worksheet>`);
  }
  const out = entries.map((entry) => entry.name === sheetName
    ? { name: entry.name, data: new TextEncoder().encode(sheetXml) }
    : entry);
  return orderXlsxWriteZip(out).arrayBuffer();
}

function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function blobToBase64(blob) {
  const dataUrl = await fileToDataUrl(blob);
  return dataUrl.split(",")[1] || "";
}

async function uploadFullprintExcelToDrive(sale, blob, fileName) {
  if (!GOOGLE_DRIVE_POS_WEBHOOK_URL) return { ok: false, reason: "webhook" };
  const customer = state.customers.find((entry) => entry.id === sale.customerId);
  try {
    const response = await fetch(GOOGLE_DRIVE_POS_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action: "uploadExcel",
        customerName: sale.customerName || "",
        customerPhone: customer?.phone || sale.customerPhone || "",
        folio: sale.folio || sale.id,
        fileName,
        fileBase64: await blobToBase64(blob),
        clientFolderUrl: sale.driveClientFolderUrl || "",
        noteFolderUrl: sale.driveFolderUrl || "",
      }),
    });
    const result = await response.json().catch(() => null);
    return { ok: Boolean(result?.ok), url: result?.fileUrl || result?.excelUrl || "" };
  } catch {
    return { ok: false, reason: "conexion" };
  }
}

async function saveFullprintExcelMeta(saleId, meta) {
  await persistOrderProduction((snapshot) => {
    const sale = snapshot.sales.find((entry) => entry.id === saleId && !entry.cancelledAt && !isShowroomSale(entry));
    if (!sale) throw new Error("El pedido ya no está disponible.");
    sale.fullprintExcel = { ...(sale.fullprintExcel || {}), ...meta, updatedAt: new Date().toISOString() };
    sale.updatedAt = new Date().toISOString();
  });
}

function updateFullprintExcelStatus(sale) {
  const status = orderField("orderExcelStatus");
  if (status && sale) status.innerHTML = fullprintExcelStatusText(sale);
}

async function refreshFullprintExcel(saleId, { announce = false } = {}) {
  const sale = productionSale(saleId);
  if (!sale || orderExcelBusy || !activeUser()) return null;
  if (!orderRoster(sale).length) return null;
  orderExcelBusy = true;
  try {
    const { blob, fileName } = await generateFullprintExcel(sale);
    const upload = await uploadFullprintExcelToDrive(sale, blob, fileName);
    await saveFullprintExcelMeta(saleId, {
      fileName,
      driveStatus: upload.ok ? "saved" : "pending",
      driveUrl: upload.url || "",
    });
    const updated = productionSale(saleId);
    if (updated && orderProductionSaleId === saleId) {
      updateFullprintExcelStatus(updated);
      if (announce) {
        showOrderMessage(upload.ok ? "Excel actualizado y guardado en Drive." : "Excel actualizado. No se pudo subir a Drive; quedó listo para descargar con el botón de abajo.", !upload.ok, "orderExcelStatus");
      }
    }
    return { blob, fileName, uploaded: upload.ok };
  } catch (error) {
    if (announce) showOrderMessage(error.message, true, "orderExcelStatus");
    return null;
  } finally {
    orderExcelBusy = false;
  }
}

async function downloadFullprintExcel() {
  const sale = productionSale();
  if (!sale || orderExcelBusy || !activeUser()) return;
  orderExcelBusy = true;
  showOrderMessage("Generando Excel…", false, "orderExcelStatus");
  try {
    const { blob, fileName } = await generateFullprintExcel(sale);
    downloadBlob(blob, fileName);
    await saveFullprintExcelMeta(sale.id, { fileName, driveStatus: "pending", driveUrl: "" });
    const updated = productionSale(sale.id);
    if (updated) updateFullprintExcelStatus(updated);
    showOrderMessage("Excel descargado.", false, "orderExcelStatus");
  } catch (error) {
    showOrderMessage(error.message, true, "orderExcelStatus");
  } finally {
    orderExcelBusy = false;
  }
}

async function uploadFullprintExcelNow() {
  const sale = productionSale();
  if (!sale || orderExcelBusy || !activeUser()) return;
  await refreshFullprintExcel(sale.id, { announce: true });
}

function orderCustomerPhone(sale) {
  const customer = state.customers.find((entry) => entry.id === sale.customerId);
  return customer?.phone || sale.customerPhone || "";
}

function orderRosterText(sale) {
  const rows = fullprintRosterRows(sale);
  if (!rows.length) return "Sin lista de nombres.";
  return rows.map((row) => `· ${row.name} — ${row.size || "Sin talla"}${row.number ? ` · N.º ${row.number}` : ""}`).join("\n");
}

function orderRosterTotalsText(sale) {
  const totals = orderRosterTotals(orderRoster(sale));
  const parts = [];
  for (const { title, sizes } of orderRosterSizeGroups) {
    const counted = sizes.filter((size) => totals[size] > 0).map((size) => `${size} × ${totals[size]}`);
    if (counted.length) parts.push(`${title.replace("Totales por talla de ", "")}: ${counted.join(", ")}`);
  }
  return parts.join(" · ");
}

function clientWhatsAppText(sale) {
  const folio = saleFolio(sale, state.sales.indexOf(sale));
  const paid = Number(sale.payments?.paid) || 0;
  const balance = saleBalance(sale);
  const lines = [
    "🎨 *TIAGO · Sublimación y Publicidad*",
    "━━━━━━━━━━━━━━━━━━",
    `🧾 *TU PEDIDO · ${folio}*`,
    "",
    `¡Hola, *${sale.customerName || "Cliente"}*! 👋`,
    "Esta es la especificación completa de tu pedido:",
    "",
    ...sale.items.map((item) => {
      const variants = Object.entries(item.selections || {}).map(([name, value]) => `${name} ${value}`).join(" · ");
      return `👕 *${item.name}*${variants ? ` (${variants})` : ""} × ${item.qty} — ${money.format(item.qty * item.price)}`;
    }),
    "   📐 *Tallas y nombres:*",
    ...orderRosterText(sale).split("\n").map((line) => `   ${line}`),
    "",
    `💰 *Total:* ${money.format(sale.total || 0)}`,
    `💵 *Anticipo:* ${money.format(paid)}`,
    `🧮 *Resto al entregar:* ${money.format(balance)}`,
  ];
  if (sale.deliveryDate) lines.push(`📅 *Entrega:* ${formatDateOnly(sale.deliveryDate)}`);
  lines.push(`🎨 *Diseño:* ${orderDesignName(sale, "design-1")} · ${orderDesignName(sale, "design-2")}`);
  lines.push("━━━━━━━━━━━━━━━━━━");
  lines.push("Confirma que tu diseño se verá así y responde *SÍ, LO APRUEBO* para que producción empiece. 💛");
  lines.push("¡Gracias por tu compra!");
  return lines.join("\n");
}

function productionWhatsAppText(sale) {
  const folio = saleFolio(sale, state.sales.indexOf(sale));
  const pieces = sale.items.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
  const totalsText = orderRosterTotalsText(sale);
  const lines = [
    "🏭 *ORDEN DE PRODUCCIÓN · TIAGO*",
    "▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬",
    `🧾 Folio: *${folio}*`,
    `👕 *Piezas:* ${pieces}`,
    "",
    ...sale.items.map((item) => {
      const variants = Object.entries(item.selections || {}).map(([name, value]) => `${name} ${value}`).join(" · ");
      return `· ${item.qty} × ${item.name}${variants ? ` (${variants})` : ""}`;
    }),
    "",
    "📐 *Tallas:*",
    orderRosterText(sale),
  ];
  if (totalsText) lines.push(`Totales: ${totalsText}`);
  lines.push("");
  lines.push(`🎨 *Diseños:* ${orderDesignName(sale, "design-1")} · ${orderDesignName(sale, "design-2")}`);
  if (sale.deliveryDate) lines.push(`📅 *Entrega:* ${formatDateOnly(sale.deliveryDate)}`);
  if (sale.observations) lines.push(`📝 *Observaciones:* ${sale.observations}`);
  lines.push("▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬");
  return lines.join("\n");
}

function openWhatsAppLink(phone, text) {
  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
}

function openClientWhatsApp() {
  const sale = productionSale();
  if (!sale || !activeUser()) return;
  const phone = normalizeProductionPhone(orderCustomerPhone(sale));
  if (phone.length < 10) {
    showOrderMessage("La nota no tiene número de WhatsApp del cliente. Agrega el teléfono en Clientes.", true, "orderExcelStatus");
    return;
  }
  openWhatsAppLink(phone, clientWhatsAppText(sale));
}

function openProductionWhatsApp() {
  const sale = productionSale();
  if (!sale || !activeUser()) return;
  const contacts = productionContacts();
  if (!contacts.length) {
    showOrderMessage("Primero asigna los números de producción en Usuarios → WhatsApp de producción.", true, "orderExcelStatus");
    return;
  }
  const text = productionWhatsAppText(sale);
  if (contacts.length === 1) {
    openWhatsAppLink(contacts[0].phone, text);
    return;
  }
  const chooser = orderField("orderProductionContacts");
  chooser.innerHTML = `<p>Enviar la orden de producción a:</p>${contacts.map((contact) => `<button type="button" class="small-button" data-whatsapp-production-contact="https://wa.me/${encodeURIComponent(contact.phone)}?text=${encodeURIComponent(text)}">${escapeHtml(contact.name)} · ${escapeHtml(contact.phone)}</button>`).join("")}`;
  chooser.classList.remove("hidden");
  chooser.scrollIntoView({ block: "nearest" });
}

function printOrderProduction() {
  if (!productionSale() || orderProductionBusy) return;
  const css = document.createElement("style");
  css.textContent = "@media print { @page { size: letter portrait; margin: 12mm; } }";
  document.head.append(css);
  document.body.classList.add("printing-order-production");
  const cleanup = () => {
    document.body.classList.remove("printing-order-production");
    css.remove();
  };
  window.addEventListener("afterprint", cleanup, { once: true });
  try {
    window.print();
  } catch (error) {
    window.removeEventListener("afterprint", cleanup);
    cleanup();
  }
}

function bindOrderProduction() {
  const form = orderField("orderAdditionForm");
  const modal = orderField("orderProductionModal");
  const deliveryDialog = orderField("orderDeliveryDialog");
  const designDialog = orderField("orderDesignDialog");
  for (const scope of [els.pendingOrderList, orderField("orderProductionSheet")]) {
    const openEditor = (event) => {
      const deliveryTrigger = event.target.closest("[data-edit-order-delivery]");
      if (deliveryTrigger) editOrderDelivery(deliveryTrigger, scope);
      const designTrigger = event.target.closest("[data-edit-order-design]");
      if (designTrigger) editOrderDesign(designTrigger);
    };
    scope.addEventListener("dblclick", openEditor);
    scope.addEventListener("click", (event) => {
      if (event.detail === 0 || event.pointerType === "touch") openEditor(event);
    });
  }
  orderField("orderDeliveryForm").addEventListener("submit", saveOrderDelivery);
  orderField("cancelOrderDelivery").addEventListener("click", () => deliveryDialog.close());
  orderField("orderDesignForm").addEventListener("submit", saveOrderDesign);
  orderField("cancelOrderDesign").addEventListener("click", () => designDialog.close());
  for (const dialog of [deliveryDialog, designDialog]) {
    dialog.addEventListener("cancel", (event) => {
      if (orderProductionBusy) event.preventDefault();
    });
  }
  designDialog.addEventListener("close", () => {
    orderDesignEdit?.trigger.focus();
    orderDesignEdit = null;
  });
  deliveryDialog.addEventListener("close", () => {
    const edit = orderDeliveryEdit;
    orderDeliveryEdit = null;
    if (edit) {
      [...edit.scope.querySelectorAll("[data-edit-order-delivery]")]
        .find((trigger) => trigger.dataset.editOrderDelivery === edit.saleId)?.focus();
    }
  });
  orderField("pendingOrderSearch").addEventListener("input", renderPendingOrders);
  orderField("closeOrderProduction").addEventListener("click", () => closeOrderProduction());
  orderField("openOrderTicket").addEventListener("click", () => {
    const sale = productionSale();
    if (!sale || !closeOrderProduction({ restoreFocus: false })) return;
    orderTicketReturn = sale.id;
    openReceiptModal(sale);
  });
  orderField("printOrderProduction").addEventListener("click", printOrderProduction);
  orderField("showOrderAddition").addEventListener("click", () => {
    showOrderMessage("");
    toggleProductionAddition(true);
  });
  orderField("cancelOrderAddition").addEventListener("click", () => {
    if (orderProductionBusy) return;
    toggleProductionAddition(false);
    showOrderMessage("");
    orderField("showOrderAddition").focus();
  });
  form.elements.product.addEventListener("change", () => {
    renderProductionVariants();
    applyProductionPrice();
  });
  form.elements.quantity.addEventListener("input", applyProductionPrice);
  form.elements.price.addEventListener("input", updateProductionTotals);
  form.addEventListener("submit", submitProductionAddition);
  const sheet = orderField("orderProductionSheet");
  sheet.addEventListener("input", (event) => {
    if (event.target.id === "orderRosterText") scheduleSaveOrderRosterText();
  });
  sheet.addEventListener("focusout", (event) => {
    if (event.target.id === "orderRosterText") saveOrderRosterText();
  });
  sheet.addEventListener("click", (event) => {
    if (event.target.closest("#saveOrderRosterText")) return saveOrderRosterText({ announce: true });
    if (event.target.closest("#downloadFullprintExcel")) return downloadFullprintExcel();
    if (event.target.closest("#uploadFullprintExcel")) return uploadFullprintExcelNow();
    if (event.target.closest("#whatsappOrderClient")) return openClientWhatsApp();
    if (event.target.closest("#whatsappOrderProduction")) return openProductionWhatsApp();
    const contactButton = event.target.closest("[data-whatsapp-production-contact]");
    if (contactButton) {
      window.open(contactButton.dataset.whatsappProductionContact, "_blank", "noopener");
      return;
    }
    if (event.target.closest("#chooseOrderRoster") && !orderProductionBusy && activeUser()) {
      orderField("orderRosterFile").click();
    }
  });
  sheet.addEventListener("change", (event) => {
    if (event.target.id === "orderRosterFile") importOrderRoster(event.target);
    if (event.target.matches("[data-order-file]")) replaceProductionFile(event.target);
    if (event.target.matches("[data-order-progress]")) changeProductionProgress(event.target);
  });
  modal.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !orderProductionBusy) closeOrderProduction();
    if (event.key !== "Tab") return;
    const controls = [...modal.querySelectorAll("button,input,select,a[href]")].filter((element) => !element.disabled && element.getClientRects().length);
    const first = controls[0];
    const last = controls.at(-1);
    if ((!event.shiftKey && document.activeElement === last) || (event.shiftKey && document.activeElement === first)) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  });
  els.logoutButton.addEventListener("click", () => {
    if (!closeOrderProduction({ restoreFocus: false })) {
      releaseOrderFileUrls();
      orderProductionSaleId = "";
      modal.classList.add("hidden");
    }
  });
}
