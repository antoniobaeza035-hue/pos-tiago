"use strict";

const orderRosterSizeGroups = [
  { id: "orderAdultSizeHeading", title: "Totales por talla de adulto", sizes: ["S", "M", "L", "XL", "XXL"] },
  { id: "orderChildSizeHeading", title: "Totales por talla de niño", sizes: ["2", "4", "6", "8", "10", "12"] },
];
const orderRosterSizes = orderRosterSizeGroups.flatMap(({ sizes }) => sizes);
const orderRosterColumns = [
  { key: "name", title: "Nombre", aliases: ["nombre"] },
  { key: "number", title: "Número", aliases: ["numero", "num", "no"] },
  { key: "size", title: "Talla", aliases: ["talla"] },
  { key: "notes", title: "Obs.", aliases: ["obs", "observacion", "observaciones"] },
];

function orderRoster(sale) {
  return Array.isArray(sale?.orderRoster) ? sale.orderRoster : [];
}

function orderRosterTotals(rows) {
  const totals = Object.fromEntries(orderRosterSizes.map((size) => [size, 0]));
  for (const row of rows) {
    if (Object.hasOwn(totals, row.size)) totals[row.size] += 1;
  }
  return totals;
}

/* ===== Lista del pedido en texto libre (agregado 9 dic 2026) =====
   El cajón de la lista es un área de texto: una línea por jugador, con
   nombre, número y talla en cualquier orden y con cualquier separador
   ("Luis Grande 7 XL", "10 Juan Prueba M", "Ana Niña 8",
   "M - Juan Prueba - 10"). Cada línea se interpreta a la misma estructura
   de roster (nombre, número, talla, obs.) que usa el Excel importado.
   Sin talla reconocible la línea NO se pierde: queda como "sin talla". */

const orderRosterTextLabels = new Set(["talla", "numero", "num", "no", "n", "nombre"]);

function orderRosterTextCleanToken(token) {
  return token.replace(/^[("'`#\-–—]+|[)"'`.#\-–—]+$/g, "");
}

function parseOrderRosterLine(rawLine) {
  const raw = String(rawLine || "").trim();
  if (!raw) return null;
  let notes = "";
  let line = raw;
  const noteMatch = raw.match(/\(([^()]*)\)\s*$/);
  if (noteMatch) {
    notes = noteMatch[1].trim().slice(0, 160);
    line = raw.slice(0, noteMatch.index).trim();
  }
  const tokens = line
    .split(/[\s,;|/\\]+/)
    .map(orderRosterTextCleanToken)
    .filter((token) => token && !/^[-–—]+$/.test(token));
  const cleanLabel = (token) => token.toLowerCase().replace(/[.\u00ba]/g, "");
  const isLetterSize = (token) => ["S", "M", "L", "XL", "XXL"].includes(token.toUpperCase());
  const isDigit = (token) => /^\d{1,3}$/.test(token);
  let size = "";
  let number = "";
  const nameTokens = [...tokens];
  const letterSizeIndex = nameTokens.findIndex(isLetterSize);
  if (letterSizeIndex >= 0) {
    size = nameTokens[letterSizeIndex].toUpperCase();
    nameTokens.splice(letterSizeIndex, 1);
    const numberIndex = nameTokens.findIndex(isDigit);
    if (numberIndex >= 0) {
      number = nameTokens[numberIndex];
      nameTokens.splice(numberIndex, 1);
    }
  } else {
    const digits = nameTokens
      .map((token, index) => ({ token, index }))
      .filter(({ token }) => isDigit(token));
    const kidSizes = digits.filter(({ token }) => orderChildSizes.includes(token));
    if (kidSizes.length) {
      const sizeToken = kidSizes[kidSizes.length - 1];
      size = sizeToken.token;
      nameTokens.splice(sizeToken.index, 1);
      const numberIndex = nameTokens.findIndex(isDigit);
      if (numberIndex >= 0) {
        number = nameTokens[numberIndex];
        nameTokens.splice(numberIndex, 1);
      }
    }
  }
  // Las palabras de etiqueta ("talla", "N.º", "número"...) solo se quitan
  // del nombre cuando sí se encontró talla o número; si no, la línea se
  // conserva tal cual como "sin talla" (ej. "Solo Nombre Sin Talla").
  let name = nameTokens.join(" ");
  if (size || number) {
    const withoutLabels = nameTokens.filter((token) => !orderRosterTextLabels.has(cleanLabel(token)));
    if (withoutLabels.length) name = withoutLabels.join(" ");
  }
  name = name.replace(/\s+/g, " ").trim().slice(0, 160);
  if (!name) {
    // Sin nombre reconocible: la línea no se pierde, queda como "sin talla".
    return { name: raw.slice(0, 160), number: "", size: "", notes };
  }
  return { name, number, size, notes };
}

function parseOrderRosterText(text) {
  const rows = [];
  for (const line of String(text || "").split(/\r?\n/)) {
    if (!line.trim() || rows.length >= 500) continue;
    rows.push(parseOrderRosterLine(line));
  }
  return rows;
}

function orderRosterTextFromRows(rows) {
  return rows.map((row) => {
    const parts = [row.name];
    if (row.number) parts.push(row.number);
    if (row.size) parts.push(row.size);
    let line = parts.join(" ");
    if (row.notes) line += ` (${row.notes})`;
    return line;
  }).join("\n");
}

function orderRosterHeader(value) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\.$/, "");
}

function orderRosterFromSheet(sheet, xlsx) {
  if (!sheet?.["!ref"]) throw new Error("La primera hoja del Excel está vacía.");
  const range = xlsx.utils.decode_range(sheet["!ref"]);
  if (range.e.r - range.s.r > 1000 || range.e.c - range.s.c > 63) {
    throw new Error("Usa una hoja con las cuatro columnas de la lista y hasta 500 filas con datos.");
  }
  const values = xlsx.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: "", blankrows: true });
  const nonempty = values.flatMap((row, index) => {
    const cells = Array.from(row, (value) => String(value ?? "").trim());
    return cells.some(Boolean) ? [{ cells, line: range.s.r + index + 1 }] : [];
  });
  if (!nonempty.length) throw new Error("La primera hoja del Excel está vacía.");
  const [{ cells: heading }, ...entries] = nonempty;
  const headers = heading.map(orderRosterHeader);
  const positions = orderRosterColumns.map(({ aliases }) => headers.findIndex((header) => aliases.includes(header)));
  if (positions.includes(-1) || headers.filter(Boolean).length !== orderRosterColumns.length) {
    throw new Error("La primera fila con datos debe tener Nombre, Número, Talla y Obs.");
  }
  if (!entries.length) throw new Error("Agrega al menos una persona debajo de los encabezados.");
  if (entries.length > 500) throw new Error("El Excel admite hasta 500 filas con datos por pedido.");

  const sizeColumn = range.s.c + positions[orderRosterColumns.findIndex(({ key }) => key === "size")];
  return entries.map(({ cells, line }) => {
    const row = Object.fromEntries(orderRosterColumns.map(({ key }, index) => [key, cells[positions[index]] || ""]));
    for (const [index, value] of cells.entries()) {
      if (value && !positions.includes(index)) throw new Error(`La fila ${line} tiene datos fuera de las cuatro columnas.`);
    }
    const sizeCell = sheet[xlsx.utils.encode_cell({ r: line - 1, c: sizeColumn })];
    row.size = sizeCell?.t === "n" ? String(sizeCell.v) : row.size.toUpperCase();
    if (!row.name) throw new Error(`Escribe un nombre en la fila ${line}.`);
    if (!orderRosterSizes.includes(row.size)) {
      const [adult, child] = orderRosterSizeGroups;
      throw new Error(`Revisa la talla de la fila ${line}. Adulto: ${adult.sizes.join(", ")}. Niño: ${child.sizes.join(", ")}.`);
    }
    if (Object.values(row).some((value) => value.length > 160)) throw new Error(`Revisa la fila ${line}. Cada celda admite hasta 160 caracteres.`);
    return row;
  });
}

async function readOrderRoster(file) {
  if (!/\.xlsx?$/i.test(file.name)) throw new Error("Selecciona un archivo Excel .xlsx o .xls.");
  if (!file.size || file.size > 2 * 1024 * 1024) throw new Error("El Excel debe pesar como máximo 2 MB.");
  const xlsx = globalThis.XLSX;
  if (!xlsx) throw new Error("El lector de Excel no está disponible. Recarga el POS y vuelve a intentarlo.");
  let workbook;
  try {
    workbook = xlsx.read(await file.arrayBuffer(), { sheets: 0, cellFormula: false, cellHTML: false, nodim: true });
  } catch {
    throw new Error("No se pudo leer el Excel. Revisa que el archivo abra y que esté sin contraseña.");
  }
  return orderRosterFromSheet(workbook.Sheets[workbook.SheetNames[0]], xlsx);
}

function orderRosterContent(sale) {
  const text = orderRosterTextFromRows(orderRoster(sale));
  return `
    <label class="order-roster-label" for="orderRosterText">Escribe o pega una línea por jugador: nombre, número y talla en cualquier orden. También puedes subir el Excel de la lista.</label>
    <textarea id="orderRosterText" class="order-roster-text" rows="6"
      placeholder="Ejemplos:&#10;Luis Grande 7 XL&#10;10 Juan Prueba M&#10;Ana Niña 8"
      aria-label="Lista del pedido">${escapeHtml(text)}</textarea>
    <div class="order-roster-actions">
      <button id="saveOrderRosterText" type="button" class="secondary-button order-screen-only">Guardar lista</button>
    </div>`;
}

function setOrderRoster(snapshot, saleId, previousRows, rows) {
  const sale = snapshot.sales.find((entry) => entry.id === saleId && !entry.cancelledAt && !isShowroomSale(entry));
  if (!sale) throw new Error("El pedido ya no está disponible.");
  if (!posEqual(orderRoster(sale), previousRows)) throw new Error("La lista cambió. Vuelve a abrir la ficha para revisarla.");
  sale.orderRoster = rows;
}

async function importOrderRoster(input) {
  const file = input.files[0];
  input.value = "";
  const sale = productionSale();
  const user = activeUser();
  if (!file || !sale || !user || orderProductionBusy) return;
  const button = orderField("chooseOrderRoster");
  // Si había texto sin guardar en el cajón, se guarda primero para que la
  // importación compare contra la lista actual y no choque con ese guardado.
  await saveOrderRosterText();
  const previousRows = orderRoster(productionSale() || sale);
  orderProductionBusy = true;
  button.disabled = true;
  showOrderMessage("Leyendo Excel…", false, "orderRosterStatus");
  try {
    const rows = await readOrderRoster(file);
    if (posEqual(previousRows, rows)) {
      showOrderMessage("La lista coincide con la que ya está guardada.", false, "orderRosterStatus");
      return;
    }
    if (previousRows.length && !await confirmAction({
      action: "Reemplazar",
      title: "Reemplazar lista del pedido",
      message: `La lista de ${previousRows.length} piezas se reemplazará por las ${rows.length} piezas del Excel.`,
    })) {
      showOrderMessage("", false, "orderRosterStatus");
      return;
    }
    await persistOrderProduction((snapshot) => {
      if (activeUser()?.id !== user.id || orderProductionSaleId !== sale.id) {
        throw new Error("La sesión o el pedido cambió durante la carga.");
      }
      setOrderRoster(snapshot, sale.id, previousRows, rows);
    });
    orderField("orderRosterContent").innerHTML = orderRosterContent(productionSale());
    const fullprintBox = orderField("orderFullprintBox");
    if (fullprintBox) fullprintBox.innerHTML = fullprintBoxContent(productionSale());
    showOrderMessage(supabaseRemoteEnabled()
      ? "Lista guardada en esta caja. Consulta el indicador de sincronización."
      : "Lista guardada.", false, "orderRosterStatus");
    await refreshFullprintExcel(sale.id, { announce: true });
  } catch (error) {
    showOrderMessage(error.message, true, "orderRosterStatus");
  } finally {
    orderProductionBusy = false;
    button.disabled = false;
    if (orderProductionSaleId === sale.id) button.focus();
  }
}

let orderRosterTextTimer = null;
let orderRosterTextSaveQueue = Promise.resolve();

function saveOrderRosterText({ announce = false } = {}) {
  // Los guardados se encolan: cada uno lee la lista guardada en el momento
  // de ejecutarse, así un guardado no choca con otro en curso ("La lista
  // cambió") cuando se escribe y se pulsa "Guardar lista" a la vez.
  const run = async () => {
    const textarea = orderField("orderRosterText");
    const sale = productionSale();
    if (!textarea || !sale || !activeUser()) return false;
    const rows = parseOrderRosterText(textarea.value);
    const previousRows = orderRoster(sale);
    if (posEqual(previousRows, rows)) return false;
    try {
      await persistOrderProduction((snapshot) => {
        if (orderProductionSaleId !== sale.id) throw new Error("La ficha cambió.");
        setOrderRoster(snapshot, sale.id, previousRows, rows);
      });
    } catch (error) {
      showOrderMessage(error.message, true, "orderRosterStatus");
      return false;
    }
    const updated = productionSale(sale.id);
    const fullprintBox = orderField("orderFullprintBox");
    if (fullprintBox && updated) fullprintBox.innerHTML = fullprintBoxContent(updated);
    if (announce) showOrderMessage("Lista guardada.", false, "orderRosterStatus");
    await refreshFullprintExcel(sale.id, { announce: true });
    return true;
  };
  const queued = orderRosterTextSaveQueue.then(run, run);
  orderRosterTextSaveQueue = queued.catch(() => {});
  return queued;
}

function scheduleSaveOrderRosterText() {
  clearTimeout(orderRosterTextTimer);
  orderRosterTextTimer = setTimeout(() => { saveOrderRosterText(); }, 800);
}
