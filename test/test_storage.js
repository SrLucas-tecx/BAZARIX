// Prueba de storage.js sin navegador: node test/test_storage.js
const vm = require("node:vm");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const read = (path) => fs.readFileSync(path, "utf8");
const store = {};
const seen = [];
const context = vm.createContext({
  console, Date, Math, JSON, setTimeout, clearTimeout, Promise, navigator: { onLine: true }, __seen: seen,
  localStorage: {
    getItem: (key) => (key in store ? store[key] : null),
    setItem: (key, value) => { store[key] = String(value); },
    removeItem: (key) => { delete store[key]; },
  },
});
["js/storage.js", "js/team_core.js", "js/state.js", "js/sync_rows.js"]
  .forEach((path) => vm.runInContext(read(path), context, { filename: path }));

const run = (code) => vm.runInContext(code, context);
const json = (expression) => JSON.parse(run(`JSON.stringify(${expression})`));
const STORAGE_KEY = "EXPOSITORES_APP_STATE", TEAM_CACHE_KEY = "EXPOSITORES_APP_STATE__team";

(async () => {
  run("Sync.on((status) => __seen.push(status.status))");

  // local
  assert.equal(run("StorageAdapter.mode()"), "local");
  assert.equal(run("StorageAdapter.save({ a: 1 })"), true);
  assert.deepEqual(json("JSON.parse(StorageAdapter.load())"), { a: 1 });
  assert.ok(store[STORAGE_KEY]);
  assert.equal(run("Sync.status"), "saved");

  // team
  store.BAZARIX_STORAGE_MODE = "team";
  run("TeamAdapter.minSavingMs = 0; TeamAdapter.debounceMs = 5; DemoTransport.latency = () => 5");
  assert.equal(run("StorageAdapter.load()"), null, "los modos no se mezclan");
  const categoryId = run("AppState.categorias[0].id");
  run('AppState.categorias[0].nombre = "Categoría sincronizada"; StorageAdapter.save(AppState)');
  assert.equal(run("Sync.status"), "pending");
  assert.ok(store[TEAM_CACHE_KEY], "cache local inmediato");
  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.equal(run("Sync.status"), "saved");
  const firstRemote = JSON.parse(store.BAZARIX_DEMO_DB).rows.find((row) => row.key === `categorias:${categoryId}`);
  assert.equal(JSON.parse(firstRemote.json).nombre, "Categoría sincronizada");
  assert.ok(seen.includes("saving"));

  // fallo y reintento (backoff 2 s)
  store.BAZARIX_DEMO_FAIL = "1";
  run('AppState.categorias[0].nombre = "Cambio pendiente"; StorageAdapter.save(AppState)');
  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.equal(run("Sync.status"), "error");
  assert.equal(run("TeamAdapter.dirty"), true);
  store.BAZARIX_DEMO_FAIL = "0";
  run('AppState.categorias[0].nombre = "Último cambio";');
  await run("TeamAdapter.flush()");
  assert.equal(run("Sync.status"), "saved");
  const finalRemote = JSON.parse(store.BAZARIX_DEMO_DB).rows.find((row) => row.key === `categorias:${categoryId}`);
  assert.equal(JSON.parse(finalRemote.json).nombre, "Último cambio");
  console.log("TODO OK", seen.join(">"));
  process.exit(0);
})().catch((error) => { console.error("FALLA", error); process.exit(1); });
