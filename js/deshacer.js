/**
 * BAZARIX — deshacer.js
 * Deshacer / rehacer del plano: cada saveState() que lo cambie queda como un paso.
 * Cargar después de seleccion.js y antes de init.js.
 */
(() => {
  const ASIS = ["attended", "absent", "attended2", "absent2"];
  let pilas = {}, ultimo = 0;
  const $ = (id) => document.getElementById(id);

  function foto(bz) {
    const imgs = {};   // las imágenes se guardan por referencia: no duplican memoria
    const pisos = (bz.floors || []).map(({ bgImage, ...f }) => { imgs[f.id] = bgImage; return f; });
    // La asistencia no cuenta como cambio del plano
    const clave = JSON.stringify(pisos, (k, v) => (ASIS.includes(k) ? undefined : v));
    return { json: JSON.stringify(pisos), imgs, clave };
  }
  const igual = (a, b) => a.clave === b.clave && Object.keys({ ...a.imgs, ...b.imgs }).every((k) => a.imgs[k] === b.imgs[k]);
  const pila = (bz) => pilas[bz.id] || (pilas[bz.id] = { actual: foto(bz), atras: [], adelante: [] });

  function registrar() {
    const bz = getActiveBazaar();
    if (!bz) return;
    const p = pila(bz), nueva = foto(bz);
    if (!igual(p.actual, nueva)) {
      // Un control deslizante guarda muchas veces seguidas: cuenta como un solo paso
      if (!(document.activeElement?.type === "range" && Date.now() - ultimo < 800)) p.atras.push(p.actual);
      if (p.atras.length > 50) p.atras.shift();
      p.adelante = [];
      ultimo = Date.now();
    }
    p.actual = nueva;
    botones();
  }

  function aplicar(bz, f) {
    const hoy = new Map(allTablesOf(bz).map((t) => [t.id, t]));
    const validos = new Set(bz.expositores.map((e) => e.id));
    bz.floors = JSON.parse(f.json).map((piso) => ({ ...piso, bgImage: f.imgs[piso.id] ?? null }));
    allTablesOf(bz).forEach((t) => {
      if (!validos.has(t.exhibitorId)) t.exhibitorId = "";
      if (!validos.has(t.exhibitorId2)) t.exhibitorId2 = "";
      const v = hoy.get(t.id);
      if (v && v.exhibitorId === t.exhibitorId && (v.exhibitorId2 || "") === t.exhibitorId2) ASIS.forEach((k) => { t[k] = v[k]; });
    });
    if (!bz.floors.some((x) => x.id === bz.activeFloorId)) bz.activeFloorId = bz.floors[0].id;
    syncAllTableAssignments(bz);
  }

  function mover(de, a) {
    const bz = getActiveBazaar();
    if (!bz || document.body.classList.contains("deny-plano")) return;
    const p = pila(bz);
    while (p[de].length) {
      const antes = p.actual;
      aplicar(bz, p[de].pop());
      const nueva = foto(bz);
      if (igual(antes, nueva)) continue;   // paso sin efecto (p. ej. expositor ya eliminado)
      p[a].push(antes);
      p.actual = nueva;
      ultimo = 0;
      saveState();
      renderAll();
      syncCanvasWithState();
      showToast(de === "atras" ? "Cambio deshecho" : "Cambio rehecho");
      break;
    }
    botones();
  }

  function botones() {
    const bz = getActiveBazaar(), p = bz && pilas[bz.id];
    if (!$("grupo-deshacer")) return;
    $("grupo-deshacer").hidden = document.body.classList.contains("deny-plano");
    $("undo-btn").disabled = !p?.atras.length;
    $("redo-btn").disabled = !p?.adelante.length;
  }

  const reiniciar = () => { pilas = {}; Object.values(AppState.bazaars).forEach(pila); botones(); };

  document.querySelector('.ribbon .canvas-toolbar-group[data-rt="plano"]')?.insertAdjacentHTML("beforebegin", `
    <div class="canvas-toolbar-group" data-rt="plano" id="grupo-deshacer">
      <span class="canvas-toolbar-label group-title">Historial</span>
      <div class="canvas-toolbar-group-actions group-actions">
        <button type="button" class="btn-secondary btn-sm" id="undo-btn" title="Ctrl + Z">Deshacer</button>
        <button type="button" class="btn-secondary btn-sm" id="redo-btn" title="Ctrl + Y">Rehacer</button>
      </div>
    </div>`);
  if ($("undo-btn")) {
    $("undo-btn").onclick = () => mover("atras", "adelante");
    $("redo-btn").onclick = () => mover("adelante", "atras");
  }
  document.addEventListener("keydown", (e) => {
    if (typeof e.key !== "string") return;
    const k = e.key.toLowerCase();
    if (!(e.ctrlKey || e.metaKey) || e.altKey || (k !== "z" && k !== "y")) return;
    if (!$("sec-mapa")?.classList.contains("active") || document.querySelector(".modal-overlay.open")
      || document.activeElement?.matches("input:not([type=range]), textarea, select")) return;
    e.preventDefault();
    if (k === "y" || e.shiftKey) mover("adelante", "atras"); else mover("atras", "adelante");
  });

  const guardar = window.saveState;
  window.saveState = () => { const ok = guardar(); if (ok) registrar(); return ok; };
  const checklist = window.renderChecklist;
  window.renderChecklist = () => { checklist(); botones(); };
  // Modo Equipo: si otra persona cambia el plano, se reinicia el historial para no pisar su trabajo
  const remoto = TeamAdapter.applyRemote;
  TeamAdapter.applyRemote = function (rows) {
    remoto.call(this, rows);
    if (rows.some((r) => r.coleccion === "mesas" || r.coleccion === "pisos")) reiniciar();
  };
  reiniciar();
})();
