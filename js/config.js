/**
 * BAZARIX — config.js
 * Pantalla «Configuración» (engrane junto a Catálogos). Pestañas:
 *   Apariencia · modo claro/oscuro/automático, paletas, colores base y tonalidades (usa tema.js)
 *   Interfaz   · vista de Expositores, tamaño de texto y densidad
 *   Datos y equipo · almacenamiento Local/Equipo, respaldo y privacidad
 * Las preferencias de aspecto se guardan en ESTE dispositivo (no se suben al equipo).
 * Dependencias: tema.js, utils.js, ui.js (switchTab, _refreshThemeDependents), expositores.js (setExpositorView)
 */
const _cfg = { tab: "apariencia" };
const CFG_TABS = [{ id: "apariencia", label: "Apariencia" }, { id: "interfaz", label: "Interfaz" }, { id: "datos", label: "Datos y equipo" }];
const CFG_QUICK_COLORS = [
  { hex: "#0d9488", nombre: "Verde azulado" }, { hex: "#3b82f6", nombre: "Azul" },
  { hex: "#6366f1", nombre: "Índigo" },        { hex: "#8b5cf6", nombre: "Violeta" },
  { hex: "#ec4899", nombre: "Rosa" },          { hex: "#ef4444", nombre: "Rojo" },
  { hex: "#ea580c", nombre: "Naranja" },       { hex: "#16a34a", nombre: "Verde" }
];
const _cfgBody = () => document.getElementById("config-body");

function renderConfig() {
  const box = _cfgBody();
  if (!box) return;
  const tab = CFG_TABS.some((t) => t.id === _cfg.tab) ? _cfg.tab : "apariencia";
  _cfg.tab = tab;
  const tabs = CFG_TABS.map((t) => {
    const active = t.id === tab;
    return `<button type="button" role="tab" class="cfg-tab ${active ? "active" : ""}" aria-selected="${active}" onclick="cfgSetTab('${t.id}')">${t.label}</button>`;
  }).join("");
  let content;
  if (tab === "apariencia") content = _cfgApariencia();
  else if (tab === "interfaz") content = _cfgInterfaz();
  else content = _cfgDatos();
  box.innerHTML = `<div class="cfg-tabs" role="tablist" aria-label="Configuración">${tabs}</div>${content}`;
  _cfgActualizarCodigosTonos();
  if (tab === "datos") _cfgActualizarUsoAlmacenamiento();
}
function cfgSetTab(tab) { _cfg.tab = tab; renderConfig(); }

const _cfgSeg = (items, actual, fn) => {
  const buttons = items.map(([v, l]) => {
    const active = v === actual;
    return `<button type="button" class="${active ? "active" : ""}" aria-pressed="${active}" onclick="${fn}('${v}')">${l}</button>`;
  }).join("");
  return `<div class="segmented" role="group">${buttons}</div>`;
};

// ── Apariencia ──
function _cfgPresetsHTML() {
  const actual = TEMA.actual.preset;
  return TEMA.PRESETS.map((p) => {
    const on = p.id === actual;
    return `<button type="button" class="cfg-preset ${on ? "is-active" : ""}" aria-pressed="${on}" onclick="cfgPreset('${p.id}')">
      <span class="cfg-dots">${p.muestras.map((c) => `<i style="background:${c}"></i>`).join("")}</span>
      <strong>${escapeHTML(p.nombre)}${on ? " ✓" : ""}</strong></button>`;
  }).join("");
}
function _cfgTonosHTML() {
  // Se usan las variables reales: lo que ves aquí es exactamente lo que usa la app en el modo actual.
  const chip = (label, bg, fg) => `<div class="cfg-tono" style="background:${bg};color:${fg}"><span>${label}</span><code class="cfg-tono-code" aria-label="Código de color"></code></div>`;
  return [
    chip("Fondo", "var(--color-bg)", "var(--color-text)"), chip("Tarjetas", "var(--color-surface)", "var(--color-text)"),
    chip("Campos", "var(--color-surface-alt)", "var(--color-text)"), chip("Bordes", "var(--color-border)", "var(--color-text)"),
    chip("Texto", "var(--color-text)", "var(--color-bg)"), chip("Texto suave", "var(--color-text-muted)", "var(--color-bg)"),
    chip("Principal", "var(--color-accent)", "var(--on-accent, #fff)"), chip("Principal al pasar", "var(--color-accent-dark)", "var(--on-accent, #fff)"),
    chip("Principal suave", "var(--color-accent-soft)", "var(--color-text)"), chip("Resaltado", "var(--color-accent2)", "#111827"),
    chip("Resaltado suave", "var(--color-accent2-soft)", "var(--color-text)"),
    chip("Pagado", "var(--color-paid-card)", "var(--color-paid-card-text)"),
    chip("Sin pagar", "var(--color-unpaid-card)", "var(--color-unpaid-card-text)"),
    chip("Baneado", "var(--color-banned)", "var(--color-banned-text)"),
    chip("Asistencia", "var(--color-attendance-soft)", "var(--color-attendance)"),
  ].join("");
}
function _cfgColorCode(color) {
  const values = String(color).match(/[\d.]+%?/g);
  if (!values || values.length < 3) return color;
  const channel = (value) => Math.max(0, Math.min(255, Math.round(parseFloat(value) * (value.endsWith("%") ? 2.55 : 1))));
  const hex = values.slice(0, 3).map((value) => channel(value).toString(16).padStart(2, "0")).join("");
  if (values.length < 4) return `#${hex}`;
  const alphaValue = parseFloat(values[3]);
  const alpha = values[3].endsWith("%") ? alphaValue / 100 : alphaValue;
  return alpha >= 1 ? `#${hex}` : `#${hex}${Math.round(Math.max(0, alpha) * 255).toString(16).padStart(2, "0")}`;
}
function _cfgActualizarCodigosTonos() {
  const tonos = document.getElementById("cfg-tonos");
  if (!tonos || typeof tonos.querySelectorAll !== "function" || typeof getComputedStyle !== "function") return;
  tonos.querySelectorAll(".cfg-tono").forEach((tono) => {
    const codigo = tono.querySelector(".cfg-tono-code");
    if (codigo) codigo.textContent = _cfgColorCode(getComputedStyle(tono).backgroundColor);
  });
}
function _cfgAvisoHTML() {
  const l = TEMA.legibilidad();
  return l.ajustadoClaro || l.ajustadoOscuro
    ? `ℹ️ Para que se lea bien, el color principal se matiza un poco en modo ${[l.ajustadoClaro && "claro", l.ajustadoOscuro && "oscuro"].filter(Boolean).join(" y ")}.` : "";
}
function _cfgColoresRapidosHTML(selected = TEMA.actual.principal) {
  return CFG_QUICK_COLORS.map((c) => {
    const active = selected.toLowerCase() === c.hex;
    return `<button type="button" class="color-swatch ${active ? "is-selected" : ""}" style="background:${c.hex}"
      onclick="cfgColor('principal','${c.hex}')" aria-label="${c.nombre}" aria-pressed="${active}" title="${c.nombre}"></button>`;
  }).join("");
}
function _cfgColorBazarHTML(bazaar) {
  if (!bazaar) return "";
  const selected = String(bazaar.color || "").toLowerCase();
  const bazaarId = escapeHTML(JSON.stringify(String(bazaar.id)));
  const colors = CFG_QUICK_COLORS.map((c) => {
    const active = selected === c.hex;
    return `<button type="button" class="color-swatch ${active ? "is-selected" : ""}" style="background:${c.hex}"
      onclick="setActiveBazaarColor('${c.hex}')" aria-label="${c.nombre}" aria-pressed="${active}" title="${c.nombre}"></button>`;
  }).join("");
  return `<div class="chart-card cfg-card">
    <h3>Color del bazar activo</h3>
    <p class="form-hint" style="margin-top:0;">Elige un color para identificar «${escapeHTML(bazaar.name)}» en Inicio y Mis Bazares.</p>
    <div class="color-palette" role="group" aria-label="Colores rápidos del bazar">${colors}</div>
    <div class="cfg-actions">
      <button type="button" class="btn-secondary btn-sm" onclick="setActiveBazaarColor('')">Sin color</button>
      <button type="button" class="btn-secondary btn-sm" onclick="openBazaarColorModal(${bazaarId})">🎨 Más colores…</button>
    </div>
  </div>`;
}
function _cfgApariencia() {
  const t = TEMA.actual, modo = TEMA.modoGuardado();
  const bazaar = getActiveBazaar();
  return `
    <div class="chart-card cfg-card">
      <h3>Modo</h3>
      ${_cfgSeg([["light", "☀️ Claro"], ["dark", "🌙 Oscuro"], ["auto", "💻 Automático"]], modo, "cfgModo")}
      <p class="form-hint">Automático sigue el modo claro/oscuro de tu dispositivo.</p>
    </div>
    <div class="chart-card cfg-card">
      <h3>Paletas predeterminadas</h3>
      <p class="form-hint" style="margin:-8px 0 12px;">Combinaciones listas. Toca una para aplicarla; abajo puedes ajustar cada color a tu gusto.</p>
      <div id="cfg-presets" class="cfg-presets">${_cfgPresetsHTML()}</div>
    </div>
    <div class="cfg-two">
      <div class="chart-card cfg-card">
        <h3>Colores de la interfaz</h3>
        <p class="form-hint" style="margin:-8px 0 12px;">Elige 3 colores base; el resto se calcula solo.</p>
        <div class="color-palette" id="cfg-quick-colors" role="group" aria-label="Colores rápidos de la interfaz">${_cfgColoresRapidosHTML()}</div>
        <div class="cfg-colors">
          <label class="cfg-color"><span class="cfg-color-name">Fondo</span><span class="cfg-color-desc">Matiz de fondos, tarjetas y bordes</span>
            <input type="color" id="cfg-c-fondo" value="${t.fondo || "#0d9488"}" oninput="cfgColor('fondo', this.value)" aria-label="Color de fondo"></label>
          <label class="cfg-color"><span class="cfg-color-name">Principal</span><span class="cfg-color-desc">Botones, pestañas y selección</span>
            <input type="color" id="cfg-c-principal" value="${t.principal}" oninput="cfgColor('principal', this.value)" aria-label="Color principal"></label>
          <label class="cfg-color"><span class="cfg-color-name">Resaltado</span><span class="cfg-color-desc">Detalles y acentos</span>
            <input type="color" id="cfg-c-resaltado" value="${t.resaltado}" oninput="cfgColor('resaltado', this.value)" aria-label="Color de resaltado"></label>
        </div>
        <p class="form-hint" id="cfg-fondo-nota">${t.fondo ? "" : "El fondo usa los tonos originales de la app."}</p>
        <p class="form-hint" id="cfg-aviso" aria-live="polite">${_cfgAvisoHTML()}</p>
        <div class="cfg-preview" aria-label="Vista previa">
          <button type="button" class="btn-primary btn-sm">Botón de ejemplo</button>
          <button type="button" class="filter-chip active">Pestaña activa</button>
          <button type="button" class="filter-chip">Pestaña</button>
          <span class="paid-badge paid">Pagado</span>
          <button type="button" class="btn-secondary btn-sm" onclick="cfgRestablecer()">Restablecer colores</button>
        </div>
      </div>
      <div class="chart-card cfg-card">
        <h3>Tonalidades</h3>
        <p class="form-hint" style="margin:-8px 0 12px;">Así se ve la paleta en el modo actual.</p>
        <div id="cfg-tonos" class="cfg-tonos">${_cfgTonosHTML()}</div>
      </div>
    </div>
    ${_cfgColorBazarHTML(bazaar)}`;
}

function _cfgRefrescarVivo() {   // sin volver a dibujar los selectores de color (así no se cierran mientras eliges)
  const set = (id, h) => { const el = document.getElementById(id); if (el) el.innerHTML = h; };
  set("cfg-presets", _cfgPresetsHTML()); set("cfg-quick-colors", _cfgColoresRapidosHTML()); set("cfg-tonos", _cfgTonosHTML()); set("cfg-aviso", _cfgAvisoHTML());
  _cfgActualizarCodigosTonos();
  set("cfg-fondo-nota", TEMA.actual.fondo ? "" : "El fondo usa los tonos originales de la app.");
}
function _cfgAplicado() {
  if (typeof _refreshThemeDependents === "function") _refreshThemeDependents();
}
function cfgModo(m) { TEMA.setModo(m); _cfgAplicado(); renderConfig(); }
function cfgPreset(id) { TEMA.aplicarPreset(id); _cfgAplicado(); renderConfig(); }
function cfgColor(campo, valor) {
  if (!["fondo", "principal", "resaltado"].includes(campo) || !TEMA.esHex(valor)) return;
  TEMA.cambiar({ [campo]: valor });
  _cfgAplicado();
  _cfgRefrescarVivo();
}
function cfgRestablecer() { TEMA.restablecer(); _cfgAplicado(); renderConfig(); if (typeof showToast === "function") showToast("Colores restablecidos"); }

// ── Interfaz ──
function _cfgInterfaz() {
  const p = TEMA.prefs(), vista = ["cards", "compact", "list", "table"].includes(AppState.expositorView) ? AppState.expositorView : "cards";
  return `
    <div class="chart-card cfg-card">
      <h3>Vista de Expositores</h3>
      ${_cfgSeg([["cards", "Tarjetas"], ["compact", "Compacta"], ["list", "Lista"], ["table", "Tabla"]], vista, "cfgVista")}
      <p class="form-hint">Es la misma opción que está en el directorio; se recuerda al recargar.</p>
    </div>
    <div class="chart-card cfg-card">
      <h3>Tamaño del texto</h3>
      ${_cfgSeg([["pequeno", "Pequeño"], ["normal", "Normal"], ["grande", "Grande"]], p.tamano, "cfgTamano")}
      <p class="form-hint">«Normal» se adapta solo al tamaño de tu pantalla.</p>
    </div>
    <div class="chart-card cfg-card">
      <h3>Densidad</h3>
      ${_cfgSeg([["comoda", "Cómoda"], ["compacta", "Compacta"]], p.densidad, "cfgDensidad")}
      <p class="form-hint">Compacta reduce los espacios para ver más información a la vez.</p>
    </div>`;
}
function cfgVista(v) {
  if (getActiveBazaar()) setExpositorView(v); else { AppState.expositorView = v; saveState(); }
  renderConfig();
}
function cfgTamano(v) {
  TEMA.setPrefs({ tamano: v });
  if (typeof _refreshThemeDependents === "function") _refreshThemeDependents();
  renderConfig();
}
function cfgDensidad(v) { TEMA.setPrefs({ densidad: v }); renderConfig(); }

// ── Datos y equipo ──
function _cfgDatos() {
  const modo = StorageAdapter.mode(), bazaar = getActiveBazaar(), hayBazar = Boolean(bazaar);
  const btn = (txt, fn, off) => `<button type="button" class="btn-secondary btn-sm" ${off ? "disabled" : ""} onclick="${fn}">${txt}</button>`;
  const storageDescription = modo !== "team" ? "Local: tus datos viven solo en este navegador."
    : teamConfig()?.type === "demo" ? "Equipo (demo): la sincronización se simula en este navegador."
      : "Equipo: tus cambios se sincronizan con la hoja de Google de tu grupo.";
  return `
    <div class="chart-card cfg-card">
      <h3>Almacenamiento</h3>
      ${_cfgSeg([["local", "💻 Local"], ["team", "👥 Equipo"]], modo, "setStorageMode")}
      <p class="form-hint">${storageDescription}</p>
      ${modo === "team" ? `<p class="form-hint">Tu rol${bazaar ? " en este bazar" : ""}: <strong>${escapeHTML(teamRoleFor(bazaar?.id)?.rolNombre || (teamIsOwner() ? "Dueño de la hoja" : "—"))}</strong></p>` : ""}
      <div class="cfg-storage-usage">
        <div class="cfg-storage-usage-heading"><strong>Espacio usado por BAZARIX</strong><span id="cfg-storage-usage-text" aria-live="polite">Calculando…</span></div>
        <div id="cfg-storage-meter" class="cfg-storage-meter" role="meter" aria-label="Uso del almacenamiento de BAZARIX" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" hidden>
          <span id="cfg-storage-meter-fill"></span>
        </div>
        <p class="form-hint">Estimación del almacenamiento de BAZARIX en este navegador; no representa el espacio total del disco de la PC.</p>
      </div>
      ${modo === "team" ? `<div class="cfg-actions">${btn("🔄 Sincronizar ahora", "syncNowTeam()")}${btn("⚙️ Conexión…", "openTeamConfig()")}${btn("👥 Miembros y roles…", "openEquipo()", !hayBazar && !teamIsOwner())}${btn("🛡️ Administración", "switchTab('admin')")}</div>` : ""}
    </div>
    <div class="chart-card cfg-card">
      <h3>Respaldo</h3>
      <div class="cfg-actions">
        ${btn("📄 Guardar datos (JSON)", "exportarJSON()")}${btn("🛡️ Respaldo completo", "exportarJSONCompleto()")}
        ${btn("📦 Exportar bazar…", "openBackupExport()", !hayBazar)}${btn("📗 Plan del evento (Excel)", "exportarPlanEventoXLSX()", !hayBazar)}
        ${btn("📥 Importar…", "document.getElementById('import-json-input').click()")}
      </div>
    </div>
    <div class="chart-card cfg-card">
      <h3>Privacidad</h3>
      <p class="form-hint" style="margin-top:0;">Qué datos se guardan, dónde y quién puede verlos.</p>
      <div class="cfg-actions">${btn("🔒 Aviso de privacidad", "openPrivacidad()")}</div>
    </div>`;
}

function _cfgFormatoBytes(bytes) {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value < 0) return "—";
  if (value < 1024) return `${Math.round(value)} B`;
  const units = ["KB", "MB", "GB", "TB"];
  const unitIndex = Math.min(units.length - 1, Math.floor(Math.log(value) / Math.log(1024)) - 1);
  const amount = value / (1024 ** (unitIndex + 1));
  return `${amount.toLocaleString("es-MX", { maximumFractionDigits: 1 })} ${units[unitIndex]}`;
}

async function _cfgActualizarUsoAlmacenamiento() {
  const text = document.getElementById("cfg-storage-usage-text");
  const meter = document.getElementById("cfg-storage-meter");
  const fill = document.getElementById("cfg-storage-meter-fill");
  if (!text || !meter || !fill) return;
  if (typeof navigator === "undefined" || typeof navigator.storage?.estimate !== "function") {
    text.textContent = "Medición no disponible en este navegador.";
    return;
  }
  try {
    const { usage, quota } = await navigator.storage.estimate();
    if (!Number.isFinite(usage) || !Number.isFinite(quota) || quota <= 0) {
      throw new Error("El navegador no proporcionó un uso o límite válido.");
    }
    const percent = Math.min(100, Math.max(0, (usage / quota) * 100));
    const rounded = percent.toFixed(1);
    text.textContent = `${_cfgFormatoBytes(usage)} de ${_cfgFormatoBytes(quota)} (${rounded}%)`;
    meter.setAttribute("aria-valuenow", rounded);
    meter.setAttribute("aria-valuetext", `${_cfgFormatoBytes(usage)} usados de ${_cfgFormatoBytes(quota)}`);
    fill.style.width = `${percent}%`;
    meter.hidden = false;
  } catch (error) {
    console.error("No se pudo medir el almacenamiento de BAZARIX:", error);
    text.textContent = "No se pudo medir el almacenamiento.";
    meter.hidden = true;
  }
}

if (typeof module !== "undefined") module.exports = { renderConfig };
