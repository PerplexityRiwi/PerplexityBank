import { leerMontoCOP, esMontoOperacionValido, ERROR_MONTO_OPERACION } from "../../shared/montos.js";
import { obtenerCuentasDelUsuario } from "../../services/cuentas.js";
import { transferirEntreCuentas } from "../../services/transferencias.js";
import { obtenerSesion } from "../../shared/sesion.js";

const formulario = document.getElementById("form-transferencia");
if (!formulario) throw new Error("No se encontró el formulario de transferencia.");

const selectorOrigen = document.getElementById("transferencia-origen");
const selectorDestino = document.getElementById("transferencia-destino");
const campoMonto = document.getElementById("transferencia-monto");
const campoDescripcion = document.getElementById("transferencia-descripcion");
const botonEnviar = document.getElementById("transferencia-enviar");
const mensajeTransferencia = document.getElementById("transferencia-mensaje");
const campoResumenOrigen = document.querySelector('[data-field="resumen-origen-transferencia"]');
const campoResumenDestino = document.querySelector('[data-field="resumen-destino-transferencia"]');
const campoResumenMonto = document.querySelector('[data-field="resumen-monto-transferencia"]');
const campoResumenSaldoOrigen = document.querySelector('[data-field="resumen-saldo-origen-transferencia"]');
const campoResumenSaldoDestino = document.querySelector('[data-field="resumen-saldo-destino-transferencia"]');
const usuarioId = obtenerSesion();

const moneda = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
});

let cuentas = [];
let enviando = false;

function inicializarPestanas() {
    const pestanas = Array.from(document.querySelectorAll('[role="tab"][data-tab]'));

    for (const pestana of pestanas) {
        pestana.addEventListener("click", () => {
            for (const otraPestana of pestanas) {
                const activa = otraPestana === pestana;
                const panel = document.getElementById(`panel-${otraPestana.dataset.tab}`);

                otraPestana.classList.toggle("operacion-tab-activo", activa);
                otraPestana.setAttribute("aria-selected", String(activa));
                if (panel) panel.hidden = !activa;
            }
        });
    }
}

function cuentaPorId(id) {
    return cuentas.find((cuenta) => String(cuenta.id) === String(id));
}

function nombreCuenta(cuenta) {
    return `Cuenta ${cuenta.tipo.toLowerCase()} ···· ${String(cuenta.numero).slice(-4)}`;
}

function poblarSelector(selector, idSeleccionado = "") {
    const placeholder = selector.options[0];
    selector.replaceChildren(placeholder);

    for (const cuenta of cuentas) {
        const opcion = document.createElement("option");
        opcion.value = String(cuenta.id);
        opcion.textContent = `${nombreCuenta(cuenta)} — ${moneda.format(Number(cuenta.saldo))}${cuenta.bloqueada ? " (bloqueada)" : ""}`;
        opcion.disabled = Boolean(cuenta.bloqueada);
        selector.append(opcion);
    }

    selector.value = idSeleccionado;
}

function actualizarOpcionesDeCuenta() {
    for (const opcion of selectorOrigen.options) {
        if (opcion.value) {
            opcion.disabled = Boolean(cuentaPorId(opcion.value)?.bloqueada) || opcion.value === selectorDestino.value;
        }
    }

    for (const opcion of selectorDestino.options) {
        if (opcion.value) {
            opcion.disabled = Boolean(cuentaPorId(opcion.value)?.bloqueada) || opcion.value === selectorOrigen.value;
        }
    }
}

function mostrarError(campo, texto) {
    const salida = document.getElementById(`${campo.id}-error`);
    campo.setAttribute("aria-invalid", "true");
    if (salida) {
        salida.textContent = texto;
        salida.hidden = false;
    }
}

function limpiarError(campo) {
    const salida = document.getElementById(`${campo.id}-error`);
    campo.removeAttribute("aria-invalid");
    if (salida) {
        salida.textContent = "";
        salida.hidden = true;
    }
}

function limpiarErrores() {
    [selectorOrigen, selectorDestino, campoMonto].forEach(limpiarError);
}

function actualizarResumen() {
    const cuentaOrigen = cuentaPorId(selectorOrigen.value);
    const cuentaDestino = cuentaPorId(selectorDestino.value);
    const monto = leerMontoCOP(campoMonto.value);

    campoResumenOrigen.textContent = cuentaOrigen ? nombreCuenta(cuentaOrigen) : "—";
    campoResumenDestino.textContent = cuentaDestino ? nombreCuenta(cuentaDestino) : "—";
    campoResumenMonto.textContent = esMontoOperacionValido(monto) ? moneda.format(monto) : moneda.format(0);
    campoResumenSaldoOrigen.textContent = cuentaOrigen
        ? moneda.format(Number(cuentaOrigen.saldo) - (esMontoOperacionValido(monto) ? monto : 0))
        : "—";
    campoResumenSaldoDestino.textContent = cuentaDestino
        ? moneda.format(Number(cuentaDestino.saldo) + (esMontoOperacionValido(monto) ? monto : 0))
        : "—";
}

function validarFormulario() {
    limpiarErrores();

    const cuentaOrigen = cuentaPorId(selectorOrigen.value);
    const cuentaDestino = cuentaPorId(selectorDestino.value);
    const monto = leerMontoCOP(campoMonto.value);

    if (!cuentaOrigen) {
        mostrarError(selectorOrigen, "Selecciona una cuenta de origen.");
        return null;
    }

    if (!cuentaDestino) {
        mostrarError(selectorDestino, "Selecciona una cuenta de destino.");
        return null;
    }

    if (String(cuentaOrigen.id) === String(cuentaDestino.id)) {
        mostrarError(selectorDestino, "Elige una cuenta distinta a la de origen.");
        return null;
    }

    if (cuentaOrigen.bloqueada || cuentaDestino.bloqueada) {
        mostrarError(cuentaOrigen.bloqueada ? selectorOrigen : selectorDestino, "No puedes operar con una cuenta bloqueada.");
        return null;
    }

    if (!esMontoOperacionValido(monto)) {
        mostrarError(campoMonto, ERROR_MONTO_OPERACION);
        return null;
    }

    if (monto > Number(cuentaOrigen.saldo)) {
        mostrarError(campoMonto, "El monto supera el saldo disponible de la cuenta de origen.");
        return null;
    }

    return { cuentaOrigen, cuentaDestino, monto };
}

async function cargarCuentas() {
    if (usuarioId === null) {
        mensajeTransferencia.textContent = "Inicia sesión para consultar tus cuentas.";
        botonEnviar.disabled = true;
        return;
    }

    try {
        cuentas = await obtenerCuentasDelUsuario(usuarioId);
        poblarSelector(selectorOrigen);
        poblarSelector(selectorDestino);
        actualizarOpcionesDeCuenta();

        const cuentasActivas = cuentas.filter((cuenta) => !cuenta.bloqueada);
        botonEnviar.disabled = cuentasActivas.length < 2;
        mensajeTransferencia.textContent = cuentasActivas.length < 2
            ? "Necesitas al menos dos cuentas activas para transferir entre cuentas propias."
            : "";
        actualizarResumen();
    } catch (error) {
        console.error(error);
        selectorOrigen.disabled = true;
        selectorDestino.disabled = true;
        botonEnviar.disabled = true;
        mensajeTransferencia.textContent = "No se pudieron cargar tus cuentas. Verifica la conexión con la API e inténtalo de nuevo.";
    }
}

selectorOrigen.addEventListener("change", () => {
    limpiarError(selectorOrigen);
    if (selectorDestino.value === selectorOrigen.value) selectorDestino.value = "";
    actualizarOpcionesDeCuenta();
    actualizarResumen();
});

selectorDestino.addEventListener("change", () => {
    limpiarError(selectorDestino);
    if (selectorOrigen.value === selectorDestino.value) selectorOrigen.value = "";
    actualizarOpcionesDeCuenta();
    actualizarResumen();
});

campoMonto.addEventListener("input", () => {
    limpiarError(campoMonto);
    actualizarResumen();
});

formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (enviando) return;

    const datos = validarFormulario();
    if (!datos) return;

    enviando = true;
    botonEnviar.disabled = true;
    botonEnviar.setAttribute("aria-busy", "true");
    const descripcion = campoDescripcion.value.trim();

    try {
        const confirmacion = await Swal.fire({
            icon: "question",
            title: "¿Confirmas la transferencia?",
            text: `${moneda.format(datos.monto)} de ${nombreCuenta(datos.cuentaOrigen)} a ${nombreCuenta(datos.cuentaDestino)}.`,
            showCancelButton: true,
            confirmButtonText: "Confirmar transferencia",
            cancelButtonText: "Cancelar"
        });

        if (!confirmacion.isConfirmed) return;

        const resultado = await transferirEntreCuentas({
            usuarioId,
            cuentaOrigenId: datos.cuentaOrigen.id,
            cuentaDestinoId: datos.cuentaDestino.id,
            monto: datos.monto,
            descripcion
        });

        cuentas = cuentas.map((cuenta) => {
            if (String(cuenta.id) === String(resultado.cuentaOrigen.id)) return resultado.cuentaOrigen;
            if (String(cuenta.id) === String(resultado.cuentaDestino.id)) return resultado.cuentaDestino;
            return cuenta;
        });

        poblarSelector(selectorOrigen, String(resultado.cuentaOrigen.id));
        poblarSelector(selectorDestino, String(resultado.cuentaDestino.id));
        actualizarOpcionesDeCuenta();
        campoMonto.value = "";
        campoDescripcion.value = "";
        limpiarErrores();
        actualizarResumen();

        await Swal.fire({
            icon: "success",
            title: "Transferencia realizada",
            text: `${moneda.format(resultado.monto)} se transfirieron entre tus cuentas.`
        });
    } catch (error) {
        console.error(error);
        await Swal.fire({
            icon: "error",
            title: "No se pudo realizar la transferencia",
            text: error.message || "Verifica la conexión e inténtalo de nuevo."
        });
    } finally {
        enviando = false;
        botonEnviar.removeAttribute("aria-busy");
        botonEnviar.disabled = cuentas.filter((cuenta) => !cuenta.bloqueada).length < 2;
    }
});

document.addEventListener("cuentas:retiro-realizado", cargarCuentas);

inicializarPestanas();

const parametros = new URLSearchParams(window.location.search);
const tipo = parametros.get("tipo");

if (tipo) {
    const pestana = document.getElementById(`tab-${tipo}`);

    if (pestana) {
        pestana.click();
    }
}

cargarCuentas();
