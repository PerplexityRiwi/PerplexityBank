import { obtenerHistorialAdmin } from "../../services/transacciones.js";
import { administrador } from "./acceso.js";

const tabla = document.getElementById("admin-transacciones-cuerpo");

const mensaje = document.getElementById("admin-transacciones-mensaje");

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

async function cargarHistorialAdmin() {
    mensaje.textContent = "Cargando transacciones...";

    try {
        const {
            usuarios,
            cuentas,
            transacciones
        } = await obtenerHistorialAdmin();

        renderizarTransacciones(
            usuarios,
            cuentas,
            transacciones
        );

        mensaje.textContent =
            `${transacciones.length} transacciones registradas.`;

    } catch (error) {
        console.error(error);

        mensaje.textContent = error.message;
    }
}

if (administrador) {
    cargarHistorialAdmin();
}