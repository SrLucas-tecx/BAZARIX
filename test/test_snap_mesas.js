// Ajuste Snap al mover mesas:  node test/test_snap_mesas.js
const vm = require("node:vm");
const fs = require("node:fs");
const assert = require("node:assert/strict");

const tables = [
  { id: "anchor", x: 91, y: 99, w: 10, h: 10 },
  { id: "group", x: 100, y: 100, w: 10, h: 10 },
  { id: "fixed", x: 300, y: 300, w: 10, h: 10 },
];
const context = vm.createContext({
  tables,
  getActiveTables: () => tables,
  getActiveBazaar: () => ({}),
});
vm.runInContext(fs.readFileSync("js/canvas.js", "utf8"), context, { filename: "canvas.js" });

assert.equal(vm.runInContext("bazaarCanvas.snapTables", context), true, "Snap está activo por defecto");
vm.runInContext("bazaarCanvas.snapDraggedTable(tables[0])", context);
assert.deepEqual([tables[0].x, tables[0].y], [90, 100], "alinea la mesa con la mesa cercana");

tables[0].x = 91;
tables[0].y = 99;
vm.runInContext("bazaarCanvas.snapDraggedTable(tables[0], new Set(['anchor', 'group']))", context);
assert.deepEqual([tables[0].x, tables[0].y], [91, 99], "no usa como referencia otra mesa del grupo que se mueve");

vm.runInContext("bazaarCanvas.snapTables = false", context);
vm.runInContext("bazaarCanvas.snapDraggedTable(tables[0])", context);
assert.deepEqual([tables[0].x, tables[0].y], [91, 99], "desactivar Snap conserva la posición libre");

const snapToggle = fs.readFileSync("js/canvas_helpers.js", "utf8").match(/function toggleSnapTables\(\) \{[\s\S]*?\n\}/);
assert.ok(snapToggle, "existe el control de Snap");
const button = {
  active: false,
  attrs: {},
  classList: { toggle(_name, active) { button.active = active; } },
  setAttribute(name, value) { button.attrs[name] = value; },
};
const snapState = { snapTables: true };
const notices = [];
const toggleContext = vm.createContext({
  bazaarCanvas: snapState,
  document: { getElementById: () => button },
  showToast: (message) => notices.push(message),
});
vm.runInContext(`${snapToggle[0]}\ntoggleSnapTables();`, toggleContext);
assert.equal(snapState.snapTables, false, "el control permite apagar Snap");
assert.equal(button.attrs["aria-pressed"], "false", "el control anuncia su estado apagado");
vm.runInContext("toggleSnapTables()", toggleContext);
assert.equal(snapState.snapTables, true, "el control permite volver a activar Snap");
assert.equal(button.active, true, "el indicador visual acompaña el estado activo");
console.log("TODO OK");
