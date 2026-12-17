import { obtenerCuentasDelUsuario } from "../../services/cuentas.js";
import { obtenerTransaccionesDeVariasCuentas } from "../../services/transacciones.js";
import { obtenerSesion } from "../../shared/sesion.js";
import { descargarCsv } from "./exportar.js";
import { obtenerLimitesFechas, fechaEnIntervalo, renderizarGraficas } from "./graficas.js";

// --- Elementos del DOM ---

const filtroCuenta = document.getElementById("filtro-cuenta");
const filtroTipo = document.getElementById("filtro-tipo");
const filtroDesde = document.getElementById("filtro-fecha-desde");
const filtroHasta = document.getElementById("filtro-fecha-hasta");
const botonLimpiar = document.getElementById("filtro-limpiar");

const contenedorContenido = document.getElementById("historial-contenido");
const contenedorVacio = document.getElementById("historial-vacio");
const contenedorError = document.getElementById("historial-error");
const contenedorCargando = document.getElementById("historial-cargando");
const campoErrorMensaje = document.querySelector('[data-field="historial-error-mensaje"]');

const tablaCuerpo = document.getElementById("historial-tabla-cuerpo");
const listaMovil = document.getElementById("historial-lista-movil");

const contenedorPaginacion = document.getElementById("historial-paginacion");
const campoPaginaActual = document.querySelector('[data-field="pagina-actual"]');
const campoPaginaTotal = document.querySelector('[data-field="pagina-total"]');
const campoTotalRegistros = document.querySelector('[data-field="total-registros"]');
const botonAnterior = document.getElementById("paginacion-anterior");
const botonSiguiente = document.getElementById("paginacion-siguiente");
const botonExportar = document.getElementById("historial-exportar-csv");
const botonesPeriodo = document.querySelectorAll("[data-periodo-grafica]");

// --- Estado ---

const POR_PAGINA = 10;
let cuentas = [];
let todasLasTransacciones = [];
let transaccionesFiltradas = [];
let paginaActual = 1;
let periodoGrafica = 1;
let historialCargado = false;

const moneda = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
});

// --- Mapeo de tipos ---

const ETIQUETA_TIPO = {
    deposito: "Deposito",
    retiro: "Retiro",
    transferencia_envio: "Transferencia enviada",
    transferencia_recepcion: "Transferencia recibida"
};

/**
 * Determina si el tipo de movimiento es un ingreso (verde) o egreso (rojo).
 */
function esIngreso(tipo) {
    return tipo === "deposito" || tipo === "transferencia_recepcion";
}

// --- Utilidades de formato ---

function formatearFecha(fechaISO) {
    const fecha = new Date(fechaISO);
    return fecha.toLocaleDateString("es-CO", {
        year: "numeric",
        month: "short",
        day: "numeric"
    });
}

function formatearHora(fechaISO) {
    const fecha = new Date(fechaISO);
    return fecha.toLocaleTimeString("es-CO", {
        hour: "2-digit",
        minute: "2-digit"
    });
}

function numeroCuentaCorto(accountId) {
    const cuenta = cuentas.find((c) => String(c.id) === String(accountId));
    if (!cuenta) return `#${accountId}`;
    return `${cuenta.tipo} ···· ${String(cuenta.numero).slice(-4)}`;
}

// --- Vista: estados ---

function mostrarEstado(estado) {
    contenedorContenido.hidden = estado !== "contenido";
    contenedorVacio.hidden = estado !== "vacio";
    contenedorError.hidden = estado !== "error";
    contenedorCargando.hidden = estado !== "cargando";
}

// --- Vista: poblar selector de cuentas ---

function poblarFiltroCuentas() {
    // Mantener la opcion "Todas"
    const placeholder = filtroCuenta.options[0];
    filtroCuenta.replaceChildren(placeholder);

    for (const cuenta of cuentas) {
        const opcion = document.createElement("option");
        opcion.value = String(cuenta.id);
        opcion.textContent = `${cuenta.tipo} ···· ${String(cuenta.numero).slice(-4)}`;
        filtroCuenta.append(opcion);
    }
}

// --- Logica: filtrar ---

function aplicarFiltros() {
    if (!historialCargado) return;

    const cuentaId = filtroCuenta.value;
    const tipo = filtroTipo.value;
    const limites = obtenerLimitesFechas(filtroDesde.value, filtroHasta.value);

    transaccionesFiltradas = todasLasTransacciones.filter((tx) => {
        if (cuentaId && String(tx.accountId) !== cuentaId) return false;
        if (tipo && tx.type !== tipo) return false;

        if ((limites.inicio || limites.fin) && !fechaEnIntervalo(tx.date, limites)) return false;

        return true;
    });

    paginaActual = 1;
    renderizar();
}

function actualizarGraficas() {
    if (!historialCargado) return;

    const personalizado = Boolean(filtroDesde.value || filtroHasta.value);

    for (const boton of botonesPeriodo) {
        const activo = !personalizado && Number(boton.dataset.periodoGrafica) === periodoGrafica;
        boton.setAttribute("aria-pressed", String(activo));
    }

    // Usamos el historial completo, no la página ni el filtro por tipo de movimiento.
    renderizarGraficas({
        cuentas,
        transacciones: todasLasTransacciones,
        cuentaId: filtroCuenta.value,
        periodo: periodoGrafica,
        desde: filtroDesde.value,
        hasta: filtroHasta.value
    });
}

function aplicarFiltrosYGraficas() {
    aplicarFiltros();
    actualizarGraficas();
}

function limpiarFiltros() {
    filtroCuenta.value = "";
    filtroTipo.value = "";
    filtroDesde.value = "";
    filtroHasta.value = "";
    periodoGrafica = 1;
    aplicarFiltrosYGraficas();
}

// --- Vista: renderizar tabla y lista ---

function renderizar() {
    const total = transaccionesFiltradas.length;
    botonExportar.disabled = total === 0;

    if (total === 0) {
        mostrarEstado("vacio");
        contenedorPaginacion.hidden = true;
        return;
    }

    const totalPaginas = Math.ceil(total / POR_PAGINA);
    if (paginaActual > totalPaginas) paginaActual = totalPaginas;

    const inicio = (paginaActual - 1) * POR_PAGINA;
    const pagina = transaccionesFiltradas.slice(inicio, inicio + POR_PAGINA);

    // Tabla desktop
    tablaCuerpo.innerHTML = "";
    for (const tx of pagina) {
        const fila = document.createElement("tr");
        const ingreso = esIngreso(tx.type);
        const signo = ingreso ? "+" : "-";
        const colorMonto = ingreso ? "text-green-700" : "text-acento-700";

        fila.innerHTML = `
            <td>
                <span class="font-semibold">${formatearFecha(tx.date)}</span>
                <br><span class="text-xs text-neutro-600">${formatearHora(tx.date)}</span>
            </td>
            <td>
                <span class="inline-block border-2 ${ingreso ? "border-green-700 text-green-700" : "border-acento-700 text-acento-700"} px-2 py-0.5 text-xs font-bold uppercase tracking-wider">
                    ${ETIQUETA_TIPO[tx.type] ?? tx.type}
                </span>
            </td>
            <td class="max-w-[200px] truncate">${tx.description || "—"}</td>
            <td class="text-neutro-700">${numeroCuentaCorto(tx.accountId)}</td>
            <td class="text-right font-semibold ${colorMonto}">${signo} ${moneda.format(tx.amount)}</td>
            <td class="text-right text-neutro-700">${moneda.format(tx.balanceAfter)}</td>
        `;
        tablaCuerpo.append(fila);
    }

    // Lista movil
    listaMovil.innerHTML = "";
    for (const tx of pagina) {
        const ingreso = esIngreso(tx.type);
        const signo = ingreso ? "+" : "-";
        const colorMonto = ingreso ? "text-green-700" : "text-acento-700";

        const tarjeta = document.createElement("div");
        tarjeta.className = "border-2 border-tinta/10 bg-superficie p-4";
        tarjeta.innerHTML = `
            <div class="flex items-start justify-between gap-3">
                <div class="flex-1 min-w-0">
                    <p class="font-semibold text-sm truncate">${tx.description || ETIQUETA_TIPO[tx.type] || tx.type}</p>
                    <p class="text-xs text-neutro-600 mt-0.5">${numeroCuentaCorto(tx.accountId)}</p>
                    <p class="text-xs text-neutro-600 mt-0.5">${formatearFecha(tx.date)} · ${formatearHora(tx.date)}</p>
                </div>
                <div class="text-right shrink-0">
                    <p class="font-extrabold ${colorMonto}">${signo} ${moneda.format(tx.amount)}</p>
                    <p class="text-xs text-neutro-600 mt-0.5">Saldo: ${moneda.format(tx.balanceAfter)}</p>
                </div>
            </div>
            <div class="mt-2">
                <span class="inline-block border-2 ${ingreso ? "border-green-700 text-green-700" : "border-acento-700 text-acento-700"} px-2 py-0.5 text-xs font-bold uppercase tracking-wider">
                    ${ETIQUETA_TIPO[tx.type] ?? tx.type}
                </span>
            </div>
        `;
        listaMovil.append(tarjeta);
    }

    // Paginacion
    campoPaginaActual.textContent = paginaActual;
    campoPaginaTotal.textContent = totalPaginas;
    campoTotalRegistros.textContent = total;
    botonAnterior.disabled = paginaActual <= 1;
    botonSiguiente.disabled = paginaActual >= totalPaginas;
    contenedorPaginacion.hidden = totalPaginas <= 1;

    mostrarEstado("contenido");
}

// --- Eventos ---

filtroCuenta.addEventListener("change", aplicarFiltrosYGraficas);
filtroTipo.addEventListener("change", aplicarFiltros);
filtroDesde.addEventListener("change", aplicarFiltrosYGraficas);
filtroHasta.addEventListener("change", aplicarFiltrosYGraficas);
botonLimpiar.addEventListener("click", limpiarFiltros);

for (const boton of botonesPeriodo) {
    boton.addEventListener("click", () => {
        periodoGrafica = Number(boton.dataset.periodoGrafica);

        // Al volver a un período predefinido, quitamos las fechas personalizadas.
        if (filtroDesde.value || filtroHasta.value) {
            filtroDesde.value = "";
            filtroHasta.value = "";
            aplicarFiltros();
        }

        actualizarGraficas();
    });
}

botonAnterior.addEventListener("click", () => {
    if (paginaActual > 1) {
        paginaActual--;
        renderizar();
        window.scrollTo({ top: 0, behavior: "smooth" });
    }
});

botonSiguiente.addEventListener("click", () => {
    const totalPaginas = Math.ceil(transaccionesFiltradas.length / POR_PAGINA);
    if (paginaActual < totalPaginas) {
        paginaActual++;
        renderizar();
        window.scrollTo({ top: 0, behavior: "smooth" });
    }
});

botonExportar.addEventListener("click", () => {
    if (transaccionesFiltradas.length === 0) return;

    const encabezados = [
        "Fecha y hora",
        "Tipo",
        "Descripción",
        "Cuenta",
        "Monto (COP)",
        "Saldo posterior (COP)"
    ];

    const movimientos = transaccionesFiltradas.map(tx => [
        `${formatearFecha(tx.date)} ${formatearHora(tx.date)}`,
        ETIQUETA_TIPO[tx.type] ?? tx.type,
        tx.description ?? "",
        numeroCuentaCorto(tx.accountId),
        (esIngreso(tx.type) ? 1 : -1) * Number(tx.amount),
        Number(tx.balanceAfter)
    ]);

    descargarCsv([encabezados, ...movimientos]);
});

// --- Inicializacion ---

async function inicializar() {
    const usuarioId = obtenerSesion();

    if (!usuarioId) {
        mostrarEstado("error");
        campoErrorMensaje.textContent = "Inicia sesion para ver tu historial.";
        return;
    }

    mostrarEstado("cargando");

    try {
        cuentas = await obtenerCuentasDelUsuario(usuarioId);
        poblarFiltroCuentas();

        const ids = cuentas.map((c) => c.id);
        todasLasTransacciones = await obtenerTransaccionesDeVariasCuentas(ids);
        historialCargado = true;
        aplicarFiltrosYGraficas();
    } catch (error) {
        console.error(error);
        mostrarEstado("error");
        campoErrorMensaje.textContent = error.message || "No se pudieron cargar los movimientos.";
    }
}

inicializar();
