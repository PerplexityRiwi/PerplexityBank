import { obtenerCuentasDelUsuario } from "../../services/cuentas.js";
import { obtenerTransaccionesDeVariasCuentas } from "../../services/transacciones.js";
import { obtenerSesion } from "../../shared/sesion.js";

const tabla = document.getElementById("movimientos-recientes");
const limiteMovimientos = 5;
const fecha = new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "America/Bogota"
});
const moneda = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
});

const tipos = new Map([
    ["deposito", { nombre: "Depósito", esIngreso: true }],
    ["retiro", { nombre: "Retiro", esIngreso: false }],
    ["transferencia_envio", { nombre: "Transferencia enviada", esIngreso: false }],
    ["transferencia_recepcion", { nombre: "Transferencia recibida", esIngreso: true }],
    ["pago_servicio", { nombre: "Pago de servicio", esIngreso: false }]
]);

function mostrarMensaje(texto) {
    tabla.replaceChildren();
    const celda = tabla.insertRow().insertCell();
    celda.colSpan = 4;
    celda.textContent = texto;
}

function agregarFila(movimiento, cuenta) {
    const fila = tabla.insertRow();
    const tipo = tipos.get(movimiento.type);

    const celdaFecha = fila.insertCell();
    const instante = new Date(movimiento.date);
    celdaFecha.textContent = Number.isNaN(instante.getTime()) ? "—" : fecha.format(instante);
    celdaFecha.className = "text-neutro-600";

    const descripcion = fila.insertCell();
    descripcion.textContent = movimiento.description?.trim() || tipo?.nombre || "Movimiento";

    const celdaCuenta = fila.insertCell();
    celdaCuenta.textContent = `**** ${String(cuenta.numero).slice(-4)}`;
    celdaCuenta.className = "text-neutro-600";

    const celdaMonto = fila.insertCell();
    celdaMonto.className = "text-right font-semibold";
    const importe = moneda.format(movimiento.amount);
    if (tipo) {
        const signo = tipo.esIngreso ? "+" : "−";
        celdaMonto.textContent = `${signo} ${importe}`;
        celdaMonto.classList.add(tipo.esIngreso ? "text-green-700" : "text-acento-700");
    } else {
        celdaMonto.textContent = importe;
    }
}

async function cargarMovimientosRecientes() {
    const usuarioId = obtenerSesion();
    if (!usuarioId) {
        mostrarMensaje("Inicia sesión para ver tus movimientos.");
        return;
    }

    mostrarMensaje("Cargando movimientos…");
    try {
        const cuentas = await obtenerCuentasDelUsuario(usuarioId);
        const cuentasPorId = new Map(cuentas.map((cuenta) => [String(cuenta.id), cuenta]));

        // El servicio del historial combina las cuentas y ordena por fecha descendente.
        const movimientos = await obtenerTransaccionesDeVariasCuentas(cuentas.map((cuenta) => cuenta.id));
        const recientes = movimientos
            .filter((movimiento) => cuentasPorId.has(String(movimiento.accountId)))
            .slice(0, limiteMovimientos);

        if (recientes.length === 0) {
            mostrarMensaje("Aún no tienes movimientos.");
            return;
        }

        tabla.replaceChildren();
        for (const movimiento of recientes) {
            agregarFila(movimiento, cuentasPorId.get(String(movimiento.accountId)));
        }
    } catch (error) {
        console.error(error);
        mostrarMensaje("No se pudieron cargar los movimientos. Actualiza la página para volver a intentarlo.");
    }
}

cargarMovimientosRecientes();
window.addEventListener("pageshow", (evento) => {
    if (evento.persisted) cargarMovimientosRecientes();
});
