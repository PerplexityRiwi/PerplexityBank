import { obtenerCuentasDelUsuario } from "../../services/cuentas.js";
import { obtenerSesion } from "../../shared/sesion.js";
import { depositarEnCuenta } from "../../services/depositos.js";
const formulario = document.getElementById("form-deposito");
const selector = document.getElementById("deposito-cuenta");
const botonDepositar = document.getElementById("deposito-enviar");
const mensaje = document.getElementById("deposito-mensaje");
const monto = document.getElementById("deposito-monto");
const resumenCuenta = document.querySelector(
    '[data-field="resumen-cuenta-deposito"]'
);
const resumenMonto = document.querySelector(
    '[data-field="resumen-monto-deposito"]'
);
const resumenSaldo = document.querySelector(
    '[data-field="resumen-saldo-deposito"]'
);
const resumenSaldoNuevo = document.querySelector(
    '[data-field="resumen-saldo-nuevo-deposito"]'
);
const formatoMoneda = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
});
const errorMonto = document.getElementById("deposito-monto-error");
const descripcion = document.getElementById("deposito-descripcion");

let cuentas = [];
let enviando = false;

async function cargarCuentas() {
    const usuarioId = obtenerSesion();

    if (!usuarioId) return;

    selector.disabled = true;
    mensaje.textContent = "Cargando cuentas...";

    try {
        cuentas = await obtenerCuentasDelUsuario(usuarioId);

        selector.replaceChildren(
            new Option("Selecciona una cuenta", "")
        );

        for (const cuenta of cuentas) {
            const numero = String(cuenta.numero).slice(-4);
            const estado = cuenta.bloqueada ? " (Bloqueada)" : "";

            const opcion = new Option(
                `${cuenta.tipo} **** ${numero}${estado}`,
                String(cuenta.id)
            );

            opcion.disabled = cuenta.bloqueada;

            selector.add(opcion);
        }

        const hayCuentasActivas = cuentas.some(
            cuenta => !cuenta.bloqueada
        );

        selector.disabled = !hayCuentasActivas;

        mensaje.textContent = hayCuentasActivas
            ? ""
            : "No tienes cuentas activas para depositar.";

    } catch (error) {
        console.error(error);
        mensaje.textContent = "No se pudieron cargar las cuentas.";
    }
}

botonDepositar.disabled = true;

formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    if (enviando || !validarDeposito()) return;

    const cuenta = obtenerCuentaSeleccionada();
    const valor = monto.valueAsNumber;
    const numero = String(cuenta.numero).slice(-4);
    const saldoNuevo = Number(cuenta.saldo) + valor;
    const usuarioId = obtenerSesion();
    const detalle = descripcion.value.trim();

    enviando = true;
    botonDepositar.disabled = true;

    try {
        const confirmacion = await Swal.fire({
            title: "¿Confirmar depósito?",
            icon: "question",
            html: `
                <p><strong>Cuenta destino:</strong> ${cuenta.tipo} **** ${numero}</p>
                <p><strong>Monto:</strong> ${formatoMoneda.format(valor)}</p>
                <p><strong>Saldo actual:</strong> ${formatoMoneda.format(cuenta.saldo)}</p>
                <p><strong>Nuevo saldo:</strong> ${formatoMoneda.format(saldoNuevo)}</p>
            `,
            showCancelButton: true,
            confirmButtonText: "Confirmar depósito",
            cancelButtonText: "Cancelar",
            reverseButtons: true
        });

        if (!confirmacion.isConfirmed) return;

        if (!usuarioId || obtenerSesion() !== usuarioId) {
            throw new Error("La sesión cambió. Vuelve a iniciar sesión.");
        }

        const transaccion = await depositarEnCuenta(
            usuarioId,
            cuenta.id,
            valor,
            detalle
        );

        formulario.reset();

        await cargarCuentas();

        actualizarResumen();

        await Swal.fire({
            icon: "success",
            title: "¡Depósito exitoso!",
            html: `
                <p><strong>Comprobante:</strong> ${transaccion.id}</p>
                <p><strong>Cuenta:</strong> ${cuenta.tipo} **** ${numero}</p>
                <p><strong>Monto depositado:</strong> ${formatoMoneda.format(transaccion.amount)}</p>
                <p><strong>Saldo final:</strong> ${formatoMoneda.format(transaccion.balanceAfter)}</p>
                <p><strong>Fecha:</strong> ${new Date(transaccion.date).toLocaleString("es-CO")}</p>
            `,
            confirmButtonText: "Aceptar"
        });

    } catch (error) {
        console.error(error);

        await Swal.fire({
            icon: "error",
            title: "Error en el depósito",
            text: error instanceof TypeError
                ? "Revisa el saldo y el historial antes de repetir el depósito."
                : error.message
        });

    } finally {
        enviando = false;

        if (selector.value && monto.value !== "") {
            validarDeposito();
        } else {
            botonDepositar.disabled = true;
        }
    }
});

function obtenerCuentaSeleccionada() {
    return cuentas.find(
        cuenta => String(cuenta.id) === selector.value
            && !cuenta.bloqueada
    );
}

function validarDeposito() {
    const cuenta = obtenerCuentaSeleccionada();
    const valor = monto.valueAsNumber;

    let error = "";

    if (monto.validity.badInput) {
        error = "Ingresa un monto numérico válido.";
    } else if (monto.value === "") {
        error = "Ingresa el monto a depositar.";
    } else if (!Number.isFinite(valor) || valor <= 0) {
        error = "El monto debe ser mayor a cero.";
    } else if (!monto.validity.valid) {
        error = monto.validationMessage;
    }

    errorMonto.textContent = error;
    errorMonto.hidden = error === "";

    const formularioValido = Boolean(cuenta) && error === "";

    botonDepositar.disabled = enviando || !formularioValido;

    return formularioValido;
}

function actualizarResumen() {
    const cuenta = obtenerCuentaSeleccionada();
    const valor = monto.valueAsNumber;

    const montoValido = Number.isFinite(valor)
        && valor > 0
        && monto.validity.valid;

    resumenMonto.textContent = montoValido
        ? formatoMoneda.format(valor)
        : formatoMoneda.format(0);

    if (!cuenta) {
        resumenCuenta.textContent = "—";
        resumenSaldo.textContent = "—";
        resumenSaldoNuevo.textContent = "—";
        return;
    }

    const numero = String(cuenta.numero).slice(-4);
    const saldoActual = Number(cuenta.saldo);

    resumenCuenta.textContent = `${cuenta.tipo} **** ${numero}`;

    resumenSaldo.textContent = formatoMoneda.format(saldoActual);

    resumenSaldoNuevo.textContent = montoValido
        ? formatoMoneda.format(saldoActual + valor)
        : "—";
}

selector.addEventListener("change", () => {
    actualizarResumen();
    validarDeposito();
});

monto.addEventListener("input", () => {
    actualizarResumen();
    validarDeposito();
});

cargarCuentas();