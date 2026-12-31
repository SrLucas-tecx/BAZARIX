// Carga de imágenes por arrastrar y soltar:  node test/test_image_drop.js
const vm = require("node:vm");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { readAppHtml } = require("./html");

const classes = new Set();
const zone = {
  classList: {
    add: (value) => classes.add(value),
    remove: (value) => classes.delete(value),
  },
  contains: () => false,
};
const errors = [];
const context = vm.createContext({
  console,
  window: {},
  document: { getElementById: () => null },
  showToast: (message, type) => errors.push({ message, type }),
});
vm.runInContext(fs.readFileSync("js/modales.js", "utf8"), context);

let prevented = false;
let stopped = false;
const dragEvent = {
  preventDefault: () => { prevented = true; },
  currentTarget: zone,
  dataTransfer: {},
};
context.handleImageDragOver(dragEvent);
assert.ok(prevented && classes.has("is-dragover"), "resalta la zona y permite soltar archivos");
context.handleImageDragLeave({ currentTarget: zone, relatedTarget: null });
assert.ok(!classes.has("is-dragover"), "quita el resaltado al salir de la zona");

const image = { name: "logo.webp", type: "image/webp" };
let uploaded = null;
context.handleImageDrop({
  preventDefault() {},
  stopPropagation() { stopped = true; },
  currentTarget: zone,
  dataTransfer: { files: [image] },
}, (event) => { uploaded = event.target.files[0]; });
assert.equal(uploaded, image, "pasa la imagen al procesador de carga existente");
assert.ok(stopped, "evita que el drop se propague a la página");

context.handleImageDrop({
  preventDefault() {},
  stopPropagation() {},
  currentTarget: zone,
  dataTransfer: { files: [{ name: "datos.txt", type: "text/plain" }] },
}, () => assert.fail("no debe procesar archivos que no sean imágenes"));
assert.equal(errors[0]?.type, "error", "avisa cuando el archivo no es una imagen");

const html = readAppHtml();
assert.ok(html.includes("ondrop=\"handleImageDrop(event, handleFotoUpload)\""), "el formulario del expositor admite soltar fotos");
assert.ok(html.includes("ondrop=\"handleImageDrop(event, handleLogoUpload)\""), "el logo del bazar admite soltar imágenes");
assert.ok(html.includes("ondrop=\"handleImageDrop(event, handleFloorPlanUpload)\""), "el plano admite soltar una imagen de fondo");

console.log("TODO OK: drag-and-drop de imágenes");
