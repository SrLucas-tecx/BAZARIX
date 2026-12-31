/**
 * EXPOSITORES.COM — ui.js
 * Navegación (switchTab), FAB, modo oscuro, backup menu, exportar/importar, renderAll, filtros
 * Dependencias: state.js, utils.js, todos los módulos de render
 */

function tabFromHistory() {
  const stateTab = window.history.state?.bazarixTab;
  const hashTab = window.location.hash.match(/^#tab=([a-z0-9-]+)$/)?.[1];
  const tabId = hashTab || stateTab;
  return typeof tabId === "string" && document.getElementById(`sec-${tabId}`) ? tabId : null;
}

function switchTab(tabId, options = {}) {
  const previousTab = document.body.dataset.tab;

  if (typeof teamFlushStale === "function") teamFlushStale();   // modo Equipo: ponerse al día con cambios ajenos

  if (tabId !== "mapa" && typeof window.clearMultiTableSelection === "function") {
    window.clearMultiTableSelection();
  }

  // Sin bazar abierto solo existen las pantallas globales.
  if (!getActiveBazaar() && !GLOBAL_TABS.includes(tabId)) tabId = "inicio";
  document.body.dataset.tab = tabId;
  closeMobileSidebar();
  document.querySelectorAll(".page-section").forEach((s) => s.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach((b) => b.classList.remove("active"));

  const section = document.getElementById(`sec-${tabId}`);
  if (section) section.classList.add("active");

  if (options.replaceHistory) {
    const url = window.location.hash.startsWith("#tab=")
      ? `#tab=${encodeURIComponent(tabId)}`
      : window.location.href;
    window.history.replaceState({ ...window.history.state, bazarixTab: tabId }, "", url);
  } else if (!options.fromHistory && section && previousTab !== tabId) {
    window.history.pushState({ ...window.history.state, bazarixTab: tabId }, "", `#tab=${encodeURIComponent(tabId)}`);
  }

  const navBtn = document.querySelector(`.nav-item[onclick="switchTab('${tabId}')"]`);
  if (navBtn) navBtn.classList.add("active");

  const titles = {
    inicio:       "Inicio",
    bazares:      "Mis Bazares",
    expositores:  "Directorio de Expositores",
    categorias:   "Catálogos",
    finanzas:     "Control de Pagos",
    costos:       "Costos del Evento",
    mapa:         "Plano Interactivo del Bazar",
    estadisticas: "Métricas y Gráficas",
    invitados:    "Lista de Expositores",
    "minuto-a-minuto": "Minuto a Minuto",
    extras:       "Actividades extra",
    plantillas:   "Expositores Guardados",
    "dia-evento": "Día del Evento",
    ficha:        "Panel del Bazar",
    staff:        "Staff del Evento",
    tareas:       "Tareas del Evento",
    compras:      "Lista de Compras",
    comparar:     "Comparar Bazares",
    alertas:      "Alertas",
    admin:        "Administración",
    config:       "Configuración"
  };
  const titleEl = document.getElementById("page-title");
  if (titleEl) titleEl.textContent = titles[tabId] || tabId;

  if (tabId === "estadisticas") updateCharts();
  if (tabId === "inicio")      renderBazaarHome();
  if (tabId === "mapa")         { bazaarCanvas.render(); renderChecklist(); }
  if (tabId === "finanzas")     { renderFinanzasTable(); renderFinanzasStats(); renderMetricasFinancieras(); }
  if (tabId === "costos")       renderCostosUI();
  if (tabId === "invitados")    renderInvitados();
  if (tabId === "minuto-a-minuto") renderMinuteByMinute();
  if (tabId === "extras")       renderExtras();
  if (tabId === "bazares")      renderBazaresTabla();
  if (tabId === "plantillas")   renderPlantillas();
  if (tabId === "categorias")   renderCategorias();
  if (tabId === "comparar")     renderComparaBazares();
  if (tabId === "alertas")      renderAlertas();
  if (tabId === "dia-evento")   renderPanelDiaEvento();
  if (tabId === "ficha")        renderFicha();
  if (tabId === "tareas")       renderTareas();
  if (tabId === "compras")      renderCompras();
  if (tabId === "staff")        renderResponsables();
  if (tabId === "admin")        renderAdmin();
  if (tabId === "config")       renderConfig();
  syncTopNav();
}

function restoreTabFromHistory() {
  const tabId = tabFromHistory();
  if (tabId) switchTab(tabId, { fromHistory: true });
}

const NOTE_PREVIEW_MAX_LENGTH = 10;
let noteEditorContext = null;

function notePreviewHTML(note, type, id) {
  const text = String(note || "").trim();
  const characters = Array.from(text);
  const preview = characters.length > NOTE_PREVIEW_MAX_LENGTH
    ? `${characters.slice(0, NOTE_PREVIEW_MAX_LENGTH - 1).join("").trimEnd()}…`
    : text;
  const label = preview || "＋ Nota";
  const title = text ? "Abrir y editar nota" : "Agregar nota";
  return `<button class="note-preview btn-secondary btn-sm ${text ? "" : "is-empty"}" type="button"
    onclick="openNoteEditor('${type}',${escapeHTML(JSON.stringify(String(id)))})" title="${title}">${escapeHTML(label)}</button>`;
}

// Cada tipo de nota: dónde vive la lista, qué campo guarda el texto y cómo repintar.
const NOTE_TYPES = {
  invitado:  { list: (bz) => bz.invitados || [],               field: "notas",       label: "Nota del expositor",       render: () => renderInvitados() },
  expositor: { list: (bz) => bz.expositores || [],             field: "notas",       label: "Nota del expositor",       render: () => renderExpositores() },
  extra:     { list: (bz) => bz.extras || [],                  field: "descripcion", label: "Descripción de la actividad", render: () => renderExtras() },
  actividad: { list: (bz) => bz.minuteByMinute || [],          field: "notes",       label: "Nota de la actividad",     render: () => renderMinuteByMinute() },
  compra:    { list: (bz) => bz.compras || [],                 field: "descripcion", label: "Descripción del artículo", render: () => renderCompras() },
  tarea:     { list: (bz) => bz.tareas || [],                  field: "descripcion", label: "Descripción de la tarea",  render: () => renderTareas() },
  gasto:     { list: (bz) => bz.costsConfig?.extraCosts || [], field: "comment",     label: "Comentario del gasto",     render: () => renderCostosUI() },
};

function openNoteEditor(type, id) {
  const bazaar = getActiveBazaar();
  const cfg = NOTE_TYPES[type];
  if (!bazaar || !cfg) return;
  const item = cfg.list(bazaar).find((entry) => entry.id === id);
  if (!item) {
    showToast("No se encontró el elemento asociado a esta nota.");
    return;
  }
  noteEditorContext = { type, id };
  document.getElementById("modal-nota-title").textContent = cfg.label;
  document.getElementById("note-editor-content").value = item[cfg.field] ?? "";
  openModal("modal-nota");
  setTimeout(() => document.getElementById("note-editor-content").focus(), 0);
}

function saveNoteHandler(event) {
  event.preventDefault();
  if (!noteEditorContext) return;
  const bazaar = getActiveBazaar();
  const cfg = NOTE_TYPES[noteEditorContext.type];
  if (!bazaar || !cfg) return;
  const item = cfg.list(bazaar).find((entry) => entry.id === noteEditorContext.id);
  if (!item) {
    showToast("No se pudo guardar: ya no existe el elemento asociado.");
    closeModal("modal-nota");
    noteEditorContext = null;
    return;
  }
  item[cfg.field] = document.getElementById("note-editor-content").value.trim();
  // Una compra enviada a Costos del Evento comparte su descripción como comentario del gasto.
  if (noteEditorContext.type === "compra" && item.presupuestoId) {
    const gasto = bazaar.costsConfig.extraCosts.find((g) => g.id === item.presupuestoId);
    if (gasto) gasto.comment = item.descripcion;
  }
  saveState();
  cfg.render();
  if (noteEditorContext.type === "compra") renderCostosUI();
  closeModal("modal-nota");
  noteEditorContext = null;
  showToast("✅ Nota guardada");
}

// Barra superior: marca el grupo con la página activa y cierra menús abiertos.
function syncTopNav() {
  document.querySelectorAll(".nav-group").forEach((g) => {
    g.classList.toggle("has-active", !!g.querySelector(".nav-item.active"));
  });
  closeNavGroups();
}

function closeNavGroups() {
  document.querySelectorAll(".nav-group.open").forEach((g) => g.classList.remove("open"));
  document.querySelectorAll(".nav-group-label[aria-expanded='true']").forEach((label) => {
    label.setAttribute("aria-expanded", "false");
  });
}

function toggleNavGroup(group) {
  const wasOpen = group.classList.contains("open");
  closeNavGroups();
  if (!wasOpen) {
    group.classList.add("open");
    group.querySelector(".nav-group-label")?.setAttribute("aria-expanded", "true");
  }
}

function closeMobileSidebar() {
  document.querySelector(".sidebar")?.classList.remove("open");
  document.getElementById("sidebar-overlay")?.classList.remove("open");
  document.body.classList.remove("sidebar-open");
}

function toggleMobileSidebar() {
  const sidebar = document.querySelector(".sidebar");
  const overlay = document.getElementById("sidebar-overlay");
  if (!sidebar || !overlay) return;
  const isOpen = sidebar.classList.toggle("open");
  overlay.classList.toggle("open", isOpen);
  overlay.setAttribute("aria-hidden", String(!isOpen));
  document.body.classList.toggle("sidebar-open", isOpen);
}

function renderComparaBazares() {
  const activeBazaar = getActiveBazaar();
  const selector = document.getElementById("compara-select-bazar");
  const content = document.getElementById("compara-bazares-content");
  if (content && !activeBazaar) {
    content.innerHTML = `<div class="chart-card compare-empty"><p>Crea un bazar para poder compararlo con otro.</p></div>`;
    return;
  }
  if (!activeBazaar || !selector || !content) return;

  const otherBazaars = getBazaarsNewestFirst().filter((bazaar) => bazaar.id !== activeBazaar.id);
  const previousSelection = selector.value;
  selector.innerHTML = otherBazaars.length
    ? otherBazaars.map((bazaar) => `<option value="${bazaar.id}">${escapeHTML(bazaar.name)}</option>`).join("")
    : `<option value="">No hay otro bazar</option>`;
  if (otherBazaars.some((bazaar) => bazaar.id === previousSelection)) selector.value = previousSelection;

  const comparedBazaar = otherBazaars.find((bazaar) => bazaar.id === selector.value);
  if (!comparedBazaar) {
    content.innerHTML = `<div class="chart-card compare-empty"><p>Crea otro bazar para poder compararlo con el bazar activo.</p></div>`;
    return;
  }

  const metrics = [
    ["Expositores", activeBazaar.expositores.length, comparedBazaar.expositores.length],
    ["Pagos completados", activeBazaar.expositores.filter((item) => item.pagado).length, comparedBazaar.expositores.filter((item) => item.pagado).length],
    ["Invitados", (activeBazaar.invitados || []).length, (comparedBazaar.invitados || []).length],
    ["Mesas", getActiveTables(activeBazaar).length, getActiveTables(comparedBazaar).length]
  ];
  content.innerHTML = `
    <div class="compare-grid">
      <div class="compare-column compare-column-active">
        <span class="compare-label">Bazar activo</span>
        <h3>${escapeHTML(activeBazaar.name)}</h3>
      </div>
      <div class="compare-column">
        <span class="compare-label">Bazar comparado</span>
        <h3>${escapeHTML(comparedBazaar.name)}</h3>
      </div>
    </div>
    <div class="compare-metrics">
      ${metrics.map(([label, activeValue, comparedValue]) => `
        <div class="compare-metric">
          <span>${label}</span>
          <strong>${activeValue}</strong>
          <span class="compare-divider">vs</span>
          <strong>${comparedValue}</strong>
        </div>`).join("")}
    </div>`;
}

// Botón flotante de redes y formularios (🔗). El "+" flotante se eliminó: cada pantalla
// tiene su propio botón de agregar, y tener dos para lo mismo confundía.
function toggleSocialFabMenu() {
  const menu = document.getElementById("fab-social-menu");
  if (!menu) return;
  const isOpen = menu.classList.toggle("open");
  menu.setAttribute("aria-hidden", String(!isOpen));
}

// ==========================================
// 5. MODO OSCURO Y MENÚ DE RESPALDO
// ==========================================
/** Color de acento vigente (lo usan el plano y las gráficas, que dibujan en canvas). */
function getAccentColor() {
  return getComputedStyle(document.body).getPropertyValue("--color-accent").trim() || "#0d9488";   // el body: ahí cambia el acento al pasar a modo oscuro
}

function _refreshThemeDependents() {
  if (typeof bazaarCanvas !== "undefined" && bazaarCanvas.ctx) bazaarCanvas.render();
  if (document.getElementById("sec-estadisticas")?.classList.contains("active") && typeof updateCharts === "function") updateCharts();
}

function toggleBackupMenu() {
  document.getElementById("backup-menu")?.classList.toggle("open");
}

// ==========================================
// 6. EXPORTAR / IMPORTAR DATOS
// ==========================================
function exportarJSON() {
  const data = JSON.stringify(AppState, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `bazarix_backup_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  showToast("✅ JSON descargado correctamente");
}

function exportarJSONCompleto() {
  const backup = {
    app: "BAZARIX",
    version: 3,
    exportedAt: new Date().toISOString(),
    data: AppState
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `bazarix_respaldo_completo_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast("✅ Respaldo completo descargado");
}

function exportarCSV() {
  const bz = getActiveBazaar();
  if (!bz) return;
  const multi = bazarEsMultiDia(bz);
  const headers = ["Nombre", "Negocio", "Categoría", "Características", ...(multi ? ["Días de participación"] : []), "Teléfono", "Email",
                   "Ubicación", "Mesas Solicitadas", "Área Encargada", "Costo Total", "Adelanto", "Saldo", "Fecha Límite", "Estado", "Notas"];
  const rows = bz.expositores.map((e) => [
    e.nombre, e.negocio, getExpositorCategoryLabel(e),
    getExpositorCaracteristicas(e).map((c) => c.nombre).join(", "),
    ...(multi ? [getExpositorDiasLabel(e, bz)] : []),
    e.tel, e.email, getExpositorLocation(e, bz),
    e.mesaTipo === "media" ? "Media mesa" : (e.mesasCantidad === "otro" ? e.mesasCantidadOtro : e.mesasCantidad || 1),
    e.areaEncargada || "",
    e.costo, e.adelanto || 0,
    (e.costo - (e.adelanto || 0)),
    e.fechaLimitePago || "",
    e.pagado ? "Pagado" : "Pendiente",
    e.notas
  ].map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`));

  const csv = [headers.join(";"), ...rows.map((r) => r.join(";"))].join("\n");
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `expositores_${bz.name}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  showToast("✅ CSV descargado correctamente");
}

// La lectura y aplicación de datos vive en backup.js (secciones + Combinar/Reemplazar).
function handleImportJSON(e) {
  const input = e.target;
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (evt) => {
    try {
      backupPrepararImportacion(JSON.parse(evt.target.result));
    } catch {
      showToast("❌ Archivo JSON inválido", "error");
    } finally {
      input.value = ""; // permite volver a elegir el mismo archivo
    }
  };
  reader.readAsText(file);
}

// ==========================================
// 7. GESTIÓN DE BAZARES
// [EDITABLE: aquí vive toda la lógica de crear/cambiar/eliminar bazares]
// ==========================================
