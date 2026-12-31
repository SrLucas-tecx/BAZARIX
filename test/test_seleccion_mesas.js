// Selección y movimiento de varias mesas:  node test/test_seleccion_mesas.js
const vm = require("node:vm");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { readAppHtml } = require("./html");

const elements = {};
const makeElement = (id) => {
  if (elements[id]) return elements[id];
  const classes = new Set();
  elements[id] = {
    id, value: "", textContent: "", innerHTML: "", hidden: false, selectedIndex: -1, style: {}, children: [],
    attrs: {}, listeners: {}, addEventListener(name, callback) { this.listeners[name] = callback; }, setAttribute(name, value) { this.attrs[name] = value; }, focus() {},
    dispatchEvent() { return true; },
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
    querySelector(selector) {
      if (selector === ".table-owner-picker-value") {
        this.label = this.label || { textContent: "" };
        return this.label;
      }
      return { textContent: "" };
    },
    classList: {
      add(name) { classes.add(name); }, remove(name) { classes.delete(name); },
      toggle(name, active) { if (active) classes.add(name); else classes.delete(name); },
      contains(name) { return classes.has(name); },
    },
  };
  return elements[id];
};
const tables = [
  { id: "t1", name: "A-01", x: 0, y: 0, w: 10, h: 10 },
  { id: "t2", name: "A-02", x: 20, y: 0, w: 10, h: 10 },
  { id: "t3", name: "B-01", x: 40, y: 0, w: 10, h: 10 },
  { id: "t4", name: "C-01", x: 60, y: 0, w: 10, h: 10 },
];
let baseMouseDowns = 0;
const categories = [
  { id: "cat1", nombre: "Comida", emoji: "🍲" },
  { id: "cat2", nombre: "Hogar", emoji: "🏠" },
];
const insertedMarkup = [];
let createdElementId = 0;
const canvas = {
  mode: "select", selectedTableId: null, selectedElementId: null, selectedZoneId: null,
  snapTables: false,
  canvas: { style: { cursor: "grab" } },
  handleMouseDown() { baseMouseDowns++; }, handleMouseMove() {}, handleMouseUp() {}, handleDoubleClick() {}, render() {},
  setMode(mode) { this.mode = mode; },
  getCanvasCoords(event) { return { worldX: event.worldX, worldY: event.worldY }; },
  isPointInsideTable(table, x, y) { return x >= table.x && x <= table.x + table.w && y >= table.y && y <= table.y + table.h; },
};
const bazaar = { expositores: [] };
const ctx = vm.createContext({
  console, document: {
    body: { classList: { contains: () => false } },
    getElementById: makeElement,
    createElement(tagName) {
      const element = makeElement(`created-${++createdElementId}`);
      element.tagName = tagName.toUpperCase();
      return element;
    },
    querySelector: () => ({ insertAdjacentHTML(_position, html) { insertedMarkup.push(html); } }),
    querySelectorAll: () => [],
    addEventListener() {},
  },
  window: { renderChecklist() {}, setTimeout(callback) { callback(); } },
  bazaarCanvas: canvas,
  getActiveBazaar: () => bazaar,
  getActiveFloor: () => ({}),
  getActiveTables: () => tables,
  allTablesOf: () => tables,
  floorDiaId: () => "day",
  getCategoriasPrincipales: () => categories,
  tableOwnerIds: (table) => [table.exhibitorId, table.exhibitorId2].filter(Boolean),
  saveState() {},
  syncAllTableAssignments() {},
  renderAll() {},
  getExpositorRequestedTableCount(exp) { return exp.requested; },
  getExpositorTableIds(exp) { return tables.filter((table) => [table.exhibitorId, table.exhibitorId2].includes(exp.id)).map((table) => table.id); },
  tableDiaId() { return "day"; },
  expositorParticipaEnDia() { return true; },
  escapeHTML(value) { return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]); },
  showToast() {},
  appConfirm: async () => true,
});
vm.runInContext(fs.readFileSync("js/seleccion.js", "utf8"), ctx, { filename: "seleccion.js" });

ctx.window.toggleMultiTableSelection();
assert.equal(elements["btn-select-multiple"].attrs["aria-pressed"], "true", "el botón activa la selección múltiple");
canvas.handleMouseDown({ button: 0, worldX: 5, worldY: 5 });
canvas.handleMouseUp({});
canvas.handleMouseDown({ button: 0, worldX: 25, worldY: 5 });
canvas.handleMouseUp({});
assert.deepEqual(tables.slice(0, 2).map(({ x, y }) => [x, y]), [[0, 0], [20, 0]], "seleccionar no mueve las mesas");
canvas.handleMouseDown({ button: 0, worldX: 25, worldY: 5 });
canvas.handleMouseUp({});
canvas.handleMouseDown({ button: 0, worldX: 10, worldY: 5 });
canvas.handleMouseMove({ worldX: 15, worldY: 5 });
canvas.handleMouseUp({});
assert.deepEqual(tables.slice(0, 2).map(({ x, y }) => [x, y]), [[5, 0], [20, 0]], "quitar una mesa de la selección evita que se mueva con el grupo");
canvas.snapTables = true;
canvas.snapDraggedTable = (table) => { table.x += 2; table.y += 3; return { x: 2, y: 3 }; };
canvas.handleMouseDown({ button: 0, worldX: 25, worldY: 5 });
canvas.handleMouseUp({});
canvas.handleMouseDown({ button: 0, worldX: 35, worldY: -5 });
canvas.handleMouseMove({ worldX: 55, worldY: 15 });
canvas.handleMouseUp({});

canvas.handleMouseDown({ button: 0, worldX: 10, worldY: 5, shiftKey: false });
canvas.handleMouseMove({ worldX: 20, worldY: 10 });
canvas.handleMouseUp({});
assert.deepEqual(tables.slice(0, 3).map(({ x, y }) => [x, y]), [[17, 8], [32, 8], [52, 8]], "Snap mantiene la alineación del grupo al mover varias mesas");
assert.deepEqual([tables[3].x, tables[3].y], [60, 0], "el grupo no mueve mesas fuera de la selección");

ctx.window.toggleMultiTableSelection();
assert.equal(elements["btn-select-multiple"].attrs["aria-pressed"], "false", "se puede salir del modo múltiple sin perder el grupo");
canvas.handleMouseDown({ button: 0, worldX: 65, worldY: 5, shiftKey: false });
canvas.handleMouseUp({});
assert.equal(baseMouseDowns, 1, "un clic normal fuera del grupo conserva el movimiento individual");
ctx.window.toggleMultiTableSelection();
canvas.handleMouseDown({ button: 0, worldX: 65, worldY: 5 });
canvas.handleMouseUp({});
canvas.setMode("zone");
assert.equal(elements["btn-select-multiple"].attrs["aria-pressed"], "false", "al cambiar de modo se desactiva el botón");
const html = readAppHtml();
assert.ok(!html.includes('data-mode="move"'), "no hay un modo Mover separado");
assert.ok(html.includes('id="btn-snap-tables" aria-pressed="true"'), "Snap aparece activo por defecto junto a Numerar");
assert.ok(html.indexOf('id="btn-snap-tables"') < html.indexOf("autoNumberTables()"), "Snap está junto a Numerar");
assert.ok(html.includes('id="btn-select-multiple"'), "el botón Seleccionar varias está junto a Seleccionar");
assert.ok(html.includes('id="modal-category-assignment-summary"'), "el popup de resumen está en la página");
assert.ok(insertedMarkup[0].includes('id="sel-asignar"><span class="assignment-button-label">Asignar selección</span></button>'), "el botón de asignación solo muestra su etiqueta alineada");
assert.ok(insertedMarkup[0].includes('id="sel-resumen"'), "el botón Resumen está junto a la asignación");
assert.ok(html.includes('id="exp-categoria-picker"') && html.includes('id="exp-categoria" class="table-owner-native-select"'), "la categoría del expositor usa el selector popup y conserva el campo nativo");
assert.ok(html.includes('id="exp-asignar-mesa-ahora"') && html.includes('id="exp-table-assignment-content" hidden'), "el switch conserva oculta inicialmente la sección de mesas");
assert.ok(html.indexOf('id="exp-ocultar-ocupadas"') < html.indexOf('id="exp-table-assignment-content"'), "Ocultar mesas ocupadas permanece visible fuera de la sección plegable");

Object.assign(tables[0], { exhibitorId: "exp1" });
Object.assign(tables[1], { exhibitorId: "exp1" });
Object.assign(tables[2], { exhibitorId: "exp2", exhibitorId2: "exp3", shared: true });
Object.assign(tables[3], { exhibitorId: "other" });
bazaar.expositores = [
  { id: "exp1", categoria: "cat1", negocio: "Alfa", requested: 2 },
  { id: "exp2", categoria: "cat1", negocio: "Beta", mesaTipo: "media", requested: 1 },
  { id: "exp3", categoria: "cat1", negocio: "Gamma", mesaTipo: "media", requested: 1 },
  { id: "exp4", categoria: "cat1", negocio: "Delta", requested: 2 },
  { id: "other", categoria: "cat2", negocio: "Otra categoría", requested: 1 },
];
elements["sel-categoria"].value = "cat1";
elements["sel-resumen"].onclick();
assert.equal(elements["assignment-summary-category"].value, "all", "el resumen abre con todas las categorías");
assert.ok(elements["category-assignment-summary-totals"].innerHTML.includes("5 / 7"), "el resumen general totaliza todas las categorías");
assert.ok(elements["category-assignment-summary-list"].innerHTML.includes("Otra categoría"), "el resumen general incluye expositores de otras categorías");
elements["assignment-summary-category"].value = "cat1";
elements["assignment-summary-category"].listeners.change();
assert.ok(elements["category-assignment-summary-totals"].innerHTML.includes("4 / 6"), "el resumen totaliza espacios asignados frente a solicitados");
assert.ok(elements["category-assignment-summary-totals"].innerHTML.includes(">2</strong>"), "el resumen totaliza espacios pendientes");
assert.ok(elements["category-assignment-summary-list"].innerHTML.includes("A-01, A-02"), "el resumen muestra las mesas ya asignadas");
assert.ok(elements["category-assignment-summary-list"].innerHTML.includes("Faltan 2"), "el resumen muestra lo que falta por expositor");
assert.ok(!elements["category-assignment-summary-list"].innerHTML.includes("Otra categoría"), "el resumen solo incluye la categoría seleccionada");
assert.equal(elements["modal-category-assignment-summary"].classList.contains("open"), true, "el botón abre el popup");
elements["category-assignment-summary-close"].onclick();
assert.equal(elements["modal-category-assignment-summary"].classList.contains("open"), false, "el popup se puede cerrar");

makeElement("exp-categoria");
makeElement("exp-categoria-picker");
elements["exp-categoria"].value = "";
ctx.window.openCategoryPicker("exp-categoria", "exp-categoria-picker");
assert.equal(elements["category-picker-subtitle"].textContent, "Elige una categoría para el expositor o déjalo sin categoría.");
assert.equal(elements["category-picker-list"].children.length, 3, "el popup del expositor incluye Sin categoría y las categorías reales");
elements["category-picker-list"].children[0].listeners.click();
assert.equal(elements["exp-categoria"].value, "", "se puede dejar el expositor sin categoría");
ctx.window.openCategoryPicker("exp-categoria", "exp-categoria-picker");
elements["category-picker-list"].children[1].listeners.click();
assert.equal(elements["exp-categoria"].value, "cat1", "el popup asigna la categoría escogida al expositor");
assert.equal(elements["exp-categoria-picker"].label.textContent, "🍲 Comida", "el botón muestra la categoría elegida");

const modales = fs.readFileSync("js/modales.js", "utf8");
const tableSectionToggle = modales.match(/function toggleExpositorTableSection\([^)]*\) \{[\s\S]*?\n\}/);
assert.ok(tableSectionToggle, "existe la acción del switch de mesas");
vm.runInContext(tableSectionToggle[0], ctx);
vm.runInContext("toggleExpositorTableSection(true)", ctx);
assert.equal(elements["exp-table-assignment-content"].hidden, false, "el switch muestra la sección de mesas");
assert.equal(elements["exp-table-assignment-content"].classList.contains("is-visible"), true, "la sección obtiene la clase de animación");
vm.runInContext("toggleExpositorTableSection(false)", ctx);
assert.equal(elements["exp-table-assignment-content"].hidden, true, "el switch oculta solo la sección de mesas");
console.log("TODO OK");
