import { leerMontoCOP, esMontoRetiroValido } from "../../shared/montos.js";
import { obtenerCuentasDelUsuario } from "../../services/cuentas.js";
import { errorDelMonto, retirarDeCuenta } from "../../services/retiros.js";
import { obtenerSesion } from "../../shared/sesion.js";

const formulario = document.getElementById("form-retiro");
const selector = document.getElementById("retiro-cuenta");
const monto = document.getElementById("retiro-monto");
const boton = document.getElementById("retiro-enviar");
const mensaje = document.getElementById("retiro-mensaje");
const panel = document.getElementById("panel-retiro");
const pesos = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

let cuentas = [];
let enviando = false;
let cargando = false;

function cuentaSeleccionada() {
    return cuentas.find((cuenta) => String(cuenta.id) === selector.value);
}

function escribirResumen(campo, texto) {
    panel.querySelector(`[data-field="resumen-${campo}-retiro"]`).textContent = texto;
}

function actualizarResumen() {
    const cuenta = cuentaSeleccionada();
    const valor = leerMontoCOP(monto.value);
    escribirResumen("cuenta", cuenta ? `${cuenta.tipo} · ${cuenta.numero}` : "—");
    escribirResumen("monto", pesos.format(esMontoRetiroValido(valor) ? valor : 0));
    escribirResumen("saldo", cuenta ? pesos.format(cuenta.saldo) : "—");
    const proyeccionValida = cuenta && !errorDelMonto(valor, cuenta.saldo);
    escribirResumen("saldo-nuevo", proyeccionValida ? pesos.format(cuenta.saldo - valor) : "—");
}

function mostrarError(campo, texto) {
    const salida = document.getElementById(`${campo.id}-error`);
    salida.textContent = texto;
    salida.hidden = !texto;
    campo.setAttribute("aria-invalid", String(Boolean(texto)));
}

function actualizarControles() {
    const desactivar = cargando || enviando || !cuentas.some((cuenta) => !cuenta.bloqueada);
    selector.disabled = desactivar;
    monto.disabled = desactivar;
    boton.disabled = desactivar;
}

async function cargarCuentas() {
    if (cargando) return;
    const usuarioId = obtenerSesion();
    const anterior = selector.value;
    cargando = true;
    actualizarControles();
    cuentas = [];
    selector.replaceChildren(new Option("Selecciona una cuenta", ""));
    try {
        if (!usuarioId) throw new Error("Inicia sesión para retirar.");
        cuentas = await obtenerCuentasDelUsuario(usuarioId);
        for (const cuenta of cuentas) {
            const estado = cuenta.bloqueada ? " (bloqueada)" : "";
            const etiqueta = `${cuenta.tipo} · ${cuenta.numero} · ${pesos.format(cuenta.saldo)}${estado}`;
            const opcion = new Option(etiqueta, String(cuenta.id));
            opcion.disabled = Boolean(cuenta.bloqueada);
            selector.add(opcion);
        }
        const activa = cuentas.find((c) => String(c.id) === anterior && !c.bloqueada);
        selector.value = activa ? anterior : "";
        mensaje.textContent = cuentas.some((c) => !c.bloqueada) ? "" : "No tienes cuentas activas para retirar.";
    } catch (error) {
        mensaje.textContent = usuarioId ? "No se pudieron cargar tus cuentas. Vuelve a abrir la pestaña Retiro." : error.message;
    } finally {
        cargando = false;
        actualizarControles();
        actualizarResumen();
    }
}

async function confirmarRetiro(evento) {
    evento.preventDefault();
    if (enviando || cargando) return;

    const usuarioId = obtenerSesion();
    const cuenta = cuentaSeleccionada();
    const valor = leerMontoCOP(monto.value);
    const errorCuenta = !cuenta || cuenta.bloqueada ? "Selecciona una cuenta propia activa." : "";
    mostrarError(selector, errorCuenta);
    const errorMonto = cuenta ? errorDelMonto(valor, cuenta.saldo) : "";
    mostrarError(monto, errorMonto);
    if (errorCuenta || errorMonto) {
        (errorCuenta ? selector : monto).focus();
        return;
    }

    enviando = true;
    actualizarControles();
    try {
        const decision = await Swal.fire({
            icon: "question",
            title: "¿Confirmas el retiro?",
            text: `Retirar ${pesos.format(valor)} de tu cuenta ${cuenta.tipo} n.º ${cuenta.numero}.`,
            showCancelButton: true,
            confirmButtonText: "Confirmar retiro",
            cancelButtonText: "Cancelar"
        });
        if (!decision.isConfirmed) return;
        if (!usuarioId || obtenerSesion() !== usuarioId) throw new Error("La sesión cambió. Vuelve a iniciar sesión.");

        const saldo = await retirarDeCuenta(usuarioId, cuenta.id, valor);
        monto.value = "";
        await cargarCuentas();
        document.dispatchEvent(new Event("cuentas:retiro-realizado"));
        await Swal.fire("Retiro realizado", `Saldo después del retiro: ${pesos.format(saldo)}.`, "success");
    } catch (error) {
        await cargarCuentas();
        await Swal.fire("Revisa el retiro", error.message, "error");
    } finally {
        enviando = false;
        actualizarControles();
    }
}

selector.addEventListener("change", () => {
    mostrarError(selector, "");
    mostrarError(monto, "");
    actualizarResumen();
});
monto.addEventListener("input", () => {
    mostrarError(monto, "");
    actualizarResumen();
});
formulario.addEventListener("submit", confirmarRetiro);
document.getElementById("tab-retiro").addEventListener("click", cargarCuentas);
actualizarControles();
