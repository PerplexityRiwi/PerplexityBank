import { obtenerCuentasDelUsuario } from "../../services/cuentas.js";
import { obtenerServiciosDisponibles, pagarServicio } from "../../services/pagos-servicios.js";
import { obtenerSesion } from "../../shared/sesion.js";

const formulario = document.getElementById("form-pago-servicios");
if (!formulario) throw new Error("No se encontró el formulario de pago de servicios.");

const selectorServicio = document.getElementById("pago-servicios-servicio");
const campoReferencia = document.getElementById("pago-servicios-referencia");
const etiquetaReferencia = document.getElementById("pago-servicios-referencia-label");
const selectorCuenta = document.getElementById("pago-servicios-cuenta");
const campoMonto = document.getElementById("pago-servicios-monto");
const botonEnviar = document.getElementById("pago-servicios-enviar");
const mensaje = document.getElementById("pago-servicios-mensaje");
const descripcionServicio = document.getElementById("pago-servicios-descripcion");
const resumenServicio = document.getElementById("pago-servicios-resumen-servicio");
const resumenReferencia = document.getElementById("pago-servicios-resumen-referencia");
const resumenCuenta = document.getElementById("pago-servicios-resumen-cuenta");
const resumenMonto = document.getElementById("pago-servicios-resumen-monto");
const resumenSaldo = document.getElementById("pago-servicios-resumen-saldo");

const moneda = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
});

let servicios = [];
let cuentas = [];
let enviando = false;
const camposTocados = new Set();
let intentoEnvio = false;

function servicioSeleccionado() {
    return servicios.find((servicio) => String(servicio.id) === selectorServicio.value);
}

function cuentaSeleccionada() {
    return cuentas.find((cuenta) => String(cuenta.id) === selectorCuenta.value && !cuenta.bloqueada);
}

function nombreCuenta(cuenta) {
    return `${cuenta.tipo} **** ${String(cuenta.numero).slice(-4)}`;
}

function mostrarError(id, texto) {
    const campo = document.getElementById(id);
    const salida = document.getElementById(`${id}-error`);
    if (campo) campo.setAttribute("aria-invalid", "true");
    if (salida) {
        salida.textContent = texto;
        salida.hidden = texto === "";
    }
}

function limpiarError(id) {
    const campo = document.getElementById(id);
    const salida = document.getElementById(`${id}-error`);
    if (campo) campo.removeAttribute("aria-invalid");
    if (salida) {
        salida.textContent = "";
        salida.hidden = true;
    }
}

async function cargarCatalogo() {
    selectorServicio.disabled = true;
    mensaje.textContent = "Cargando catálogo de servicios...";
    try {
        servicios = await obtenerServiciosDisponibles();
        selectorServicio.replaceChildren(new Option("Selecciona un servicio", ""));

        for (const servicio of servicios) {
            selectorServicio.add(new Option(`${servicio.nombre} · ${servicio.categoria}`, String(servicio.id)));
        }

        selectorServicio.disabled = servicios.length === 0;
        mensaje.textContent = servicios.length
            ? "Selecciona el servicio que deseas pagar."
            : "No hay servicios disponibles en este momento.";
    } catch (error) {
        console.error(error);
        mensaje.textContent = "No se pudo cargar el catálogo. Verifica que JSON Server esté activo.";
    }
}

async function cargarCuentas() {
    const usuarioId = obtenerSesion();
    if (!usuarioId) {
        mensaje.textContent = "Inicia sesión para consultar tus cuentas.";
        return;
    }

    selectorCuenta.disabled = true;
    try {
        cuentas = await obtenerCuentasDelUsuario(usuarioId);
        selectorCuenta.replaceChildren(new Option("Selecciona una cuenta", ""));

        for (const cuenta of cuentas) {
            const opcion = new Option(`${nombreCuenta(cuenta)} — ${moneda.format(Number(cuenta.saldo))}${cuenta.bloqueada ? " (bloqueada)" : ""}`, String(cuenta.id));
            opcion.disabled = Boolean(cuenta.bloqueada);
            selectorCuenta.add(opcion);
        }

        selectorCuenta.disabled = !cuentas.some((cuenta) => !cuenta.bloqueada);
        if (selectorCuenta.disabled) mensaje.textContent = "No tienes cuentas activas para realizar el pago.";
    } catch (error) {
        console.error(error);
        mensaje.textContent = "No se pudieron cargar tus cuentas.";
    }
}

function actualizarServicio() {
    const servicio = servicioSeleccionado();
    campoReferencia.value = "";
    campoReferencia.disabled = !servicio;
    campoReferencia.placeholder = servicio?.placeholderReferencia || "Selecciona primero un servicio";
    etiquetaReferencia.textContent = servicio?.referenciaLabel || "Referencia de pago";
    descripcionServicio.textContent = servicio?.descripcion || "";
    limpiarError("pago-servicios-referencia");
    actualizarResumen();
    validarFormulario();
}

function actualizarResumen() {
    const servicio = servicioSeleccionado();
    const cuenta = cuentaSeleccionada();
    const monto = campoMonto.valueAsNumber;
    const montoValido = Number.isSafeInteger(monto) && monto >= 1000 && monto % 1000 === 0;

    resumenServicio.textContent = servicio?.nombre || "—";
    resumenReferencia.textContent = campoReferencia.value.trim() || "—";
    resumenCuenta.textContent = cuenta ? nombreCuenta(cuenta) : "—";
    resumenMonto.textContent = montoValido ? moneda.format(monto) : moneda.format(0);
    resumenSaldo.textContent = cuenta && montoValido && monto <= Number(cuenta.saldo)
        ? moneda.format(Number(cuenta.saldo) - monto)
        : "—";
}

function validarFormulario() {
    const servicio = servicioSeleccionado();
    const cuenta = cuentaSeleccionada();
    const referencia = campoReferencia.value.trim();
    const monto = campoMonto.valueAsNumber;
    let valido = true;

    if (!servicio) {
        if (intentoEnvio || camposTocados.has("pago-servicios-servicio")) {
            mostrarError("pago-servicios-servicio", "Selecciona un servicio del catálogo.");
        }
        valido = false;
    } else limpiarError("pago-servicios-servicio");

    if (referencia.length < 3 || referencia.length > 40) {
        if (intentoEnvio || camposTocados.has("pago-servicios-referencia")) {
            mostrarError("pago-servicios-referencia", "Ingresa una referencia de entre 3 y 40 caracteres.");
        }
        valido = false;
    } else limpiarError("pago-servicios-referencia");

    if (!cuenta) {
        if (intentoEnvio || camposTocados.has("pago-servicios-cuenta")) {
            mostrarError("pago-servicios-cuenta", "Selecciona una cuenta activa.");
        }
        valido = false;
    } else limpiarError("pago-servicios-cuenta");

    if (campoMonto.value === "" || !Number.isSafeInteger(monto) || monto < 1000 || monto % 1000 !== 0) {
        if (intentoEnvio || camposTocados.has("pago-servicios-monto")) {
            mostrarError("pago-servicios-monto", "Ingresa un monto válido de al menos $1.000 y en múltiplos de $1.000.");
        }
        valido = false;
    } else if (cuenta && monto > Number(cuenta.saldo)) {
        if (intentoEnvio || camposTocados.has("pago-servicios-monto")) {
            mostrarError("pago-servicios-monto", "El monto supera el saldo disponible.");
        }
        valido = false;
    } else limpiarError("pago-servicios-monto");

    botonEnviar.disabled = enviando || !valido;
    return valido;
}

selectorServicio.addEventListener("change", () => {
    camposTocados.add("pago-servicios-servicio");
    actualizarServicio();
});
selectorCuenta.addEventListener("change", () => {
    camposTocados.add("pago-servicios-cuenta");
    actualizarResumen();
    validarFormulario();
});
campoReferencia.addEventListener("input", () => {
    camposTocados.add("pago-servicios-referencia");
    actualizarResumen();
    validarFormulario();
});
campoMonto.addEventListener("input", () => {
    camposTocados.add("pago-servicios-monto");
    actualizarResumen();
    validarFormulario();
});

formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    intentoEnvio = true;
    ["pago-servicios-servicio", "pago-servicios-referencia", "pago-servicios-cuenta", "pago-servicios-monto"]
        .forEach((id) => camposTocados.add(id));
    if (enviando || !validarFormulario()) return;

    const servicio = servicioSeleccionado();
    const cuenta = cuentaSeleccionada();
    const referencia = campoReferencia.value.trim();
    const monto = campoMonto.valueAsNumber;
    const usuarioId = obtenerSesion();
    const saldoNuevo = Number(cuenta.saldo) - monto;

    enviando = true;
    botonEnviar.disabled = true;

    try {
        const confirmacion = await Swal.fire({
            title: "¿Confirmar pago?",
            icon: "question",
            html: `
                <p><strong>Servicio:</strong> ${escaparHtml(servicio.nombre)}</p>
                <p><strong>Referencia:</strong> ${escaparHtml(referencia)}</p>
                <p><strong>Cuenta:</strong> ${escaparHtml(nombreCuenta(cuenta))}</p>
                <p><strong>Valor:</strong> ${moneda.format(monto)}</p>
                <p><strong>Saldo después del pago:</strong> ${moneda.format(saldoNuevo)}</p>
            `,
            showCancelButton: true,
            confirmButtonText: "Pagar servicio",
            cancelButtonText: "Cancelar",
            reverseButtons: true
        });

        if (!confirmacion.isConfirmed) return;
        if (!usuarioId || obtenerSesion() !== usuarioId) {
            throw new Error("La sesión cambió. Vuelve a iniciar sesión.");
        }

        const resultado = await pagarServicio({
            usuarioId,
            cuentaId: cuenta.id,
            servicioId: servicio.id,
            referencia,
            monto
        });

        formulario.reset();
        camposTocados.clear();
        intentoEnvio = false;
        actualizarServicio();
        await cargarCuentas();
        actualizarResumen();

        await Swal.fire({
            icon: "success",
            title: "¡Pago exitoso!",
            html: `
                <p><strong>Comprobante:</strong> ${escaparHtml(String(resultado.transaccion.id))}</p>
                <p><strong>Servicio:</strong> ${escaparHtml(resultado.servicio.nombre)}</p>
                <p><strong>Referencia:</strong> ${escaparHtml(referencia)}</p>
                <p><strong>Valor pagado:</strong> ${moneda.format(resultado.monto)}</p>
                <p><strong>Saldo final:</strong> ${moneda.format(resultado.cuenta.saldo)}</p>
                <p><strong>Fecha:</strong> ${new Date(resultado.transaccion.date).toLocaleString("es-CO")}</p>
            `,
            confirmButtonText: "Aceptar"
        });
    } catch (error) {
        console.error(error);
        await Swal.fire({
            icon: "error",
            title: "No se pudo realizar el pago",
            text: error instanceof TypeError
                ? "No se pudo conectar con el servidor. Verifica JSON Server e inténtalo nuevamente."
                : error.message
        });
    } finally {
        enviando = false;
        validarFormulario();
    }
});

function escaparHtml(valor) {
    return String(valor).replace(/[&<>"']/g, (caracter) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caracter]);
}

botonEnviar.disabled = true;
Promise.all([cargarCatalogo(), cargarCuentas()]).then(() => {
    actualizarResumen();
    validarFormulario();
});
