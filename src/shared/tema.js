/**
 * Modulo de tema (modo claro / oscuro).
 * - Persiste la preferencia en localStorage.
 * - Si no hay preferencia guardada, respeta prefers-color-scheme del SO.
 * - Inyecta un boton de toggle en el header (.header-app) automaticamente.
 */

const CLAVE_TEMA = "perplexitybank.tema";

function obtenerTemaGuardado() {
    return localStorage.getItem(CLAVE_TEMA);
}

function temaDelSistema() {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function aplicarTema(tema) {
    if (tema === "dark") {
        document.documentElement.classList.add("dark");
    } else {
        document.documentElement.classList.remove("dark");
    }
}

function guardarTema(tema) {
    localStorage.setItem(CLAVE_TEMA, tema);
}

function temaActual() {
    return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function alternarTema() {
    const nuevo = temaActual() === "dark" ? "light" : "dark";
    aplicarTema(nuevo);
    guardarTema(nuevo);
    actualizarIcono();
}

// ── Icono del boton ─────────────────────────────────────────────

const SVG_SOL = `<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;

const SVG_LUNA = `<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;

function actualizarIcono() {
    const boton = document.getElementById("toggle-tema");
    if (!boton) return;

    if (temaActual() === "dark") {
        boton.innerHTML = SVG_SOL;
        boton.setAttribute("aria-label", "Cambiar a modo claro");
    } else {
        boton.innerHTML = SVG_LUNA;
        boton.setAttribute("aria-label", "Cambiar a modo oscuro");
    }
}

// ── Inyeccion del boton en el header ────────────────────────────


function inyectarBoton() {
    const header = document.querySelector(".header-app") 
        || document.querySelector("header");

    if (!header || document.getElementById("toggle-tema")) return;

    const contenedorDerecho = header.querySelector(".ml-auto") || header;

    const boton = document.createElement("button");
    boton.id = "toggle-tema";
    boton.type = "button";
    boton.className = "p-2 text-neutro-600 hover:text-tinta transition-colors";
    boton.setAttribute("aria-label", "Cambiar tema");

    boton.addEventListener("click", alternarTema);

    contenedorDerecho.appendChild(boton);

    actualizarIcono();
}

// ── Inicializacion ──────────────────────────────────────────────

function inicializar() {
    const guardado = obtenerTemaGuardado();
    const tema = guardado || temaDelSistema();
    aplicarTema(tema);
    inyectarBoton();

    // Escuchar cambios del sistema si no hay preferencia manual
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
        if (!obtenerTemaGuardado()) {
            aplicarTema(e.matches ? "dark" : "light");
            actualizarIcono();
        }
    });
}

inicializar();
