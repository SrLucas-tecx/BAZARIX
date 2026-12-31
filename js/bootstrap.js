const partials = [
  ["page-sections", "partials/secciones.html"],
  ["dialog-collection", "partials/modales.html"],
];

const appScripts = [
  "js/storage.js",
  "js/team_core.js",
  "js/state.js",
  "js/sync_rows.js",
  "js/utils.js",
  "js/dialogs.js",
  "js/bazaars.js",
  "js/responsables.js",
  "js/eventos.js",
  "js/expositores.js",
  "js/categorias.js",
  "js/finanzas.js",
  "js/costos.js",
  "js/mesas.js",
  "js/modales.js",
  "js/checklist.js",
  "js/plantillas.js",
  "js/invitados.js",
  "js/asistencia.js",
  "js/alertas.js",
  "js/metricas.js",
  "js/pdf.js",
  "js/canvas.js",
  "js/canvas_helpers.js",
  "js/charts.js",
  "js/ui.js",
  "js/historial.js",
  "js/evento_dia.js",
  "js/evento_ficha.js",
  "js/tareas.js",
  "js/compras.js",
  "js/extras.js",
  "js/equipo.js",
  "js/permisos.js",
  "js/admin.js",
  "js/privacidad.js",
  "js/export_excel.js",
  "js/backup.js",
  "js/emojis.js",
  "js/config.js",
  "js/iconos_data.js",
  "js/iconos.js",
  "js/seleccion.js",
  "js/deshacer.js",
  "js/plano_extra.js",
  "js/init.js",
];

window.bazarixWhenDomReady = (callback) => {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", callback, { once: true });
  } else {
    callback();
  }
};

window.bazarixWhenPageLoaded = (callback) => {
  if (document.readyState === "complete") {
    callback();
  } else {
    window.addEventListener("load", callback, { once: true });
  }
};

async function loadPartial(id, path) {
  const target = document.getElementById(id);
  if (!target) throw new Error(`No existe el contenedor para ${path}.`);

  const response = await fetch(new URL(path, document.baseURI));
  if (!response.ok) throw new Error(`No se pudo cargar ${path}: HTTP ${response.status}.`);
  target.innerHTML = await response.text();
}

function loadScript(path) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = new URL(path, document.baseURI).href;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`No se pudo cargar ${path}.`));
    document.body.append(script);
  });
}

try {
  await Promise.all(partials.map(([id, path]) => loadPartial(id, path)));
  for (const path of appScripts) await loadScript(path);
  document.getElementById("app-load-status")?.remove();
} catch (error) {
  console.error("No se pudo iniciar BAZARIX.", error);
  const status = document.getElementById("app-load-status");
  if (status) {
    status.textContent = "No se pudo cargar la app. Revisa los archivos e intenta recargar.";
    status.setAttribute("role", "alert");
  }
  throw error;
}
