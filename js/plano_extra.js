/**
 * BAZARIX — plano_extra.js
 * Mesas en fila, buscador de expositores, regla y revisión de pasillos.
 * Cargar después de deshacer.js y antes de init.js.
 */
(() => {
  const $ = (id) => document.getElementById(id);
  const bloqueado = () => document.body.classList.contains("deny-plano");
  let regla = false, linea = null, midiendo = false, pasillos = false, oculto = false, marcadas = new Set();

  /** Rectángulo que ocupa la mesa, ya girada. */
  function caja(t) {
    const a = (Number(t.rotation) || 0) * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
    const w = t.w * c + t.h * s, h = t.w * s + t.h * c, x = t.x + t.w / 2, y = t.y + t.h / 2;
    return { x1: x - w / 2, x2: x + w / 2, y1: y - h / 2, y2: y + h / 2 };
  }

  /** Huecos entre mesas enfrentadas, más angostos que `min`. Menos de `junta` = mesas pegadas. */
  function angostos(mesas, min, junta) {
    const cajas = mesas.map(caja), res = [];
    const cruza = (a, b) => a.x1 < b.x2 - 0.5 && a.x2 > b.x1 + 0.5 && a.y1 < b.y2 - 0.5 && a.y2 > b.y1 + 0.5;
    cajas.forEach((a) => cajas.forEach((b) => [["x", "y"], ["y", "x"]].forEach(([u, v]) => {
      const hueco = b[u + 1] - a[u + 2];
      const v1 = Math.max(a[v + 1], b[v + 1]), v2 = Math.min(a[v + 2], b[v + 2]);
      if (a === b || hueco < junta || hueco >= min - 0.5 || v2 <= v1) return;
      const r = { [u + 1]: a[u + 2], [u + 2]: b[u + 1], [v + 1]: v1, [v + 2]: v2 };
      if (!cajas.some((c) => cruza(r, c))) res.push({ ...r, hueco });
    })));
    return res;
  }

  function encuadrar(mesas) {
    const lienzo = bazaarCanvas.canvas, cajas = mesas.map(caja);
    const x1 = Math.min(...cajas.map((c) => c.x1)), x2 = Math.max(...cajas.map((c) => c.x2));
    const y1 = Math.min(...cajas.map((c) => c.y1)), y2 = Math.max(...cajas.map((c) => c.y2));
    const escala = Math.max(0.2, Math.min(1.5, (lienzo.width - 100) / (x2 - x1), (lienzo.height - 120) / (y2 - y1)));
    if (!bazaarCanvas.zoomLocked) bazaarCanvas.scale = escala;
    const zoom = bazaarCanvas.scale;
    bazaarCanvas.panX = lienzo.width / 2 - (x1 + x2) / 2 * zoom;
    bazaarCanvas.panY = lienzo.height / 2 - (y1 + y2) / 2 * zoom;
    bazaarCanvas.render();
  }

  function crearFilas() {
    const floor = getActiveFloor();
    if (!floor || bloqueado()) return;
    const num = (id, min, max) => Math.min(max, Math.max(min, Number($(id).value) || min));
    const filas = Math.floor(num("fila-n", 1, 20)), columnas = Math.floor(num("fila-col", 1, 30));
    const ppm = getPixelsPerMeter(), pasillo = num("fila-pas", 0.3, 10) * ppm;
    const previas = floor.tables, ultima = previas[previas.length - 1];
    const w = ultima?.w || 90, h = ultima?.h || 50;   // mismo tamaño que la última mesa
    const inicio = previas.length ? Math.max(...previas.map((t) => caja(t).y2)) + pasillo : 80;
    const usados = new Set(previas.map((t) => t.name)), nuevas = [];
    let n = 0;
    for (let f = 0; f < filas; f++) {
      for (let c = 0; c < columnas; c++) {
        do n++; while (usados.has(`Mesa ${n}`));
        nuevas.push({ id: `t-${Date.now()}-${f}-${c}`, name: `Mesa ${n}`, x: 80 + c * (w + 0.1 * ppm), y: inicio + f * (h + pasillo),
          w, h, rotation: 0, exhibitorId: "", exhibitorId2: "", shared: false, attended: false, absent: false, attended2: false, absent2: false });
      }
    }
    floor.tables.push(...nuevas);
    saveState();
    renderChecklist();
    encuadrar(floor.tables);
    showToast(`✅ ${nuevas.length} mesas creadas`);
  }

  const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const rotulo = (e) => `${e.negocio} — ${e.nombre}`;
  let buscadorReturnFocus = null;

  function enfocarExpositor(expositorId) {
    const bz = getActiveBazaar();
    if (!bz) return showToast("No hay un bazar activo", "error");
    const exp = bz?.expositores.find((item) => item.id === expositorId);
    if (!exp) return showToast("No encontré ese expositor", "error");
    const suyas = (f) => (f.tables || []).filter((t) => tableSlotOf(t, exp.id));
    const actual = getActiveFloor(bz);
    const piso = suyas(actual).length ? actual : bz.floors.find((f) => suyas(f).length);
    if (!piso) {
      cerrarBuscadorExpositor();
      return showToast(`${exp.negocio} aún no tiene mesa`, "error");
    }
    cerrarBuscadorExpositor();
    if (piso !== actual) switchFloor(piso.id);
    const mesas = suyas(piso);
    marcadas = new Set(mesas.map((t) => t.id));
    encuadrar(mesas);
    showToast(`${exp.negocio}: ${mesas.map((t) => t.name).join(", ")}`);
  }

  function renderBuscadorExpositores() {
    const bz = getActiveBazaar();
    const input = $("plano-buscar-search");
    const lista = $("plano-buscar-list");
    if (!input || !lista) return;
    const q = norm(input.value);
    const expositores = [...(bz?.expositores || [])]
      .sort((a, b) => String(a.negocio || "").localeCompare(String(b.negocio || ""), "es"))
      .filter((exp) => {
        const mesas = (bz?.floors || []).flatMap((floor) =>
          (floor.tables || []).filter((table) => tableSlotOf(table, exp.id)).map((table) => table.name));
        return norm(`${rotulo(exp)} ${mesas.join(" ")}`).includes(q);
      });
    lista.replaceChildren();
    expositores.forEach((exp) => {
      const boton = document.createElement("button");
      boton.type = "button";
      boton.className = "table-owner-picker-option";
      boton.setAttribute("role", "option");
      boton.setAttribute("aria-selected", "false");
      boton.addEventListener("click", () => enfocarExpositor(exp.id));

      const avatar = document.createElement("span");
      avatar.className = "table-owner-picker-avatar";
      avatar.style.backgroundColor = getExpositorPlanoColor(exp);
      if (exp.foto) {
        const foto = document.createElement("img");
        foto.src = exp.foto;
        foto.alt = "";
        avatar.append(foto);
      } else {
        avatar.textContent = String(exp.negocio || "?").charAt(0).toLocaleUpperCase();
      }

      const detalles = document.createElement("span");
      detalles.className = "table-owner-picker-details";
      const negocio = document.createElement("strong");
      negocio.className = "table-owner-picker-business";
      negocio.textContent = exp.negocio;
      const mesas = (bz?.floors || []).flatMap((floor) =>
        (floor.tables || []).filter((table) => tableSlotOf(table, exp.id)).map((table) => table.name));
      const persona = document.createElement("span");
      persona.className = "table-owner-picker-person";
      persona.textContent = `${exp.nombre}${mesas.length ? ` · ${mesas.join(", ")}` : " · Sin mesa asignada"}`;
      detalles.append(negocio, persona);
      boton.append(avatar, detalles);
      lista.append(boton);
    });

    if (!expositores.length) {
      const vacio = document.createElement("p");
      vacio.className = "table-owner-picker-empty";
      vacio.textContent = q ? "No hay expositores que coincidan con la búsqueda." : "No hay expositores registrados.";
      lista.append(vacio);
    }
  }

  function abrirBuscadorExpositor() {
    const modal = $("modal-plano-buscar");
    const boton = $("plano-buscar-open");
    if (!modal || !boton) return;
    buscadorReturnFocus = boton;
    boton.setAttribute("aria-expanded", "true");
    $("plano-buscar-search").value = "";
    renderBuscadorExpositores();
    modal.classList.add("open");
    window.setTimeout(() => $("plano-buscar-search")?.focus(), 0);
  }

  function cerrarBuscadorExpositor() {
    const modal = $("modal-plano-buscar");
    if (!modal?.classList.contains("open")) return;
    modal.classList.remove("open");
    $("plano-buscar-open")?.setAttribute("aria-expanded", "false");
    buscadorReturnFocus?.focus();
    buscadorReturnFocus = null;
  }

  // ── Regla y dibujo encima del plano ──
  const base = {};
  ["handleMouseDown", "handleMouseMove", "handleMouseUp", "handleDoubleClick", "render"]
    .forEach((n) => { base[n] = bazaarCanvas[n].bind(bazaarCanvas); });
  const punto = (e) => { const p = bazaarCanvas.getCanvasCoords(e); return { x: p.worldX, y: p.worldY }; };
  const midiendoActivo = () => regla && bazaarCanvas.mode === "select";

  bazaarCanvas.handleMouseDown = (e) => {
    marcadas.clear();
    if (!midiendoActivo() || e.button === 2) return base.handleMouseDown(e);
    midiendo = true;
    linea = { a: punto(e), b: punto(e) };
    bazaarCanvas.render();
  };
  bazaarCanvas.handleMouseMove = (e) => {
    if (!midiendo) return base.handleMouseMove(e);
    linea.b = punto(e);
    bazaarCanvas.render();
  };
  bazaarCanvas.handleMouseUp = (e) => { if (!midiendo) return base.handleMouseUp(e); midiendo = false; };
  bazaarCanvas.handleDoubleClick = (e) => { if (!midiendoActivo()) base.handleDoubleClick(e); };

  bazaarCanvas.render = (mx, my) => {
    base.render(mx, my);
    const { ctx, scale, panX, panY } = bazaarCanvas;
    if (!ctx || oculto) return;
    const ppm = getPixelsPerMeter();
    const texto = (t, x, y, color) => {
      ctx.font = `bold ${12 / scale}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 3 / scale;
      ctx.strokeStyle = "#fff";
      ctx.strokeText(t, x, y);
      ctx.fillStyle = color;
      ctx.fillText(t, x, y);
    };
    ctx.save();
    ctx.translate(panX, panY);
    ctx.scale(scale, scale);
    if (pasillos) {
      angostos(getActiveTables(), (Number($("pasillo-min").value) || 1.2) * ppm, 0.3 * ppm).forEach((r) => {
        ctx.fillStyle = "rgba(239,68,68,.28)";
        ctx.fillRect(r.x1, r.y1, r.x2 - r.x1, r.y2 - r.y1);
        texto(`${(r.hueco / ppm).toFixed(2)} m`, (r.x1 + r.x2) / 2, (r.y1 + r.y2) / 2, "#b91c1c");
      });
    }
    getActiveTables().filter((t) => marcadas.has(t.id)).forEach((t) => {
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 5 / scale;
      ctx.beginPath();
      ctx.arc(t.x + t.w / 2, t.y + t.h / 2, Math.hypot(t.w, t.h) / 2 + 8, 0, Math.PI * 2);
      ctx.stroke();
    });
    if (regla && linea) {
      const { a, b } = linea;
      ctx.strokeStyle = "#2563eb";
      ctx.lineWidth = 3 / scale;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      texto(`${(Math.hypot(b.x - a.x, b.y - a.y) / ppm).toFixed(2)} m`, (a.x + b.x) / 2, (a.y + b.y) / 2 - 10 / scale, "#1d4ed8");
    }
    ctx.restore();
  };

  // Las exportaciones salen sin estas marcas
  ["capturePlanoImage", "drawPresentationFrame", "_xlLayout"].forEach((n) => {
    const original = window[n];
    if (original) window[n] = (...args) => {
      oculto = true;
      try { return original(...args); } finally { oculto = false; bazaarCanvas.render(); }
    };
  });

  // ── Interfaz ──
  const grupo = (antesDe, html) => document.querySelector(`.ribbon .canvas-toolbar-group[data-rt="${antesDe}"]`)?.insertAdjacentHTML("beforebegin", html);
  const campo = (id, texto, valor, extra) => `<label class="form-label">${texto} <input id="${id}" class="form-input" type="number" value="${valor}" ${extra} style="width:70px"></label>`;
  grupo("vista", `
    <div class="canvas-toolbar-group" data-rt="mesas" id="grupo-filas">
      <span class="canvas-toolbar-label group-title">Mesas en fila</span>
      <div class="canvas-toolbar-group-actions group-actions">
        ${campo("fila-n", "Filas", 2, 'min="1" max="20"')}
        ${campo("fila-col", "Por fila", 5, 'min="1" max="30"')}
        ${campo("fila-pas", "Pasillo (m)", 1.2, 'min="0.3" step="0.1"')}
        <button type="button" class="btn-primary btn-sm" id="fila-crear">Crear mesas</button>
      </div>
    </div>`);
  grupo("archivo", `
    <div class="canvas-toolbar-group" data-rt="vista">
      <span class="canvas-toolbar-label group-title">Medidas</span>
      <div class="canvas-toolbar-group-actions group-actions">
        <button type="button" class="canvas-mode-btn" id="btn-regla" title="Arrastra sobre el plano para medir">Regla</button>
        <button type="button" class="canvas-mode-btn" id="btn-pasillos">Revisar pasillos</button>
        ${campo("pasillo-min", "Mínimo (m)", 1.2, 'min="0.4" step="0.1"')}
      </div>
    </div>`);
  document.querySelector(".map-viewport")?.insertAdjacentHTML("beforeend",
    `<button id="plano-buscar-open" class="plano-map-search-button" type="button" aria-haspopup="dialog" aria-expanded="false" aria-label="Buscar expositor en el plano">
      <span>Buscar expositor…</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
    </button>`);
  if (!$("fila-crear") || !$("btn-regla") || !$("plano-buscar-open")) return;

  $("fila-crear").onclick = crearFilas;
  $("btn-regla").onclick = () => {
    regla = !regla;
    linea = null;
    $("btn-regla").classList.toggle("active", regla);
    if (regla) setCanvasMode("select");
    bazaarCanvas.render();
  };
  $("btn-pasillos").onclick = () => {
    pasillos = !pasillos;
    $("btn-pasillos").classList.toggle("active", pasillos);
    bazaarCanvas.render();
  };
  $("pasillo-min").oninput = () => bazaarCanvas.render();
  $("plano-buscar-open").onclick = abrirBuscadorExpositor;
  $("plano-buscar-search").addEventListener("input", renderBuscadorExpositores);
  $("modal-plano-buscar").addEventListener("click", (event) => {
    if (event.target === event.currentTarget) cerrarBuscadorExpositor();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && $("modal-plano-buscar").classList.contains("open")) {
      event.stopPropagation();
      cerrarBuscadorExpositor();
    }
  });
  window.openPlanoExpositorPicker = abrirBuscadorExpositor;
  window.closePlanoExpositorPicker = cerrarBuscadorExpositor;
  const checklist = window.renderChecklist;
  window.renderChecklist = () => { checklist(); $("grupo-filas").hidden = bloqueado(); };
})();
