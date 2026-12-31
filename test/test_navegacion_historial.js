const vm = require("node:vm");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const source = fs.readFileSync("js/ui.js", "utf8");

const sections = new Set(["inicio", "bazares"]);
const title = { textContent: "" };
const sectionElements = new Map([...sections].map((id) => [id, { classList: { add() {} } }]));
const document = {
  body: { dataset: {}, classList: { remove() {} } },
  getElementById(id) {
    if (id === "page-title") return title;
    return id.startsWith("sec-") ? sectionElements.get(id.slice(4)) || null : null;
  },
  querySelectorAll: () => [],
  querySelector: () => null,
};
const location = { href: "https://bazarix.test/", hash: "" };
const pushes = [], replacements = [];
const history = {
  state: null,
  pushState(state, _, url) {
    pushes.push({ state, url });
    this.state = state;
    location.hash = url;
  },
  replaceState(state, _, url) {
    replacements.push({ state, url });
    this.state = state;
    if (url.startsWith("#")) location.hash = url;
  },
};
const context = vm.createContext({
  document,
  window: { history, location },
  GLOBAL_TABS: ["inicio", "bazares"],
  getActiveBazaar: () => null,
  closeMobileSidebar() {},
  syncTopNav() {},
  renderBazaarHome() {},
  renderBazaresTabla() {},
});
vm.runInContext(source, context, { filename: "ui.js" });
const run = (code) => vm.runInContext(code, context);

run('switchTab("inicio", { replaceHistory: true })');
assert.equal(replacements.length, 1, "el inicio reemplaza la entrada inicial del historial");
assert.equal(location.hash, "", "no agrega un hash al abrir la app");

run('switchTab("bazares")');
assert.equal(pushes.length, 1, "cambiar de pestaña agrega una entrada");
assert.equal(pushes[0].url, "#tab=bazares");
run('switchTab("bazares")');
assert.equal(pushes.length, 1, "repetir la pestaña activa no duplica el historial");

history.state = { bazarixTab: "inicio" };
location.hash = "";
run("restoreTabFromHistory()");
assert.equal(document.body.dataset.tab, "inicio", "Atrás restaura la pestaña del estado");
assert.equal(pushes.length, 1, "restaurar desde popstate no crea una entrada nueva");

history.state = null;
location.hash = "#tab=bazares";
assert.equal(run("tabFromHistory()"), "bazares", "un enlace con hash restaura la pestaña");

history.state = { bazarixTab: "inicio" };
location.hash = "#tab=bazares";
assert.equal(run("tabFromHistory()"), "bazares", "el hash actual prevalece sobre un estado antiguo");

console.log("TODO OK: historial de pestañas");
