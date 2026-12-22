// Bloqueo del zoom del plano:  node test/test_zoom_lock.js
const vm = require("node:vm");
const fs = require("node:fs");
const assert = require("node:assert/strict");

const controls = new Map();
const button = (id) => {
  if (!controls.has(id)) {
    const classes = new Set();
    controls.set(id, {
      id, disabled: false, textContent: "", title: "", attrs: {},
      classList: { toggle(name, active) { if (active) classes.add(name); else classes.delete(name); }, contains(name) { return classes.has(name); } },
      setAttribute(name, value) { this.attrs[name] = value; },
    });
  }
  return controls.get(id);
};
const canvas = { scale: 1, panX: 12, panY: -8, zoomLocked: false, render() {} };
const notices = [];
const helpers = fs.readFileSync("js/canvas_helpers.js", "utf8");
const functions = ["zoomBazaar", "resetBazaarZoom", "toggleZoomLock"].map((name) => {
  const found = helpers.match(new RegExp(`function ${name}\\([^)]*\\) \\{[\\s\\S]*?\\n\\}`));
  assert.ok(found, `${name} está disponible`);
  return found[0];
});
const context = vm.createContext({
  bazaarCanvas: canvas,
  document: { getElementById: button },
  showToast: (message) => notices.push(message),
  Math,
});
vm.runInContext(functions.join("\n"), context);

vm.runInContext("zoomBazaar(0.5)", context);
assert.equal(canvas.scale, 1.5, "el zoom funciona antes de bloquearlo");
vm.runInContext("toggleZoomLock()", context);
assert.equal(canvas.zoomLocked, true, "el control activa el bloqueo");
assert.equal(button("btn-zoom-lock").attrs["aria-pressed"], "true");
assert.equal(button("btn-zoom-lock").textContent, "🔒");
["btn-zoom-in", "btn-zoom-reset", "btn-zoom-out"].forEach((id) => assert.equal(button(id).disabled, true));

vm.runInContext("zoomBazaar(0.5); resetBazaarZoom()", context);
assert.deepEqual([canvas.scale, canvas.panX, canvas.panY], [1.5, 12, -8], "el zoom y su reinicio no cambian la vista bloqueada");
vm.runInContext("toggleZoomLock(); zoomBazaar(0.5); resetBazaarZoom()", context);
assert.deepEqual([canvas.scale, canvas.panX, canvas.panY], [1, 0, 0], "al desbloquear vuelven los controles de zoom");
assert.ok(notices.some((message) => message.includes("bloqueado")));
console.log("TODO OK");
