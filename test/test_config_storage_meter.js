// Medidor del almacenamiento de BAZARIX:  node test/test_config_storage_meter.js
const vm = require("node:vm");
const fs = require("node:fs");
const assert = require("node:assert/strict");

const text = { textContent: "" };
const meter = { hidden: true, attrs: {}, setAttribute(name, value) { this.attrs[name] = value; } };
const fill = { style: {} };
const elements = {
  "cfg-storage-usage-text": text,
  "cfg-storage-meter": meter,
  "cfg-storage-meter-fill": fill,
};
const context = vm.createContext({
  console,
  module: { exports: {} },
  document: { getElementById: (id) => elements[id] || null },
  navigator: { storage: { estimate: async () => ({ usage: 30 * 1024 ** 2, quota: 100 * 1024 ** 2 }) } },
});
vm.runInContext(fs.readFileSync("js/config.js", "utf8"), context);

(async () => {
  await vm.runInContext("_cfgActualizarUsoAlmacenamiento()", context);
  assert.equal(text.textContent, "30 MB de 100 MB (30.0%)");
  assert.equal(fill.style.width, "30%");
  assert.equal(meter.attrs["aria-valuenow"], "30.0");
  assert.equal(meter.hidden, false);
  assert.equal(vm.runInContext("_cfgFormatoBytes(1536)", context), "1.5 KB");

  context.navigator = {};
  text.textContent = "";
  meter.hidden = true;
  await vm.runInContext("_cfgActualizarUsoAlmacenamiento()", context);
  assert.match(text.textContent, /no disponible/i);
  assert.equal(meter.hidden, true);

  console.log("TODO OK: medidor de almacenamiento local");
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
