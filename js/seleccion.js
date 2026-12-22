/**
 * BAZARIX — seleccion.js
 * Plano: selección de varias mesas y asignación de los expositores de una categoría.
 * Solo usa mesas con lugar libre: nunca mueve ni reemplaza a quien ya está asignado.
 * Cargar después de canvas_helpers.js, evento_dia.js y export_excel.js; antes de init.js.
 */
(() => {
  const sel = { ids: new Set(), caja: null, oculto: false, drag: null, multiple: false };
  const CAMPOS = ["exhibitorId", "exhibitorId2", "shared", "color", "attended", "absent", "attended2", "absent2"];
  const SUMMARY_ALL = "all";
  const SUMMARY_UNCATEGORIZED = "__uncategorized__";
  const $ = (id) => document.getElementById(id);
  const bloqueado = () => document.body.classList.contains("deny-plano");
  const elegidas = () => getActiveTables().filter((t) => sel.ids.has(t.id));
  let categoryPickerReturnFocus = null;
  let categoryPickerSelectId = "sel-categoria";
  let categoryPickerButtonId = "sel-categoria-picker";
  let assignmentSummaryReturnFocus = null;
  const normalizeCategorySearch = (value) => String(value || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();

  // ── Plan de asignación (no modifica nada) ──
  function pendientesDe(bz, catId, dia) {
    return bz.expositores
      .filter((e) => e.categoria === catId && !e.banned && expositorParticipaEnDia(e, dia, bz))
      .map((exp) => ({ exp, faltan: getExpositorRequestedTableCount(exp) -
        getExpositorTableIds(exp, bz).filter((id) => tableDiaId({ id }, bz) === dia).length }))
      .filter((p) => p.faltan > 0)
      .sort((a, b) => a.exp.negocio.localeCompare(b.exp.negocio, "es"));
  }

  function renderAssignmentSummaryCategoryOptions() {
    const select = $("assignment-summary-category");
    const previous = select.value || SUMMARY_ALL;
    const categories = getCategoriasPrincipales();
    const categoryIds = new Set(categories.map((category) => String(category.id)));
    const bz = getActiveBazaar();
    const hasUncategorized = (bz?.expositores || []).some((exp) => !exp.categoria || !categoryIds.has(String(exp.categoria)));
    select.innerHTML = `<option value="${SUMMARY_ALL}">Todas las categorías</option>` +
      categories.map((category) => `<option value="${escapeHTML(category.id)}">${escapeHTML(`${category.emoji || "📦"} ${category.nombre}`)}</option>`).join("") +
      (hasUncategorized ? `<option value="${SUMMARY_UNCATEGORIZED}">Sin categoría</option>` : "");
    const isValid = previous === SUMMARY_ALL || previous === SUMMARY_UNCATEGORIZED && hasUncategorized
      || categories.some((category) => String(category.id) === previous);
    select.value = isValid ? previous : SUMMARY_ALL;
  }

  function renderAssignmentSummary() {
    const bz = getActiveBazaar();
    const filter = $("assignment-summary-category").value || SUMMARY_ALL;
    const categories = getCategoriasPrincipales();
    const categoryById = new Map(categories.map((category) => [String(category.id), category]));
    const subtitle = $("category-assignment-summary-subtitle");
    const totals = $("category-assignment-summary-totals");
    const list = $("category-assignment-summary-list");
    if (!bz) {
      subtitle.textContent = "No hay un bazar activo para consultar.";
      totals.replaceChildren();
      list.innerHTML = '<p class="table-owner-picker-empty">Abre un bazar para ver el resumen de asignaciones.</p>';
      return;
    }

    const selectedCategory = categoryById.get(filter);
    subtitle.textContent = filter === SUMMARY_ALL ? "Todas las categorías · Día seleccionado"
      : filter === SUMMARY_UNCATEGORIZED ? "Sin categoría · Día seleccionado"
      : `${selectedCategory?.emoji || "📦"} ${selectedCategory?.nombre || "Categoría"} · Día seleccionado`;
    const dia = floorDiaId(getActiveFloor(bz), bz);
    const tableNames = new Map(allTablesOf(bz).map((table) => [table.id, table.name || table.id]));
    const expositores = (bz.expositores || [])
      .filter((exp) => !exp.banned && expositorParticipaEnDia(exp, dia, bz))
      .filter((exp) => filter === SUMMARY_ALL
        || filter === SUMMARY_UNCATEGORIZED && (!exp.categoria || !categoryById.has(String(exp.categoria)))
        || String(exp.categoria) === filter);
    const rows = expositores
      .map((exp) => {
        const ids = getExpositorTableIds(exp, bz).filter((id) => tableDiaId({ id }, bz) === dia);
        const assigned = ids.length;
        const requested = getExpositorRequestedTableCount(exp);
        return {
          name: exp.negocio || exp.nombre || "Expositor",
          category: categoryById.get(String(exp.categoria))?.nombre || "Sin categoría",
          requested,
          assigned,
          missing: Math.max(0, requested - assigned),
          excess: Math.max(0, assigned - requested),
          tables: ids.map((id) => tableNames.get(id) || id)
        };
      })
      .sort((a, b) => a.category.localeCompare(b.category, "es") || a.name.localeCompare(b.name, "es"));
    const requested = rows.reduce((sum, row) => sum + row.requested, 0);
    const assigned = rows.reduce((sum, row) => sum + row.assigned, 0);
    const missing = rows.reduce((sum, row) => sum + row.missing, 0);
    totals.innerHTML = `
      <div class="category-assignment-summary-stat"><span>Expositores</span><strong>${rows.length}</strong></div>
      <div class="category-assignment-summary-stat"><span>Espacios asignados</span><strong>${assigned} / ${requested}</strong></div>
      <div class="category-assignment-summary-stat"><span>Espacios pendientes</span><strong>${missing}</strong></div>`;

    if (!rows.length) {
      list.innerHTML = '<p class="table-owner-picker-empty">No hay expositores activos de esta categoría para el día seleccionado.</p>';
      return;
    }
    list.innerHTML = rows.map((row) => {
      const state = row.missing ? `Faltan ${row.missing}` : row.excess ? `Exceso ${row.excess}` : "Completo";
      const stateClass = row.missing ? "is-pending" : row.excess ? "is-over" : "is-complete";
      const assignedTables = row.tables.length ? `Asignadas: ${row.tables.join(", ")}` : "Sin mesas asignadas";
      return `<article class="category-assignment-summary-row" role="listitem">
        <div class="category-assignment-summary-details">
          <strong>${escapeHTML(row.name)}</strong>
          <span class="category-assignment-summary-category">${escapeHTML(row.category)}</span>
          <span>${escapeHTML(assignedTables)}</span>
        </div>
        <div class="category-assignment-summary-status">
          <span>${row.assigned} / ${row.requested} espacios</span>
          <strong class="${stateClass}">${state}</strong>
        </div>
      </article>`;
    }).join("");
  }

  function openAssignmentSummary() {
    const modal = $("modal-category-assignment-summary");
    const button = $("sel-resumen");
    if (!modal || !button) return;
    assignmentSummaryReturnFocus = button;
    button.setAttribute("aria-expanded", "true");
    renderAssignmentSummaryCategoryOptions();
    renderAssignmentSummary();
    modal.classList.add("open");
    window.setTimeout(() => $("category-assignment-summary-close")?.focus(), 0);
  }

  function closeAssignmentSummary() {
    const modal = $("modal-category-assignment-summary");
    if (!modal?.classList.contains("open")) return;
    modal.classList.remove("open");
    $("sel-resumen")?.setAttribute("aria-expanded", "false");
    assignmentSummaryReturnFocus?.focus();
    assignmentSummaryReturnFocus = null;
  }

  /** Orden de lectura: por filas, de izquierda a derecha. */
  function ordenar(mesas) {
    let fila = 0, base = null;
    const filas = new Map();
    [...mesas].sort((a, b) => a.y - b.y).forEach((t) => {
      if (base === null || t.y - base > Math.max(12, t.h * 0.45)) { fila++; base = t.y; }
      filas.set(t, fila);
    });
    return [...mesas].sort((a, b) => filas.get(a) - filas.get(b) || a.x - b.x);
  }

  function planear(bz, mesas, catId, dia) {
    const libres = ordenar(mesas).map((t) => ({ id: t.id, shared: t.shared, duenos: tableOwnerIds(t) }));
    const cambios = [], sinMesa = [];
    pendientesDe(bz, catId, dia).forEach(({ exp, faltan }) => {
      const media = exp.mesaTipo === "media";
      const nuevas = [];
      while (nuevas.length < faltan) {
        const m = (media && libres.find((x) => x.shared && x.duenos.length === 1 && x.duenos[0] !== exp.id))
          || libres.find((x) => !x.duenos.length);
        if (!m) break;
        m.duenos.push(exp.id);
        m.shared = media;
        nuevas.push(m.id);
      }
      if (nuevas.length) cambios.push({ exp, nuevas });
      if (nuevas.length < faltan) sinMesa.push(exp);
    });
    return { cambios, sinMesa };
  }

  // ── Acciones ──
  async function asignar() {
    const bz = getActiveBazaar();
    const catId = $("sel-categoria").value;
    if (!bz || bloqueado()) return;
    if (!elegidas().length) return showToast("Primero selecciona mesas (Shift + clic o arrastra)", "error");
    if (!catId) return showToast("Elige una categoría", "error");
    const calcular = () => planear(bz, elegidas(), catId, floorDiaId(getActiveFloor(bz), bz));
    let plan = calcular();
    if (!plan.cambios.length) return showToast("No hay mesas libres en tu selección", "error");
    const faltan = plan.sinMesa.length ? `\n\nSin mesa completa: ${plan.sinMesa.map((e) => e.negocio).join(", ")}.` : "";
    if (!await appConfirm(`Se asignarán ${plan.cambios.length} expositor(es):\n${plan.cambios.map((c) => c.exp.negocio).join(", ")}.${faltan}`,
      "Asignar categoría", "Asignar")) return;

    plan = calcular();   // por si algo cambió mientras confirmabas
    const ids = new Set(plan.cambios.flatMap((c) => c.nuevas));
    const items = allTablesOf(bz).filter((t) => ids.has(t.id))
      .map((t) => ({ id: t.id, antes: Object.fromEntries(CAMPOS.map((k) => [k, t[k]])) }));
    plan.cambios.forEach(({ exp, nuevas }) =>
      applyExpositorTableAssignments(bz, exp, [...getExpositorTableIds(exp, bz), ...nuevas]));
    items.forEach((it) => {
      const t = allTablesOf(bz).find((x) => x.id === it.id);
      it.despues = [t.exhibitorId || "", t.exhibitorId2 || ""].join("|");
    });
    if (!saveState()) { restaurar(bz, items); return renderAll(); }

    // La bitácora solo si tu rol puede editar expositores (si no, el servidor la rechazaría)
    if (!document.body.classList.contains("deny-exp")) {
      plan.cambios.forEach(({ exp }) => registrarHistorial(exp.id, "Mesa asignada por categoría", bz));
      saveState();
    }
    sel.ids.clear();
    renderAll();
    bazaarCanvas.render();
    showToast(`✅ ${plan.cambios.length} expositor(es) asignados`);
  }

  function restaurar(bz, items) {
    let n = 0;
    items.forEach((it) => {
      const t = allTablesOf(bz).find((x) => x.id === it.id);
      // Si alguien cambió la mesa después, se respeta ese cambio
      if (!t || [t.exhibitorId || "", t.exhibitorId2 || ""].join("|") !== it.despues) return;
      Object.assign(t, it.antes);
      n++;
    });
    syncAllTableAssignments(bz);
    return n;
  }

  // ── Barra ──
  function actualizar() {
    const grupo = $("grupo-asignar"), bz = getActiveBazaar();
    if (!grupo || !bz) return;
    grupo.hidden = bloqueado();
    const select = $("sel-categoria"), previa = select.value;
    const dia = floorDiaId(getActiveFloor(bz), bz);
    select.innerHTML = `<option value="">Categoría…</option>` + getCategoriasPrincipales()
      .map((c) => ({ c, n: pendientesDe(bz, c.id, dia).length }))
      .map(({ c, n }) => `<option value="${escapeHTML(c.id)}">${escapeHTML(`${c.emoji || "📦"} ${c.nombre}`)} (${n} por asignar)</option>`)
      .join("");
    select.value = previa;
    if (select.selectedIndex < 0) select.value = "";
    updateCategoryPickerLabel();
    if ($("modal-category-assignment-summary").classList.contains("open")) renderAssignmentSummary();
  }

  function updateCategoryPickerLabel(selectId = "sel-categoria", buttonId = "sel-categoria-picker") {
    const select = $(selectId);
    const button = $(buttonId);
    const label = button?.querySelector(".table-owner-picker-value");
    if (!select || !label) return;
    const category = getCategoriasPrincipales().find((c) => c.id === select.value);
    label.textContent = category ? `${category.emoji || "📦"} ${category.nombre}`
      : selectId === "exp-categoria" ? "Sin categoría" : "Categoría...";
  }

  function openCategoryPicker(selectId = "sel-categoria", buttonId = "sel-categoria-picker") {
    const modal = $("modal-category-picker");
    const button = $(buttonId);
    if (!modal || !button || !$(selectId)) return;
    categoryPickerSelectId = selectId;
    categoryPickerButtonId = buttonId;
    categoryPickerReturnFocus = button;
    button.setAttribute("aria-expanded", "true");
    $("category-picker-subtitle").textContent = selectId === "exp-categoria"
      ? "Elige una categoría para el expositor o déjalo sin categoría."
      : "Busca y elige una categoría real del catálogo.";
    $("category-picker-search").value = "";
    renderCategoryPickerOptions();
    modal.classList.add("open");
    window.setTimeout(() => $("category-picker-search")?.focus(), 0);
  }

  function closeCategoryPicker() {
    const modal = $("modal-category-picker");
    if (!modal?.classList.contains("open")) return;
    modal.classList.remove("open");
    $(categoryPickerButtonId)?.setAttribute("aria-expanded", "false");
    categoryPickerReturnFocus?.focus();
    categoryPickerReturnFocus = null;
    categoryPickerSelectId = "sel-categoria";
    categoryPickerButtonId = "sel-categoria-picker";
  }

  function renderCategoryPickerOptions() {
    const bz = getActiveBazaar();
    const select = $(categoryPickerSelectId);
    const list = $("category-picker-list");
    if (!bz || !select || !list) return;
    const search = normalizeCategorySearch($("category-picker-search").value.trim());
    const dia = floorDiaId(getActiveFloor(bz), bz);
    const isAssignmentPicker = categoryPickerSelectId === "sel-categoria";
    const categories = getCategoriasPrincipales()
      .map((category) => ({ category, pending: isAssignmentPicker ? pendientesDe(bz, category.id, dia).length : null }));
    if (!isAssignmentPicker) categories.unshift({
      category: { id: "", nombre: "Sin categoría", emoji: "📦", color: "" },
      pending: null
    });
    const filteredCategories = categories
      .filter(({ category }) => !search || normalizeCategorySearch(`${category.nombre} ${category.emoji || ""}`).includes(search));
    list.replaceChildren();

    filteredCategories.forEach(({ category, pending }) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "table-owner-picker-option";
      button.setAttribute("role", "option");
      button.setAttribute("aria-selected", String(select.value === category.id));
      button.addEventListener("click", () => {
        select.value = category.id;
        updateCategoryPickerLabel(categoryPickerSelectId, categoryPickerButtonId);
        if (typeof Event === "function" && select.dispatchEvent) {
          select.dispatchEvent(new Event("change", { bubbles: true }));
        }
        closeCategoryPicker();
      });

      const color = document.createElement("span");
      color.className = "table-owner-picker-color";
      color.style.backgroundColor = /^#[0-9a-f]{6}$/i.test(String(category.color || "")) ? category.color : "#94a3b8";
      const details = document.createElement("span");
      details.className = "table-owner-picker-details";
      const primary = document.createElement("strong");
      primary.className = "table-owner-picker-business";
      primary.textContent = `${category.emoji || "📦"} ${category.nombre}`;
      const person = document.createElement("span");
      person.className = "table-owner-picker-person";
      person.textContent = pending === null
        ? category.id ? "Categoría del expositor" : "No asignar categoría"
        : `${pending} por asignar`;
      details.append(primary, person);
      button.append(details, color);
      list.append(button);
    });

    if (!filteredCategories.length) {
      const empty = document.createElement("p");
      empty.className = "table-owner-picker-empty";
      empty.textContent = "No se encontraron categorías.";
      list.append(empty);
    }
  }
  const refrescar = () => { bazaarCanvas.render(); actualizar(); };
  const limpiar = () => { sel.ids.clear(); sel.caja = null; refrescar(); };

  // ── Plano: clic, arrastre y dibujo ──
  const base = {};
  ["handleMouseDown", "handleMouseMove", "handleMouseUp", "handleDoubleClick", "render"]
    .forEach((n) => { base[n] = bazaarCanvas[n].bind(bazaarCanvas); });
  const seleccionando = (e) => bazaarCanvas.mode === "select" && !bloqueado() && (sel.multiple || e.shiftKey);

  function actualizarBotonSeleccionMultiple() {
    const button = $("btn-select-multiple");
    if (!button) return;
    button.classList.toggle("active", sel.multiple);
    button.setAttribute("aria-pressed", String(sel.multiple));
  }

  function toggleMultiTableSelection() {
    if (bloqueado()) return;
    if (bazaarCanvas.mode !== "select") bazaarCanvas.setMode("select");
    sel.multiple = !sel.multiple;
    actualizarBotonSeleccionMultiple();
    bazaarCanvas.render();
  }

  function desactivarSeleccionMultiple(updateMode = true) {
    sel.ids.clear();
    sel.caja = null;
    sel.drag = null;
    sel.multiple = false;
    actualizarBotonSeleccionMultiple();
    if (updateMode && bazaarCanvas.mode !== "select") bazaarCanvas.setMode("select");
    refrescar();
  }

  // Cambiar de modo limpia exclusivamente la selección múltiple de mesas.
  const setModeBase = bazaarCanvas.setMode.bind(bazaarCanvas);
  bazaarCanvas.setMode = (newMode) => {
    if (newMode !== bazaarCanvas.mode || newMode !== "select" || sel.multiple) {
      if (newMode !== "select" || sel.ids.size || sel.caja || sel.drag || sel.multiple) desactivarSeleccionMultiple(false);
    }
    setModeBase(newMode);
  };

  bazaarCanvas.handleMouseDown = (e) => {
    if (e.button === 2) return base.handleMouseDown(e);
    if (bazaarCanvas.mode === "select" && !bloqueado()) {
      const { worldX: x, worldY: y } = bazaarCanvas.getCanvasCoords(e);
      const mesa = [...getActiveTables()].reverse().find((t) => bazaarCanvas.isPointInsideTable(t, x, y));
      if (mesa && sel.ids.has(mesa.id) && !e.shiftKey) {
        sel.drag = {
          tableId: mesa.id,
          startX: x,
          startY: y,
          moved: false,
          origins: new Map(elegidas().map((table) => [table.id, { x: table.x, y: table.y }]))
        };
        bazaarCanvas.canvas.style.cursor = "grabbing";
        return;
      }
    }

    if (seleccionando(e)) {
      const { worldX: x, worldY: y } = bazaarCanvas.getCanvasCoords(e);
      const mesa = [...getActiveTables()].reverse().find((t) => bazaarCanvas.isPointInsideTable(t, x, y));
      bazaarCanvas.selectedTableId = bazaarCanvas.selectedElementId = bazaarCanvas.selectedZoneId = null;
      if (!mesa) { sel.caja = { x1: x, y1: y, x2: x, y2: y }; return refrescar(); }

      if (!sel.ids.delete(mesa.id)) sel.ids.add(mesa.id);
      return refrescar();
    }

    if (sel.ids.size || sel.caja) limpiar();
    return base.handleMouseDown(e);
  };
  bazaarCanvas.handleMouseMove = (e) => {
    if (sel.drag) {
      const { worldX, worldY } = bazaarCanvas.getCanvasCoords(e);
      const dx = worldX - sel.drag.startX;
      const dy = worldY - sel.drag.startY;
      if (!sel.drag.moved && Math.hypot(dx, dy) < 3 / (bazaarCanvas.scale || 1)) return;
      sel.drag.moved = true;
      const seleccionadas = elegidas();
      seleccionadas.forEach((table) => {
        const origin = sel.drag.origins.get(table.id);
        if (!origin) return;
        table.x = origin.x + dx;
        table.y = origin.y + dy;
      });
      if (bazaarCanvas.snapTables && typeof bazaarCanvas.snapDraggedTable === "function") {
        const anchor = seleccionadas.find((table) => table.id === sel.drag.tableId);
        if (anchor) {
          const ajuste = bazaarCanvas.snapDraggedTable(anchor, sel.ids);
          seleccionadas.forEach((table) => {
            if (table !== anchor) { table.x += ajuste.x; table.y += ajuste.y; }
          });
        }
      }
      bazaarCanvas.render();
      return;
    }
    if (!sel.caja) return base.handleMouseMove(e);
    const { worldX, worldY } = bazaarCanvas.getCanvasCoords(e);
    Object.assign(sel.caja, { x2: worldX, y2: worldY });
    bazaarCanvas.render();
  };
  bazaarCanvas.handleMouseUp = (e) => {
    if (sel.drag) {
      const { moved, tableId } = sel.drag;
      sel.drag = null;
      bazaarCanvas.draggedTable = null;
      bazaarCanvas.canvas.style.cursor = "grab";
      if (!moved) {
        if (sel.multiple && !e.shiftKey) sel.ids.delete(tableId);
        actualizar();
        bazaarCanvas.render();
        return;
      }
      saveState();
      syncAllTableAssignments(getActiveBazaar());
      actualizar();
      bazaarCanvas.render();
      return;
    }
    if (!sel.caja) return base.handleMouseUp(e);
    const { x1, y1, x2, y2 } = sel.caja;
    sel.caja = null;
    getActiveTables().forEach((t) => {
      const x = t.x + t.w / 2, y = t.y + t.h / 2;
      if (x >= Math.min(x1, x2) && x <= Math.max(x1, x2) && y >= Math.min(y1, y2) && y <= Math.max(y1, y2)) sel.ids.add(t.id);
    });
    refrescar();
  };
  bazaarCanvas.handleDoubleClick = (e) => { if (!seleccionando(e)) base.handleDoubleClick(e); };
  bazaarCanvas.render = (mx, my) => {
    base.render(mx, my);
    const { ctx, scale, panX, panY } = bazaarCanvas;
    if (!ctx || sel.oculto || (!sel.ids.size && !sel.caja)) return;
    ctx.save();
    ctx.translate(panX, panY);
    ctx.scale(scale, scale);
    ctx.lineWidth = 3 / scale;
    elegidas().forEach((t) => {
      ctx.save();
      ctx.translate(t.x + t.w / 2, t.y + t.h / 2);
      ctx.rotate((Number(t.rotation) || 0) * Math.PI / 180);
      ctx.strokeStyle = tableOwnerIds(t).length ? "#ef4444" : "#22c55e";
      ctx.setLineDash(tableOwnerIds(t).length ? [6 / scale, 4 / scale] : []);
      ctx.strokeRect(-t.w / 2 - 4, -t.h / 2 - 4, t.w + 8, t.h + 8);
      ctx.restore();
    });
    const c = sel.caja;
    if (c) {
      ctx.strokeStyle = getAccentColor();
      ctx.setLineDash([6 / scale, 4 / scale]);
      ctx.strokeRect(c.x1, c.y1, c.x2 - c.x1, c.y2 - c.y1);
    }
    ctx.restore();
  };

  // El PDF, el Excel y el mapeo no deben mostrar la selección
  ["capturePlanoImage", "drawPresentationFrame", "_xlLayout"].forEach((n) => {
    const original = window[n];
    if (original) window[n] = (...args) => {
      sel.oculto = true;
      try { return original(...args); } finally { sel.oculto = false; bazaarCanvas.render(); }
    };
  });

  // ── Interfaz ──
  const vista = document.querySelector('.ribbon .canvas-toolbar-group[data-rt="vista"]');
  if (!vista) return;
  vista.insertAdjacentHTML("beforebegin", `
    <div class="canvas-toolbar-group" data-rt="mesas" id="grupo-asignar">
      <span class="canvas-toolbar-label group-title">Asignar por categoría</span>
      <div class="canvas-toolbar-group-actions group-actions">
        <div>
          <button type="button" id="sel-categoria-picker" class="table-owner-picker category-picker-button" aria-haspopup="dialog" aria-expanded="false">
            <span class="table-owner-picker-value">Categoría...</span>
          </button>
          <select id="sel-categoria" class="table-owner-native-select" hidden tabindex="-1" aria-hidden="true"><option value="">Categoría...</option></select>
        </div>
        <button type="button" class="btn-primary btn-sm" id="sel-asignar"><span class="assignment-button-label">Asignar selección</span></button>
        <button type="button" class="btn-secondary btn-sm" id="sel-resumen" aria-haspopup="dialog" aria-controls="modal-category-assignment-summary" aria-expanded="false">Resumen</button>
        <button type="button" class="btn-secondary btn-sm" id="sel-quitar">Quitar selección</button>
      </div>
    </div>`);
  $("sel-asignar").onclick = asignar;
  $("sel-resumen").onclick = openAssignmentSummary;
  $("sel-quitar").onclick = limpiar;
  $("sel-categoria-picker").onclick = openCategoryPicker;
  $("category-assignment-summary-close").onclick = closeAssignmentSummary;
  $("assignment-summary-category").addEventListener("change", renderAssignmentSummary);
  $("category-picker-search").addEventListener("input", renderCategoryPickerOptions);
  $("modal-category-picker").addEventListener("click", (event) => {
    if (event.target === event.currentTarget) closeCategoryPicker();
  });
  $("modal-category-assignment-summary").addEventListener("click", (event) => {
    if (event.target === event.currentTarget) closeAssignmentSummary();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && $("modal-category-picker").classList.contains("open")) {
      e.stopPropagation();
      closeCategoryPicker();
      return;
    }
    if (e.key === "Escape" && $("modal-category-assignment-summary").classList.contains("open")) {
      e.stopPropagation();
      closeAssignmentSummary();
      return;
    }
    if (e.key === "Escape" && sel.ids.size && !document.querySelector(".modal-overlay.open")) limpiar();
  });
  const checklistBase = window.renderChecklist;   // se redibuja al cambiar de piso, bazar o mesas
  window.renderChecklist = () => { checklistBase(); actualizar(); };
  window.openCategoryPicker = openCategoryPicker;
  window.closeCategoryPicker = closeCategoryPicker;
  window.refreshCategoryPickerLabel = updateCategoryPickerLabel;
  window.clearMultiTableSelection = desactivarSeleccionMultiple;
  window.toggleMultiTableSelection = toggleMultiTableSelection;
})();
