// Colores del plano para expositores:  node test/test_expositor_color_palette.js
const vm = require("node:vm");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { readAppHtml } = require("./html");

const elements = {
  "exp-color-swatches": { innerHTML: "" },
  "exp-color": { value: "#0d9488" },
};
const saved = {};
const theme = {
  ORIGINAL: { principal: "#0d9488", resaltado: "#f59e0b" },
  actual: { principal: "#0d9488", resaltado: "#f59e0b" },
  esHex: (value) => /^#[0-9a-f]{6}$/i.test(String(value || "")),
};
const context = vm.createContext({
  console,
  TEMA: theme,
  window: {},
  document: { getElementById: (id) => elements[id] || null },
  localStorage: {
    getItem: (key) => saved[key] || null,
    setItem: (key, value) => { saved[key] = String(value); },
  },
});

vm.runInContext(fs.readFileSync("js/modales.js", "utf8"), context);
vm.runInContext("renderExpositorColorSwatches()", context);

const getColors = () => [...elements["exp-color-swatches"].innerHTML.matchAll(/style="background:(#[0-9a-f]{6})"/gi)].map((match) => match[1]);
const originalThemeColors = getColors();
assert.equal(originalThemeColors.length, 10, "muestra exactamente diez colores");
assert.equal(new Set(originalThemeColors).size, 10, "los diez tonos son distintos");
assert.equal(originalThemeColors[0], "#0d9488", "empieza con el principal del tema activo");
assert.equal(originalThemeColors[9], "#f59e0b", "termina con el color de resaltado del tema activo");

theme.actual = { principal: "#e57c23", resaltado: "#e8aa42" };
vm.runInContext("renderExpositorColorSwatches()", context);
const activeThemeColors = getColors();
assert.equal(activeThemeColors.length, 10, "mantiene diez colores al cambiar de tema");
assert.equal(activeThemeColors[0], "#e57c23", "actualiza los tonos al principal del nuevo tema");
assert.equal(activeThemeColors[9], "#e8aa42", "actualiza el extremo al color de resaltado del nuevo tema");

vm.runInContext("pickExpositorColor('#E57C23')", context);
assert.equal(elements["exp-color"].value, "#e57c23");
assert.equal(saved.BAZARIX_EXP_COLOR_LAST, "#e57c23", "guarda la última selección");

elements["exp-color"].value = "#0d9488";
vm.runInContext("loadLastExpositorColor()", context);
assert.equal(elements["exp-color"].value, "#e57c23", "restaura el último color al abrir un expositor nuevo");

delete saved.BAZARIX_EXP_COLOR_LAST;
vm.runInContext("loadLastExpositorColor()", context);
assert.equal(elements["exp-color"].value, "#e57c23", "usa el color principal del tema activo si aún no hay selección guardada");

const html = readAppHtml();
assert.ok(html.includes('id="exp-color" class="exp-color-input"'), "conserva el selector de color personalizado");

console.log("TODO OK: paletas BAZARIX y persistencia del último color");
