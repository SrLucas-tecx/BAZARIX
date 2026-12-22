// Buscador de expositores del plano:  node test/test_plano_busqueda.js
const vm = require("node:vm");
const fs = require("node:fs");
const assert = require("node:assert/strict");

const elements = {};
const makeElement = (tag, id = "") => {
  const classes = new Set();
  return {
    tagName: tag, id, value: "", textContent: "", innerHTML: "", style: {}, children: [], attrs: {}, listeners: {},
    addEventListener(type, callback) { this.listeners[type] = callback; },
    setAttribute(name, value) { this.attrs[name] = value; },
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
    focus() { this.focused = true; },
    classList: {
      add(name) { classes.add(name); }, remove(name) { classes.delete(name); },
      contains(name) { return classes.has(name); },
      toggle(name, active) { if (active) classes.add(name); else classes.delete(name); },
    },
  };
};
const getElement = (id) => (elements[id] ||= makeElement("div", id));
const floor1 = { id: "f1", tables: [] };
const floor2 = { id: "f2", tables: [{ id: "t1", name: "Mesa 1", x: 200, y: 150, w: 100, h: 60, exhibitorId: "e1" }] };
let activeFloor = floor1;
const bazaar = { expositores: [{ id: "e1", negocio: "Velas", nombre: "Ana" }], floors: [floor1, floor2] };
const viewport = { insertAdjacentHTML(_position, html) { this.html = html; } };
const toolbarGroup = { insertAdjacentHTML() {} };
const notices = [];
const canvas = {
  canvas: { width: 900, height: 560 }, scale: 1, panX: 0, panY: 0, ctx: null, mode: "select",
  handleMouseDown() {}, handleMouseMove() {}, handleMouseUp() {}, handleDoubleClick() {}, render() {},
  getCanvasCoords() { return { worldX: 0, worldY: 0 }; },
};
const ctx = vm.createContext({
  document: {
    body: { classList: { contains: () => false } },
    getElementById: getElement,
    createElement: (tag) => makeElement(tag),
    querySelector(selector) {
      if (selector === ".map-viewport") return viewport;
      return toolbarGroup;
    },
    addEventListener() {},
  },
  window: { setTimeout: (callback) => callback(), renderChecklist() {} },
  bazaarCanvas: canvas,
  getActiveBazaar: () => bazaar,
  getActiveFloor: () => activeFloor,
  getActiveTables: () => activeFloor.tables,
  getPixelsPerMeter: () => 100,
  tableSlotOf: (table, exhibitorId) => table.exhibitorId === exhibitorId ? 1 : 0,
  getExpositorPlanoColor: () => "#0284c7",
  switchFloor: (floorId) => { activeFloor = bazaar.floors.find((floor) => floor.id === floorId); },
  showToast: (message) => notices.push(message),
});
vm.runInContext(fs.readFileSync("js/plano_extra.js", "utf8"), ctx, { filename: "plano_extra.js" });

getElement("plano-buscar-open").onclick();
assert.ok(getElement("modal-plano-buscar").classList.contains("open"), "el botón abre el popup");
assert.equal(getElement("plano-buscar-search").focused, true, "el foco va al campo de búsqueda");
assert.equal(getElement("plano-buscar-list").children.length, 1, "el popup muestra expositores seleccionables");

const input = getElement("plano-buscar-search");
input.value = "ana";
input.listeners.input();
const result = getElement("plano-buscar-list").children[0];
assert.equal(result.children[1].children[0].textContent, "Velas");
result.listeners.click();
assert.equal(activeFloor.id, "f2", "elegir un expositor cambia al piso donde tiene mesas");
assert.equal(canvas.scale, 1.5, "el plano se encuadra en las mesas del expositor");
assert.ok(!getElement("modal-plano-buscar").classList.contains("open"), "el popup se cierra al elegir");
assert.ok(notices[0].includes("Mesa 1"), "se informa la ubicación seleccionada");
console.log("TODO OK");
