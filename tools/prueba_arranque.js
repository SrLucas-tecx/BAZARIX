// Prueba de arranque (opcional): abre index.html completo en un navegador simulado y recorre Configuración.
// Requiere:  npm install --no-save jsdom      Uso:  node tools/prueba_arranque.js [ruta/index.html]
// No sustituye probar en un navegador real: no ve colores ni diseño, solo que cargue y funcione.
const { JSDOM, VirtualConsole } = require("jsdom");
const path = require("path");
const errors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", (e) => { const m = String(e.message || e); if (!/Not implemented|Could not load|getContext|ENOTFOUND|EAI_AGAIN|fetch failed|Failed to load|net::/.test(m)) errors.push("jsdomError: " + m.slice(0, 200) + (e.detail ? " | " + String(e.detail.stack || e.detail).split("\n").slice(0,3).join(" / ") : "")); });
vc.on("error", (...a) => errors.push("console.error: " + a.join(" ").slice(0, 200)));
JSDOM.fromFile(path.resolve(process.argv[2] || "index.html"), { runScripts: "dangerously", resources: "usable", pretendToBeVisual: true, virtualConsole: vc,
  beforeParse(w) { const mem = {}; Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } } }); w.matchMedia = w.matchMedia || (() => ({ matches: true, addEventListener() {} })); w.HTMLCanvasElement.prototype.getContext = () => null; w.scrollTo = () => {}; w.URL.createObjectURL = () => "blob:x"; } })
.then((dom) => new Promise((res) => {
  const w = dom.window, d = w.document;
  const ok = (c, m) => console.log(c ? "  ✓" : "  ✗ FALLA:", m);
  setTimeout(() => {
    ok(errors.length === 0, "arranque sin errores de JavaScript" + (errors.length ? " → " + errors.join(" || ") : ""));
    ok(!!d.getElementById("iconos-sprite"), "sprite de iconos inyectado");
    ok(d.querySelectorAll("svg.ico-i").length > 20, "iconos Lucide en la interfaz (" + d.querySelectorAll("svg.ico-i").length + ")");
    ok(!!d.getElementById("tema-dinamico"), "motor de tema activo (hoja dinámica)");
    w.switchTab("config");
    ok(d.getElementById("sec-config").classList.contains("active"), "switchTab('config') abre la pantalla");
    ok(d.querySelectorAll(".cfg-preset").length === 11, "11 paletas en pantalla");
    w.cfgPreset("neon-frambuesa");
    const css = d.getElementById("tema-dinamico").textContent;
    ok(css.includes("--color-accent") && css.includes("--dark-bg"), "elegir una paleta aplica los colores");
    ok(d.title && JSON.parse(w.localStorage.getItem("BAZARIX_TEMA")).preset === "neon-frambuesa", "y se guarda");
    ok(d.querySelector(".cfg-preset.is-active strong").textContent.includes("Neón"), "la paleta activa queda marcada");
    w.cfgModo("light"); ok(!d.body.classList.contains("dark"), "modo claro");
    w.cfgModo("dark"); ok(d.body.classList.contains("dark"), "modo oscuro");
    w.cfgColor("principal", "#3b82f6"); ok(JSON.parse(w.localStorage.getItem("BAZARIX_TEMA")).principal === "#3b82f6" && w.getAccentColor().length >= 4, "el color rápido se configura desde Apariencia");
    ok(!d.getElementById("settings-menu") && d.getElementById("btn-settings").getAttribute("onclick") === "switchTab('config')", "el engrane abre Configuración sin una tarjeta emergente");
    w.cfgSetTab("interfaz"); w.cfgDensidad("compacta"); ok(d.documentElement.dataset.densidad === "compacta", "densidad compacta");
    w.cfgTamano("grande"); ok(d.documentElement.style.fontSize === "18px", "texto grande");
    w.cfgSetTab("datos"); ok(d.getElementById("config-body").textContent.includes("Almacenamiento"), "pestaña Datos y equipo");
    w.cfgRestablecer(); ok(d.getElementById("tema-dinamico").textContent === "", "restablecer vuelve al diseño original");
    const nav = [...d.querySelectorAll(".nav-global .nav-item")].map((b) => b.getAttribute("onclick"));
    ok(nav.indexOf("switchTab('config')") === nav.indexOf("switchTab('categorias')") + 1, "el engrane queda justo después de Catálogos");
    ok(errors.length === 0, "sin errores tras usar la configuración" + (errors.length ? " → " + errors.slice(0,3).join(" || ") : ""));
    res();
  }, 3000);
}));
