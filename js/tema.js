/**
 * BAZARIX — tema.js
 * Motor de temas: con 3 colores base (Fondo, Principal, Resaltado) calcula todos los tonos de la interfaz
 * (fondos, tarjetas, bordes, texto, color del texto sobre botones) en claro y oscuro, y los aplica con una hoja de estilos
 * dinámica. También guarda las preferencias de tamaño de texto y densidad.
 * Se carga en el <head> (sin dependencias) para pintar con el tema correcto desde el primer momento.
 *
 *  tema = { preset: "original" | id de paleta | "custom", fondo: "#rrggbb" | null, principal: "#rrggbb", resaltado: "#rrggbb" }
 *  fondo = null → se conservan los fondos de siempre (solo cambian los colores de acento).
 */
const TEMA = (() => {
  const KEY = "BAZARIX_TEMA", MODE_KEY = "BAZARIX_THEME_MODE", ACCENT_KEY = "BAZARIX_THEME_ACCENT", PREFS_KEY = "BAZARIX_PREFS";
  const HEX = /^#[0-9a-f]{6}$/i;
  const ORIGINAL = { preset: "original", fondo: null, principal: "#0d9488", resaltado: "#f59e0b" };

  /** Paletas listas. `muestras` son los colores que se ven en la tarjeta (incluye el claro de la paleta de origen). */
  const PRESETS = [
    { id: "original", nombre: "Original (verde azulado)", fondo: null, principal: "#0d9488", resaltado: "#f59e0b", muestras: ["#0d1f22", "#0d9488", "#f59e0b"] },
    { id: "atardecer", nombre: "Atardecer", fondo: "#025464", principal: "#E57C23", resaltado: "#E8AA42", muestras: ["#025464", "#E57C23", "#E8AA42", "#F8F1F1"] },
    { id: "oceano", nombre: "Océano", fondo: "#093C5D", principal: "#6FD1D7", resaltado: "#5DF8D8", muestras: ["#093C5D", "#3B7597", "#6FD1D7", "#5DF8D8"] },
    { id: "menta-pino", nombre: "Menta y pino", fondo: "#124170", principal: "#67C090", resaltado: "#AAFFC7", muestras: ["#124170", "#215B63", "#67C090", "#AAFFC7"] },
    { id: "orquidea", nombre: "Orquídea", fondo: "#542177", principal: "#D552A3", resaltado: "#98E8DE", muestras: ["#542177", "#8E1EA2", "#D552A3", "#98E8DE"] },
    { id: "lavanda-rosa", nombre: "Lavanda rosa", fondo: "#392467", principal: "#A367B1", resaltado: "#FFD1E3", muestras: ["#392467", "#5D3587", "#A367B1", "#FFD1E3"] },
    { id: "neon-frambuesa", nombre: "Neón frambuesa", fondo: "#241468", principal: "#EA1179", resaltado: "#F79BD3", muestras: ["#241468", "#9F0D7F", "#EA1179", "#F79BD3"] },
    { id: "medianoche", nombre: "Medianoche", fondo: "#1e1b4b", principal: "#6366f1", resaltado: "#fbbf24", muestras: ["#1e1b4b", "#6366f1", "#fbbf24"] },
    { id: "grafito", nombre: "Grafito", fondo: "#374151", principal: "#3b82f6", resaltado: "#f59e0b", muestras: ["#374151", "#3b82f6", "#f59e0b"] },
    { id: "azul-borgona", nombre: "Azul y borgoña", fondo: "#293865", principal: "#843054", resaltado: "#8BCCB9", muestras: ["#293865", "#843054", "#8BCCB9", "#C4FFE6"] },
    { id: "violeta-turquesa", nombre: "Violeta y turquesa", fondo: "#4E1F6E", principal: "#3E3E75", resaltado: "#45A9A9", muestras: ["#4E1F6E", "#3E3E75", "#45A9A9", "#98E8DE"] },
    { id: "neon-electrico", nombre: "Neón eléctrico", fondo: "#0079FF", principal: "#00DFA2", resaltado: "#F6FA70", muestras: ["#0079FF", "#00DFA2", "#F6FA70", "#FF0060"] },
    { id: "pop-nocturno", nombre: "Pop nocturno", fondo: "#000000", principal: "#9929EA", resaltado: "#FF5FCF", muestras: ["#000000", "#9929EA", "#FF5FCF", "#FAEB92"] },
    { id: "neon-tropical", nombre: "Neón tropical", fondo: "#00E0BA", principal: "#91008D", resaltado: "#FF3483", muestras: ["#00E0BA", "#91008D", "#FF3483", "#FFCF00"] },
    { id: "cielo-pastel", nombre: "Cielo pastel", fondo: "#F8F6E3", principal: "#97E7E1", resaltado: "#6AD4DD", muestras: ["#F8F6E3", "#97E7E1", "#6AD4DD", "#7AA2E3"] },
  ];

  // ── Color ──
  const esHex = (v) => HEX.test(String(v || ""));
  function hex2rgb(h) { const n = Number.parseInt(String(h).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  const rgb2hex = (c) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
  function rgb2hsl([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
    if (!d) return [0, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1));
    let h;
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    return [(h * 60 + 360) % 360, s, l];
  }
  function hsl2rgb(h, s, l) {
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
    let rgb;
    if (h < 60) rgb = [c, x, 0];
    else if (h < 120) rgb = [x, c, 0];
    else if (h < 180) rgb = [0, c, x];
    else if (h < 240) rgb = [0, x, c];
    else if (h < 300) rgb = [x, 0, c];
    else rgb = [c, 0, x];
    const [r, g, b] = rgb;
    return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
  }
  const hsl = (h, s, l) => rgb2hex(hsl2rgb(h, s, l));
  function luminancia(hex) {
    const [r, g, b] = hex2rgb(hex).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  /** Relación de contraste WCAG entre dos colores (1 a 21). */
  function contraste(a, b) { const la = luminancia(a), lb = luminancia(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); }
  /** Color del texto sobre `fondo`: blanco si se lee bien (≥ 3.5), si no el que mejor contraste dé. */
  const textoSobre = (fondo) => (contraste(fondo, "#ffffff") >= 3.5 || contraste(fondo, "#ffffff") >= contraste(fondo, "#111827") ? "#ffffff" : "#111827");
  /** Matiza `color` (solo su luminosidad) hasta que contraste ≥ min con `base`; hacia oscuro sobre fondos claros y hacia claro sobre oscuros. */
  function ajustar(color, base, min = 3.5) {
    if (contraste(color, base) >= min) return { color, ajustado: false };
    const [h, s, l] = rgb2hsl(hex2rgb(color)), paso = luminancia(base) > 0.5 ? -0.02 : 0.02;
    let ll = l, out = color;
    for (let i = 0; i < 40 && contraste(out, base) < min; i++) { ll = Math.max(0, Math.min(1, ll + paso)); out = hsl(h, s, ll); }
    return { color: out, ajustado: out.toLowerCase() !== color.toLowerCase() };
  }

  // ── Derivar todos los tonos ──
  function tonos(t) {
    const out = { accent2: t.resaltado, fondo: null };
    if (t.fondo) {
      const [h, s0] = rgb2hsl(hex2rgb(t.fondo));
      const neutro = s0 < 0.08;
      const sat = neutro ? 0.05 : Math.min(0.55, Math.max(0.18, s0));
      out.fondo = {
        oscuro: { bg: hsl(h, sat * 0.8, 0.075), surface: hsl(h, sat * 0.7, 0.11), alt: hsl(h, sat * 0.7, 0.15), border: hsl(h, sat * 0.65, 0.24), text: hsl(h, neutro ? 0.05 : 0.35, 0.93), muted: hsl(h, sat * 0.5, 0.64) },
        claro: { bg: hsl(h, Math.min(0.6, sat * 1.1), 0.965), surface: "#ffffff", alt: hsl(h, Math.min(0.6, sat), 0.935), border: hsl(h, Math.min(0.5, sat * 0.8), 0.8), text: hsl(h, neutro ? 0.05 : 0.3, 0.14), muted: hsl(h, neutro ? 0.04 : 0.14, 0.42) },
      };
    }
    const sobreClaro = out.fondo ? out.fondo.claro.surface : "#ffffff", sobreOscuro = out.fondo ? out.fondo.oscuro.surface : "#132428";
    const aC = ajustar(t.principal, sobreClaro), aO = ajustar(t.principal, sobreOscuro);
    out.accentClaro = aC.color; out.accentOscuro = aO.color;
    out.ajustadoClaro = aC.ajustado; out.ajustadoOscuro = aO.ajustado;
    out.onClaro = textoSobre(aC.color); out.onOscuro = textoSobre(aO.color);
    return out;
  }

  const esOriginal = (t) => !t.fondo && t.principal.toLowerCase() === ORIGINAL.principal && t.resaltado.toLowerCase() === ORIGINAL.resaltado;

  /** Texto CSS que se inyecta (vacío si el tema es el original). */
  function css(t) {
    if (esOriginal(t)) return "";
    const k = tonos(t), r2 = hex2rgb(t.resaltado).join(","), rgbC = hex2rgb(k.accentClaro).join(","), rgbO = hex2rgb(k.accentOscuro).join(",");
    const onAccent2 = textoSobre(t.resaltado);
    let root = `--color-accent:${k.accentClaro};--accent-rgb:${rgbC};--on-accent:${k.onClaro};--color-accent2:${t.resaltado};--color-accent2-soft:color-mix(in srgb, ${t.resaltado} 22%, #ffffff);--color-paid-card:${k.accentClaro};--color-paid-card-text:${k.onClaro};--color-paid-card-border:${k.accentClaro};--color-unpaid-card:${t.resaltado};--color-unpaid-card-text:${onAccent2};--color-unpaid-card-border:${t.resaltado};--color-banned:color-mix(in srgb, ${k.accentClaro} 80%, #000000);--color-banned-text:${k.onClaro};--color-banned-border:${k.accentClaro};--color-attendance:${k.accentClaro};--color-attendance-soft:color-mix(in srgb, ${k.accentClaro} 20%, #ffffff);`;
    if (k.fondo) {
      const c = k.fondo.claro, d = k.fondo.oscuro;
      root += `--color-bg:${c.bg};--color-surface:${c.surface};--color-surface-alt:${c.alt};--color-border:${c.border};--color-text:${c.text};--color-text-muted:${c.muted};` +
        `--dark-bg:${d.bg};--dark-surface:${d.surface};--dark-surface-alt:${d.alt};--dark-border:${d.border};--dark-text:${d.text};--dark-muted:${d.muted};`;
    }
    return `:root{${root}}\nbody.dark{--color-accent:${k.accentOscuro};--accent-rgb:${rgbO};--on-accent:${k.onOscuro};--color-accent-dark:color-mix(in srgb, var(--color-accent) 80%, #000000);--color-accent2-soft:rgba(${r2},.18);--color-paid-card:${k.accentOscuro};--color-paid-card-text:${k.onOscuro};--color-paid-card-border:${k.accentOscuro};--color-unpaid-card:${t.resaltado};--color-unpaid-card-text:${onAccent2};--color-unpaid-card-border:${t.resaltado};--color-banned:color-mix(in srgb, ${k.accentOscuro} 80%, #000000);--color-banned-text:${k.onOscuro};--color-banned-border:${k.accentOscuro};--color-attendance:${k.accentOscuro};--color-attendance-soft:rgba(${rgbO},.18);}`;
  }

  // ── Guardado ──
  function normalizar(o) {
    const t = o && typeof o === "object" ? o : {};
    return {
      preset: typeof t.preset === "string" ? t.preset : "custom",
      fondo: esHex(t.fondo) ? t.fondo : null,
      principal: esHex(t.principal) ? t.principal : ORIGINAL.principal,
      resaltado: esHex(t.resaltado) ? t.resaltado : ORIGINAL.resaltado,
    };
  }
  function leer(k) { try { return localStorage.getItem(k); } catch { return null; } }
  function escribir(k, v) { try { localStorage.setItem(k, v); } catch { /* sin espacio: el tema vale solo en esta sesión */ } }

  let actual = { ...ORIGINAL };
  function cargar() {
    try { const g = JSON.parse(leer(KEY)); if (g) return normalizar(g); } catch { /* guardado dañado: se ignora */ }
    const viejo = leer(ACCENT_KEY);                       // versión anterior: solo guardaba el color de acento
    if (esHex(viejo)) return normalizar({ preset: "custom", fondo: null, principal: viejo, resaltado: ORIGINAL.resaltado });
    return { ...ORIGINAL };
  }

  function inyectar(t) {
    if (typeof document === "undefined" || !document.head) return;
    let el = document.getElementById("tema-dinamico");
    if (!el) { el = document.createElement("style"); el.id = "tema-dinamico"; document.head.appendChild(el); }
    el.textContent = css(t);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t.principal);
    document.documentElement.style.removeProperty("--color-accent");   // por si quedó el color inline de una versión anterior
    document.documentElement.style.removeProperty("--accent-rgb");
  }

  function aplicar(t, guardarTema = true) {
    actual = normalizar(t);
    inyectar(actual);
    if (guardarTema) { escribir(KEY, JSON.stringify(actual)); }
    return actual;
  }
  const cambiar = (parcial) => aplicar({ ...actual, ...parcial, preset: "custom" });
  function aplicarPreset(id) {
    const p = PRESETS.find((x) => x.id === id);
    return p ? aplicar({ preset: p.id, fondo: p.fondo, principal: p.principal, resaltado: p.resaltado }) : actual;
  }
  const restablecer = () => aplicarPreset("original");

  // ── Modo claro / oscuro / automático ──
  const modoGuardado = () => { const m = leer(MODE_KEY); return m === "light" || m === "auto" ? m : "dark"; };
  const sistemaOscuro = () => typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;
  function aplicarModoAlCuerpo() {
    if (typeof document === "undefined" || !document.body) return;
    const m = modoGuardado();
    document.body.classList.toggle("dark", m === "dark" || (m === "auto" && sistemaOscuro()));
  }
  let escuchandoSistema = false;
  function setModo(m) {
    escribir(MODE_KEY, m === "light" || m === "auto" ? m : "dark");
    aplicarModoAlCuerpo();
    if (!escuchandoSistema && typeof matchMedia === "function") {
      escuchandoSistema = true;
      matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => { if (modoGuardado() === "auto") { aplicarModoAlCuerpo(); if (typeof _refreshThemeDependents === "function") _refreshThemeDependents(); } });
    }
  }

  // ── Preferencias de interfaz (solo en este dispositivo) ──
  const TAMANOS = { pequeno: 14, normal: 0, grande: 18 };           // 0 = tamaño propio de la app (se adapta a pantallas anchas)
  const DENSIDADES = new Set(["comoda", "compacta"]);
  function prefs() {
    let p = {}; try { p = JSON.parse(leer(PREFS_KEY)) || {}; } catch { /* dañado */ }
    return { tamano: p.tamano in TAMANOS ? p.tamano : "normal", densidad: DENSIDADES.has(p.densidad) ? p.densidad : "comoda" };
  }
  function aplicarPrefs(p = prefs()) {
    if (typeof document === "undefined") return p;
    const raiz = document.documentElement;
    if (TAMANOS[p.tamano]) raiz.style.fontSize = `${TAMANOS[p.tamano]}px`; else raiz.style.removeProperty("font-size");
    raiz.dataset.densidad = p.densidad;
    return p;
  }
  function setPrefs(parcial) { const p = { ...prefs(), ...parcial }; escribir(PREFS_KEY, JSON.stringify(p)); return aplicarPrefs(prefs()); }

  function iniciar() { actual = cargar(); inyectar(actual); aplicarPrefs(); return actual; }

  /** Contraste del color principal con las tarjetas y si hubo que matizarlo para leerse (3.5 o más es lo deseable). */
  function legibilidad(t = actual) {
    const k = tonos(t);
    return { claro: contraste(k.accentClaro, k.fondo ? k.fondo.claro.surface : "#ffffff"), oscuro: contraste(k.accentOscuro, k.fondo ? k.fondo.oscuro.surface : "#132428"),
      ajustadoClaro: k.ajustadoClaro, ajustadoOscuro: k.ajustadoOscuro };
  }

  return { PRESETS, ORIGINAL, esHex, contraste, textoSobre, ajustar, tonos, css, normalizar, cargar, aplicar, cambiar, aplicarPreset, restablecer,
    setModo, modoGuardado, aplicarModoAlCuerpo, prefs, setPrefs, aplicarPrefs, iniciar, legibilidad, get actual() { return actual; }, esOriginal };
})();

if (typeof document !== "undefined" && document.head) TEMA.iniciar();
if (typeof module !== "undefined") module.exports = TEMA;
