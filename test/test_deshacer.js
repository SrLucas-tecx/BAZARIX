// Evita que eventos de teclado sin key interrumpan el inicializador de deshacer.
const vm = require("node:vm");
const fs = require("node:fs");
const assert = require("node:assert/strict");

const listeners = {};
const context = vm.createContext({
  window: { saveState() { return true; }, renderChecklist() {} },
  document: {
    activeElement: null,
    body: { classList: { contains: () => false } },
    addEventListener(name, callback) { listeners[name] = callback; },
    getElementById: () => null,
    querySelector: () => null,
  },
  AppState: { bazaars: {} },
  TeamAdapter: { applyRemote() {} },
  getActiveBazaar: () => null,
});

vm.runInContext(fs.readFileSync("js/deshacer.js", "utf8"), context, { filename: "deshacer.js" });
assert.equal(typeof listeners.keydown, "function", "registra el atajo de teclado");
assert.doesNotThrow(() => listeners.keydown({}), "ignora un evento que no trae key");
assert.doesNotThrow(() => listeners.keydown({ key: "z", ctrlKey: true }), "tolera teclas cuando no está abierto el plano");

console.log("TODO OK: atajos de deshacer");
