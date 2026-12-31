const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");

function readAppHtml() {
  return ["index.html", "partials/secciones.html", "partials/modales.html"]
    .map((file) => fs.readFileSync(path.join(root, file), "utf8"))
    .join("\n");
}

module.exports = { readAppHtml };
