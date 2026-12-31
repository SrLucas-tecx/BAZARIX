// Motor de temas y pantalla de Configuración:  node test_tema.js
const vm = require("node:vm");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { readAppHtml } = require("./html");
const read = (p) => fs.readFileSync(p, "utf8");
const t = (n) => console.log(`  ✓ ${n}`);
function runTrustedCode(code, context) {
  return vm.runInContext(code, context); // NOSONAR: executes only repository source and fixed test expressions.
}

const ls = {}, els = {}, bodyCls = new Set(), rootStyle = {}, removed = [];
const mkEl = (id) => (els[id] = els[id] || { id, innerHTML: "", textContent: "", value: "", style: {}, dataset: {}, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, classList: { add() {}, remove() {}, toggle() {}, contains: () => false } });
const doc = {
  head: { appendChild: (el) => { els[el.id] = el; } }, body: { classList: { toggle: (c, on) => (on ? bodyCls.add(c) : bodyCls.delete(c)), contains: (c) => bodyCls.has(c) } },
  documentElement: { style: { setProperty: (k, v) => { rootStyle[k] = v; }, removeProperty: (k) => { removed.push(k); delete rootStyle[k]; }, fontSize: "" }, dataset: {} },
  createElement: () => ({ id: "", textContent: "" }), getElementById: (id) => els[id] || mkEl(id), querySelector: () => (els.meta = els.meta || mkEl("meta")), querySelectorAll: () => [],
};
let sistemaOscuro = true;
const ctx = vm.createContext({ console, JSON, Math, Date, localStorage: { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); }, removeItem: (k) => { delete ls[k]; } },
  document: doc, matchMedia: () => ({ matches: sistemaOscuro, addEventListener() {} }), showToast() {} });
runTrustedCode(read("js/tema.js"), ctx);
const run = (c) => runTrustedCode(c, ctx);
const J = (c) => JSON.parse(run(`JSON.stringify(${c})`));

// ── Color ──
assert.equal(run('TEMA.contraste("#000000","#ffffff")').toFixed(1), "21.0");
assert.equal(run('TEMA.textoSobre("#0d9488")'), "#ffffff", "el verde azulado de siempre lleva texto blanco");
assert.equal(run('TEMA.textoSobre("#E8AA42")'), "#111827", "un amarillo claro lleva texto oscuro");
assert.equal(run('TEMA.textoSobre("#241468")'), "#ffffff");
let aj = J('TEMA.ajustar("#6FD1D7", "#ffffff")');
assert.ok(aj.ajustado && run(`TEMA.contraste("${aj.color}", "#ffffff")`) >= 3.5, "un aqua claro se oscurece hasta leerse sobre blanco");
aj = J('TEMA.ajustar("#6FD1D7", "#132428")'); assert.equal(aj.ajustado, false, "y sobre oscuro ya se lee: no se toca");
aj = J('TEMA.ajustar("#392467", "#132428")'); assert.ok(aj.ajustado && run(`TEMA.contraste("${aj.color}", "#132428")`) >= 3.5, "un morado oscuro se aclara sobre fondos oscuros");
t("contraste, color del texto sobre botones y ajuste de legibilidad por modo");

// ── Paletas ──
const P = J("TEMA.PRESETS");
assert.equal(new Set(P.map((p) => p.id)).size, P.length, "ids únicos");
P.forEach((p) => { assert.ok(p.id && p.nombre && p.muestras.length >= 3); assert.ok(run(`TEMA.esHex("${p.principal}") && TEMA.esHex("${p.resaltado}")`) && (p.fondo === null || run(`TEMA.esHex("${p.fondo}")`))); p.muestras.forEach((c) => assert.ok(run(`TEMA.esHex("${c}")`))); });
[
  ["azul-borgona", ["#293865", "#843054", "#8BCCB9", "#C4FFE6"]],
  ["violeta-turquesa", ["#4E1F6E", "#3E3E75", "#45A9A9", "#98E8DE"]],
  ["neon-electrico", ["#0079FF", "#00DFA2", "#F6FA70", "#FF0060"]],
  ["pop-nocturno", ["#000000", "#9929EA", "#FF5FCF", "#FAEB92"]],
  ["neon-tropical", ["#00E0BA", "#91008D", "#FF3483", "#FFCF00"]],
  ["cielo-pastel", ["#F8F6E3", "#97E7E1", "#6AD4DD", "#7AA2E3"]],
].forEach(([id, muestras]) => assert.deepEqual(P.find((p) => p.id === id)?.muestras, muestras, `paleta ${id} conserva los colores de la captura`));
assert.equal(P[0].id, "original");
["#025464", "#093C5D", "#124170", "#542177", "#392467", "#241468"].forEach((c) => assert.ok(P.some((p) => p.fondo?.toLowerCase() === c.toLowerCase()), `falta la paleta con fondo ${c}`));
P.forEach((p) => { const l = J(`TEMA.legibilidad(TEMA.normalizar(${JSON.stringify(p)}))`); assert.ok(l.claro >= 3.4 && l.oscuro >= 3.4, `${p.id}: el color principal debe leerse en claro (${l.claro.toFixed(1)}) y oscuro (${l.oscuro.toFixed(1)})`); });
t(`${P.length} paletas válidas (incluye las 6 de referencia) y todas legibles en claro y oscuro`);

// ── CSS generado ──
assert.equal(run('TEMA.css(TEMA.normalizar(TEMA.PRESETS[0]))'), "", "el tema original no inyecta nada: la app queda exactamente como siempre");
const css = run('TEMA.css(TEMA.normalizar(TEMA.PRESETS[2]))');
for (const s of [":root{", "--color-accent:", "--on-accent:", "--color-bg:", "--color-text-muted:", "--dark-bg:", "--dark-surface:", "--dark-border:", "--color-paid-card:", "--color-unpaid-card:", "--color-banned:", "--color-attendance:", "body.dark{--color-accent:", "--color-accent-dark:", "--color-paid-card:", "--color-banned:"]) assert.ok(css.includes(s), `el CSS debe incluir ${s}`);
const soloAcento = run('TEMA.css(TEMA.normalizar({ principal: "#3b82f6" }))');
assert.ok(soloAcento.includes("--color-accent:") && !soloAcento.includes("--color-bg:") && !soloAcento.includes("--dark-bg:"), "sin color de fondo se conservan los fondos de siempre");
const gris = J('TEMA.tonos(TEMA.normalizar({ fondo: "#888888", principal: "#3b82f6", resaltado: "#f59e0b" }))').fondo.oscuro.bg;
const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(gris.slice(i, i + 2), 16));
assert.ok(Math.max(r, g, b) - Math.min(r, g, b) < 8, "un fondo gris da fondos casi neutros (sin tinte raro)");
t("CSS: original sin cambios, solo-acento conserva fondos, fondos derivados en claro y oscuro, grises neutros");

// ── Guardado ──
assert.deepEqual(J('TEMA.normalizar({ fondo: "rojo", principal: "xyz", resaltado: 5, preset: 7 })'), { preset: "custom", fondo: null, principal: "#0d9488", resaltado: "#f59e0b" }, "valores inválidos vuelven a los originales");
ls.BAZARIX_THEME_ACCENT = "#ec4899";
assert.equal(J("TEMA.cargar()").principal, "#ec4899", "migra el color de acento de la versión anterior");
ls.BAZARIX_TEMA = "{no es json"; assert.equal(J("TEMA.cargar()").principal, "#ec4899", "un guardado dañado se ignora");
run('TEMA.aplicarPreset("orquidea")');
assert.equal(J("TEMA.actual").preset, "orquidea"); assert.equal(JSON.parse(ls.BAZARIX_TEMA).principal, "#D552A3", "se guarda");
assert.ok(els["tema-dinamico"].textContent.includes("#D552A3".toLowerCase()) || els["tema-dinamico"].textContent.includes("--color-accent:"), "se inyecta la hoja dinámica");
assert.equal(els.meta.attrs.content, "#D552A3", "el color de la barra del navegador sigue al tema");
run('TEMA.cambiar({ principal: "#112233" })'); assert.equal(J("TEMA.actual").preset, "custom", "cambiar un color pasa a «personalizado»");
run("TEMA.restablecer()"); assert.equal(els["tema-dinamico"].textContent, ""); assert.equal(J("TEMA.actual").preset, "original");
assert.ok(removed.includes("--color-accent"), "limpia el color inline que dejaba la versión anterior");
run("TEMA.iniciar()"); assert.equal(J("TEMA.actual").preset, "original", "iniciar carga lo guardado");
run('TEMA.aplicarPreset("oceano")'); run("TEMA.iniciar()"); assert.equal(J("TEMA.actual").preset, "oceano", "y lo recupera tras «recargar»");
t("guardado: validación, migración del color anterior, preset/personalizado/restablecer y recarga");

// ── Modo ──
run('TEMA.setModo("light")'); assert.ok(!bodyCls.has("dark") && ls.BAZARIX_THEME_MODE === "light");
run('TEMA.setModo("dark")'); assert.ok(bodyCls.has("dark"));
sistemaOscuro = false; run('TEMA.setModo("auto")'); assert.ok(!bodyCls.has("dark") && ls.BAZARIX_THEME_MODE === "auto", "automático con el sistema en claro");
sistemaOscuro = true; run("TEMA.aplicarModoAlCuerpo()"); assert.ok(bodyCls.has("dark"), "automático con el sistema en oscuro");
run('TEMA.setModo("x")'); assert.equal(ls.BAZARIX_THEME_MODE, "dark", "un modo inválido vuelve a oscuro");
t("modo claro / oscuro / automático");

// ── Preferencias ──
assert.deepEqual(J("TEMA.prefs()"), { tamano: "normal", densidad: "comoda" });
run('TEMA.setPrefs({ tamano: "grande", densidad: "compacta" })');
assert.equal(doc.documentElement.style.fontSize, "18px"); assert.equal(doc.documentElement.dataset.densidad, "compacta");
run('TEMA.setPrefs({ tamano: "normal" })'); assert.ok(removed.includes("font-size"), "«Normal» deja que la app se adapte a la pantalla");
ls.BAZARIX_PREFS = JSON.stringify({ tamano: "enorme", densidad: 9 }); assert.deepEqual(J("TEMA.prefs()"), { tamano: "normal", densidad: "comoda" }, "valores inválidos");
t("preferencias de tamaño de texto y densidad");

// ── Pantalla de Configuración ──
const appState = { expositorView: "compact" };
const c2 = vm.createContext({ console, JSON, escapeHTML: (s) => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;"), document: { getElementById: (id) => els[id] || mkEl(id) },
  AppState: appState, StorageAdapter: { mode: () => "team" }, getActiveBazaar: () => ({ id: "b", name: "Bazar", color: "#3b82f6" }),
  teamConfig: () => ({ type: "demo" }), teamRoleFor: () => ({ rolNombre: "Admin" }), teamIsOwner: () => false,
  setActiveBazaarColor() {}, openBazaarColorModal() {}, setExpositorView(v) { appState.expositorView = v; }, saveState() {},
  showToast() {}, TEMA: run("TEMA") });
runTrustedCode(read("js/config.js"), c2);
const R = (c) => runTrustedCode(c, c2);
R("renderConfig()");
let h = els["config-body"].innerHTML;
for (const s of ["Apariencia", "Interfaz", "Datos y equipo", "Modo", "Paletas predeterminadas", "Colores de la interfaz", "Tonalidades", "Botón de ejemplo", "Restablecer colores", "cfg-c-principal", "Atardecer", "Neón frambuesa"]) assert.ok(h.includes(s), `Apariencia: falta ${s}`);
assert.equal(h.split('<button type="button" class="cfg-preset ').length - 1, P.length, "una tarjeta por paleta");
const quickColors = h.match(/id="cfg-quick-colors"[^>]*>([\s\S]*?)<\/div>/)?.[1] || "";
assert.equal((quickColors.match(/class="color-swatch/g) || []).length, 8, "la configuración conserva los colores rápidos de interfaz");
assert.equal((h.match(/class="color-swatch/g) || []).length, 16, "el bazar activo también conserva sus colores rápidos");
assert.ok(h.includes("Color del bazar activo") && h.includes("Más colores…"), "el color del bazar activo queda en Apariencia");
assert.equal((h.match(/class="cfg-tono"/g) || []).length, 15, "las tonalidades ocupan las 15 casillas");
assert.equal((h.match(/class="cfg-tono-code"/g) || []).length, 15, "cada tonalidad incluye su código de color");
assert.equal(R('_cfgColorCode("rgb(16, 185, 129)")'), "#10b981", "el RGB calculado se muestra en hexadecimal");
assert.equal(R('_cfgColorCode("rgba(16, 185, 129, 0.18)")'), "#10b9812e", "los colores translúcidos conservan su alfa en el código");
for (const s of ["Pagado", "Sin pagar", "Baneado", "Asistencia"]) assert.ok(h.includes(s), `falta la tonalidad ${s}`);
for (const [label, bg] of [["Pagado", "var(--color-paid-card)"], ["Sin pagar", "var(--color-unpaid-card)"], ["Baneado", "var(--color-banned)"], ["Asistencia", "var(--color-attendance-soft)"]]) {
  assert.ok(h.includes(`style="background:${bg};color:`), `${label} debe usar un color de la paleta`);
}
assert.ok(h.includes('cfgPreset(\'oceano\')') && /is-active[^>]*aria-pressed="true"[^>]*onclick="cfgPreset\('oceano'\)"/.test(h), "la paleta en uso aparece marcada");
assert.ok(h.includes("var(--color-accent)") && h.includes("var(--on-accent"), "las tonalidades usan las variables reales");
R("cfgPreset('neon-tropical')"); assert.equal(J("TEMA.actual").preset, "neon-tropical");
assert.ok(els["config-body"].innerHTML.includes("Neón tropical ✓"));
R("cfgColor('principal', '#ff0000')"); assert.equal(J("TEMA.actual").preset, "custom");
assert.ok(!els["cfg-presets"].innerHTML.includes("✓"), "al tocar un color ninguna paleta queda marcada");
assert.ok(els["cfg-tonos"].innerHTML.includes("Principal"), "y se actualizan las tonalidades sin redibujar los selectores de color");
R("cfgColor('principal', 'no-es-color')"); assert.equal(J("TEMA.actual").principal, "#ff0000", "un color inválido se ignora");
R("cfgColor('fondo', '#123456')"); assert.equal(J("TEMA.actual").fondo, "#123456");
R("cfgRestablecer()"); assert.equal(J("TEMA.actual").preset, "original");
R("cfgModo('light')"); assert.equal(ls.BAZARIX_THEME_MODE, "light");
t("Apariencia: paletas, colores, tonalidades, modo y restablecer");
R("cfgSetTab('interfaz')"); h = els["config-body"].innerHTML;
for (const s of ["Vista de Expositores", "Compacta", "Tamaño del texto", "Densidad", "Cómoda"]) assert.ok(h.includes(s), `Interfaz: falta ${s}`);
assert.ok(/class="active"[^>]*onclick="cfgVista\('compact'\)"/.test(h), "marca la vista actual");
R("cfgVista('list')"); assert.equal(appState.expositorView, "list");
R("cfgTamano('grande')"); assert.equal(J("TEMA.prefs()").tamano, "grande");
R("cfgDensidad('compacta')"); assert.equal(J("TEMA.prefs()").densidad, "compacta");
t("Interfaz: vista de Expositores, tamaño de texto y densidad");
R("cfgSetTab('datos')"); h = els["config-body"].innerHTML;
for (const s of ["Almacenamiento", "Sincronizar ahora", "Miembros y roles", "Respaldo", "Importar", "Aviso de privacidad", "exportarJSON()"]) assert.ok(h.includes(s), `Datos: falta ${s}`);
assert.ok(h.includes("Equipo (demo)") && h.includes("Admin"), "Datos y equipo muestra el tipo de conexión y el rol");
t("Datos y equipo: almacenamiento, respaldo y privacidad");

// ── Cableado ──
const html = readAppHtml();
const bootstrap = read("js/bootstrap.js");
assert.ok(html.lastIndexOf('rel="stylesheet"') < html.indexOf('src="js/tema.js"') && html.indexOf('src="js/tema.js"') < html.indexOf("</head>"), "tema.js va al final del <head>, después de las hojas de estilo");
assert.ok(html.includes('href="css/tema.css"') && bootstrap.includes('"js/config.js"') && html.includes('id="sec-config"') && html.includes("switchTab('config')"));
assert.ok(html.includes('id="btn-settings" onclick="switchTab(\'config\')"') && !html.includes('id="settings-menu"'), "el engrane abre Configuración sin duplicar preferencias");
assert.ok(html.indexOf("switchTab('categorias')") < html.indexOf("switchTab('config')"), "el engrane va junto a Catálogos");
assert.ok(!html.includes("BAZARIX_THEME_ACCENT"), "ya no queda el script viejo del color en el <head>");
assert.ok(read("js/bazaars.js").includes('"config"]') && read("js/config.js").includes("_refreshThemeDependents") && read("js/config.js").includes("TEMA.cambiar"));
["js/tema.js", "js/config.js", "css/tema.css"].forEach((f) => assert.ok(read("sw.js").includes(f), `${f} disponible sin conexión`));
const tcss = read("css/tema.css"); assert.equal(tcss.split("{").length, tcss.split("}").length);
assert.ok(tcss.includes(".canvas-mode-btn.active:not(.toggle-switch-btn)"), "los interruptores activos conservan el color legible sobre fondo transparente");
t("index.html, navegación, ui.js y service worker conectados");
console.log("\nTODO OK");
