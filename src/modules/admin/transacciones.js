import { obtenerHistorialAdmin } from "../../services/transacciones.js";
import { administrador } from "./acceso.js";

const tabla = document.getElementById("admin-transacciones-cuerpo");

const mensaje = document.getElementById("admin-transacciones-mensaje");

const filtroCliente = document.getElementById("admin-filtro-cliente");
const filtroCuenta = document.getElementById("admin-filtro-cuenta");
const filtroTipo = document.getElementById("admin-filtro-tipo");
const filtroDesde = document.getElementById("admin-filtro-desde");
const filtroHasta = document.getElementById("admin-filtro-hasta");
const botonLimpiar = document.getElementById("admin-filtro-limpiar");

const paginacion = document.getElementById("admin-paginacion");
const paginaInfo = document.getElementById("admin-pagina-info");
const botonAnterior = document.getElementById("admin-pagina-anterior");
const botonSiguiente = document.getElementById("admin-pagina-siguiente");

const POR_PAGINA = 10;

let historial = null;
let transaccionesFiltradas = [];
let paginaActual = 1;

const moneda = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
});

const fecha = new Intl.DateTimeFormat("es-CO", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Bogota"
});

const tipos = {
    deposito: "Depósito",
    retiro: "Retiro",
    transferencia_envio: "Transferencia enviada",
    transferencia_recepcion: "Transferencia recibida",
    pago_servicio: "Pago de servicios"
};

function agregarCelda(fila, contenido) {
    const celda = fila.insertCell();

    celda.textContent = contenido;

    return celda;
}

function renderizarTransacciones(usuarios, cuentas, transacciones) {
    tabla.replaceChildren();

    for (const transaccion of transacciones) {
        const cuenta = cuentas.find(
            cuenta => String(cuenta.id) === String(transaccion.accountId)
        );

        const usuario = usuarios.find(
            usuario => String(usuario.id) === String(cuenta?.userId)
        );

        const fila = tabla.insertRow();

        const ingreso =
            transaccion.type === "deposito" ||
            transaccion.type === "transferencia_recepcion";

        const signo = ingreso ? "+" : "-";

        agregarCelda(
            fila,
            fecha.format(new Date(transaccion.date))
        );

        agregarCelda(
            fila,
            usuario?.nombre ?? "Usuario desconocido"
        );

        agregarCelda(
            fila,
            cuenta
                ? `**** ${String(cuenta.numero).slice(-4)}`
                : "Cuenta no encontrada"
        );

        agregarCelda(
            fila,
            tipos[transaccion.type] ?? transaccion.type
        );

        agregarCelda(
            fila,
            transaccion.description ?? "-"
        );

        const monto = agregarCelda(
            fila,
            `${signo} ${moneda.format(transaccion.amount)}`
        );

        monto.className = ingreso
            ? "text-green-700 font-semibold text-right"
            : "text-acento-700 font-semibold text-right";

        const saldo = agregarCelda(
            fila,
            moneda.format(transaccion.balanceAfter)
        );

        saldo.className = "text-right";
    }
}

function poblarClientes() {
    filtroCliente.replaceChildren(
        new Option("Todos los usuarios", "")
    );

    for (const usuario of historial.usuarios) {
        filtroCliente.add(
            new Option(
                `${usuario.nombre} - ${usuario.documento}`,
                String(usuario.id)
            )
        );
    }
}

function poblarCuentas() {
    filtroCuenta.replaceChildren(
        new Option("Todas las cuentas", "")
    );

    for (const cuenta of historial.cuentas) {
        if (filtroCliente.value &&
            String(cuenta.userId) !== filtroCliente.value) {
            continue;
        }

        filtroCuenta.add(
            new Option(
                `${cuenta.tipo} **** ${String(cuenta.numero).slice(-4)}`,
                String(cuenta.id)
            )
        );
    }
}

function mostrarPagina() {
    const total = transaccionesFiltradas.length;

    const totalPaginas = Math.ceil(total / POR_PAGINA);

    const inicio = (paginaActual - 1) * POR_PAGINA;

    const movimientos = transaccionesFiltradas.slice(
        inicio,
        inicio + POR_PAGINA
    );

    renderizarTransacciones(
        historial.usuarios,
        historial.cuentas,
        movimientos
    );

    mensaje.textContent = total
        ? `${total} transacciones encontradas.`
        : "No hay movimientos para estos filtros.";

    paginaInfo.textContent =
        `Página ${paginaActual} de ${totalPaginas}`;

    paginacion.hidden = totalPaginas <= 1;

    botonAnterior.disabled = paginaActual <= 1;

    botonSiguiente.disabled = paginaActual >= totalPaginas;
}

async function cargarHistorialAdmin() {
    mensaje.textContent = "Cargando transacciones...";

    try {
        historial = await obtenerHistorialAdmin();

        poblarClientes();
        poblarCuentas();
        aplicarFiltros();

    } catch (error) {
        console.error(error);
        mensaje.textContent = error.message;
    }
}

filtroCliente.addEventListener("change", () => {
    if (!historial) return;

    poblarCuentas();
    aplicarFiltros();
});

[filtroCuenta, filtroTipo, filtroDesde, filtroHasta].forEach(campo => {
    campo.addEventListener("change", aplicarFiltros);
});

botonLimpiar.addEventListener("click", () => {
    if (!historial) return;

    filtroCliente.value = "";
    filtroTipo.value = "";
    filtroDesde.value = "";
    filtroHasta.value = "";

    poblarCuentas();
    aplicarFiltros();
});

botonAnterior.addEventListener("click", () => {
    if (paginaActual <= 1) return;

    paginaActual--;
    mostrarPagina();
});

botonSiguiente.addEventListener("click", () => {
    const totalPaginas = Math.ceil(
        transaccionesFiltradas.length / POR_PAGINA
    );

    if (paginaActual >= totalPaginas) return;

    paginaActual++;
    mostrarPagina();
});

if (administrador) {
    cargarHistorialAdmin();
}

function aplicarFiltros() {
    if (!historial) return;

    const desde = filtroDesde.value
        ? Date.parse(filtroDesde.value + "T00:00:00-05:00")
        : -Infinity;

    const hasta = filtroHasta.value
        ? Date.parse(filtroHasta.value + "T23:59:59.999-05:00")
        : Infinity;

    const cuentasDelCliente = new Set(
        historial.cuentas
            .filter(cuenta =>
                String(cuenta.userId) === filtroCliente.value
            )
            .map(cuenta => String(cuenta.id))
    );

    transaccionesFiltradas = historial.transacciones.filter(tx => {
        const id = String(tx.accountId);

        if (filtroCliente.value && !cuentasDelCliente.has(id)) {
            return false;
        }

        if (filtroCuenta.value && id !== filtroCuenta.value) {
            return false;
        }

        if (filtroTipo.value && tx.type !== filtroTipo.value) {
            return false;
        }

        const fechaTx = Date.parse(tx.date);

        return fechaTx >= desde && fechaTx <= hasta;
    });

    paginaActual = 1;

    mostrarPagina();

    if (desde > hasta) {
        mensaje.textContent =
            "La fecha inicial debe ser anterior o igual a la final.";
    }
}