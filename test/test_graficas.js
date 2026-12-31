// Resumen y detalles de las gráficas: node test/test_graficas.js
const vm = require("node:vm");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { readAppHtml } = require("./html");
const read = (path) => fs.readFileSync(path, "utf8");

const elements = {}, documentListeners = {}, charts = [];
const document = {
  activeElement: null,
  documentElement: {},
  getElementById(id) { return elements[id] || null; },
  addEventListener(type, listener) { documentListeners[type] = listener; },
};
const makeElement = (id) => {
  const classes = new Set();
  return (elements[id] = {
    id, hidden: false, textContent: "", innerHTML: "", style: {}, attributes: {}, listeners: {},
    classList: {
      add: (value) => classes.add(value),
      remove: (value) => classes.delete(value),
      contains: (value) => classes.has(value),
    },
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(type, listener) { this.listeners[type] = listener; },
    focus() { document.activeElement = this; },
  });
};

[
  "chart-categorias", "chart-categorias-empty", "chart-pagos", "chart-pagos-empty",
  "chart-pagos-paid-amount", "chart-pagos-paid-share", "chart-pagos-pending-amount", "chart-pagos-pending-share",
  "chart-asistencia-value", "chart-asistencia-count", "chart-asistencia-track", "chart-asistencia-bar", "chart-asistencia-note",
  "chart-confirmacion-value", "chart-confirmacion-count", "chart-confirmacion-track", "chart-confirmacion-bar", "chart-confirmacion-note",
  "modal-chart-details", "chart-details-title", "chart-details-content", "chart-details-close",
].forEach(makeElement);

function MockChart(canvas, config) {
  this.canvas = canvas;
  this.config = config;
  this.destroyed = false;
  charts.push(this);
}
MockChart.prototype.destroy = function () { this.destroyed = true; };

const categories = [
  { id: "c1", nombre: "Alpha <img src=x onerror=alert(1)>", emoji: "🎨", color: "#112233" },
  { id: "c2", nombre: "Beta", emoji: "🎭", color: "#223344" },
  { id: "c3", nombre: "Gamma", emoji: "🎵", color: "#334455" },
  { id: "c4", nombre: "Delta", emoji: "🧶", color: "#445566" },
  { id: "c5", nombre: "Epsilon", emoji: "📚", color: "#556677" },
  { id: "c6", nombre: "Zeta", emoji: "🪴", color: "#667788" },
];
let bazaar = {
  expositores: [
    { categoria: "c1", costo: 100, pagado: true },
    { categoria: "c1", costo: 50, pagado: false },
    { categoria: "c1", costo: 25, pagado: true },
    { categoria: "c2", costo: 75, pagado: false },
    { categoria: "c2", costo: 50, pagado: true },
    { categoria: "c3", costo: 100, pagado: false },
    { categoria: "c4", costo: 100, pagado: true },
    { categoria: "c5", costo: 100, pagado: false },
    { categoria: "c6", costo: 100, pagado: true },
  ],
  invitados: [
    { asistio: true, confirmado: true },
    { asistio: true, confirmado: true },
    { asistio: true, confirmado: false },
    { asistio: false, confirmado: false },
  ],
};

const ctx = vm.createContext({
  Chart: MockChart,
  document,
  console,
  getActiveBazaar: () => bazaar,
  getCategoriasPrincipales: () => categories,
  getAccentColor: () => "#0d9488",
  formatCurrency: (value) => `$${Number(value).toFixed(2)}`,
  escapeHTML: (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;"),
  getComputedStyle: () => ({ getPropertyValue: () => "" }),
  openModal: (id) => elements[id].classList.add("open"),
  closeModal: (id) => elements[id].classList.remove("open"),
});
vm.runInContext(read("js/metricas.js"), ctx, { filename: "metricas.js" });
vm.runInContext(read("js/charts.js"), ctx, { filename: "charts.js" });
const run = (source) => vm.runInContext(source, ctx);

const trigger = makeElement("trigger");
document.activeElement = trigger;
run("updateCharts()");

assert.equal(charts.length, 2, "solo las categorías y los pagos usan gráficas Chart.js");
assert.equal(charts[0].config.type, "bar");
assert.equal(charts[0].config.options.indexAxis, "y");
assert.deepEqual(JSON.parse(JSON.stringify(charts[0].config.data.labels)), ["Alpha <img src=x oner…", "Beta", "Delta", "Epsilon", "Gamma", "Otras"]);
assert.deepEqual(JSON.parse(JSON.stringify(charts[0].config.data.datasets[0].data)), [3, 2, 1, 1, 1, 1]);
assert.equal(charts[1].config.type, "bar");
assert.deepEqual(JSON.parse(JSON.stringify(charts[1].config.data.datasets.map((dataset) => dataset.data[0]))), [375, 325]);
assert.equal(elements["chart-pagos-paid-amount"].textContent, "$375.00");
assert.equal(elements["chart-pagos-paid-share"].textContent, "54%");
assert.equal(elements["chart-pagos-pending-share"].textContent, "46%");
assert.equal(elements["chart-asistencia-value"].textContent, "75%");
assert.equal(elements["chart-asistencia-count"].textContent, "3 de 4 invitados");
assert.equal(elements["chart-asistencia-note"].textContent, "3 asistieron; 1 no asistió.");
assert.equal(elements["chart-asistencia-track"].attributes["aria-valuenow"], "75");
assert.equal(elements["chart-confirmacion-value"].textContent, "50%");
assert.equal(elements["chart-confirmacion-note"].textContent, "2 confirmaron; 2 sin confirmar.");
console.log("  ✓ barras de categorías y pagos, porcentajes y asistencia con datos");

run("openChartDetails('categorias')");
assert.equal(elements["chart-details-title"].textContent, "Detalle: expositores por categoría");
assert.ok(elements["chart-details-content"].innerHTML.includes("Alpha &lt;img src=x onerror=alert(1)&gt;"), "los nombres se escapan en el detalle");
assert.ok(!elements["chart-details-content"].innerHTML.includes("<img src=x"), "el texto de categoría no se interpreta como HTML");
assert.ok(elements["chart-details-content"].innerHTML.includes("% ingresos"));
assert.equal(document.activeElement, elements["chart-details-close"], "el foco va al botón para cerrar");
run("closeChartDetails()");
assert.equal(elements["modal-chart-details"].classList.contains("open"), false);
assert.equal(document.activeElement, trigger, "al cerrar se restaura el foco al botón que abrió el detalle");
run("openChartDetails('pagos')");
assert.ok(elements["chart-details-content"].innerHTML.includes("$375.00"));
assert.ok(elements["chart-details-content"].innerHTML.includes("4 expositores"));
documentListeners.keydown({ key: "Escape" });
assert.equal(elements["modal-chart-details"].classList.contains("open"), false, "Escape cierra el detalle");
console.log("  ✓ modal reutilizable, cifras detalladas, escape seguro y foco accesible");

bazaar = { expositores: [], invitados: [] };
run("updateCharts()");
assert.ok(charts.slice(0, 2).every((chart) => chart.destroyed), "se destruyen las gráficas anteriores al actualizar");
assert.equal(charts.length, 2, "no se crean gráficas vacías");
assert.equal(elements["chart-categorias"].hidden, true);
assert.equal(elements["chart-categorias-empty"].textContent, "Aún no hay expositores con categoría asignada.");
assert.equal(elements["chart-pagos"].hidden, true);
assert.equal(elements["chart-pagos-empty"].textContent, "Aún no hay montos de expositores para comparar.");
assert.equal(elements["chart-asistencia-value"].textContent, "0%");
assert.equal(elements["chart-asistencia-track"].attributes["aria-valuenow"], "0");
console.log("  ✓ estados vacíos y actualización sin gráficas obsoletas");

const html = readAppHtml();
for (const type of ["categorias", "pagos", "asistencia", "confirmacion"]) {
  assert.ok(html.includes(`openChartDetails('${type}')`), `la tarjeta ${type} tiene acceso al detalle`);
}
assert.ok(html.includes('role="dialog"') && html.includes('id="modal-chart-details"'));
assert.ok(!html.includes('id="resumen-categorias"'), "el desglose financiero se consulta desde el detalle y no satura el resumen");
console.log("  ✓ tarjetas enlazadas al modal y resumen principal despejado");
console.log("\nTODO OK");
