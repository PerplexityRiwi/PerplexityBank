import { leerMontoCOP, esMontoOperacionValido, ERROR_MONTO_OPERACION } from "../../shared/montos.js";
import { obtenerSesion } from "../../shared/sesion.js";
import { obtenerCuentasDelUsuario } from "../../services/cuentas.js";
import { buscarCuentaPorNumero, transferirATerceros } from "../../services/transferencias.js";

const formatoMoneda = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
});

let cuentasUsuario = [];
let cuentaDestinoEncontrada = null;

// ── Inicialización ──────────────────────────────────────────────

export async function inicializarTransferenciaTerceros() {
    const usuarioId = obtenerSesion();
    if (!usuarioId) return;

    await cargarCuentasOrigen(usuarioId);
    configurarBusqueda();
    configurarFormulario();
    actualizarResumen();
}

// ── Carga de cuentas origen ─────────────────────────────────────

async function cargarCuentasOrigen(usuarioId) {
    const selector = document.getElementById("terceros-origen");
    if (!selector) return;

    try {
        cuentasUsuario = await obtenerCuentasDelUsuario(usuarioId);

        selector.innerHTML = '<option value="">Selecciona una cuenta</option>';

        cuentasUsuario.forEach((cuenta) => {
            const opcion = document.createElement("option");
            opcion.value = cuenta.id;
            opcion.textContent = `${cuenta.tipo} · ${cuenta.numero} · ${formatoMoneda.format(cuenta.saldo)}`;

            if (cuenta.bloqueada) {
                opcion.disabled = true;
                opcion.textContent += " (bloqueada)";
            }

            selector.appendChild(opcion);
        });
    } catch (error) {
        console.error("Error al cargar cuentas:", error);
        selector.innerHTML = '<option value="">Error al cargar cuentas</option>';
    }
}

// ── Busqueda de cuenta destino ──────────────────────────────────

function configurarBusqueda() {
    const botonBuscar = document.getElementById("terceros-buscar");
    const inputNumero = document.getElementById("terceros-numero-destino");

    if (!botonBuscar || !inputNumero) return;

    botonBuscar.addEventListener("click", buscarCuenta);

    inputNumero.addEventListener("keydown", (evento) => {
        if (evento.key === "Enter") {
            evento.preventDefault();
            buscarCuenta();
        }
    });

    inputNumero.addEventListener("input", () => {
        cuentaDestinoEncontrada = null;
        ocultarInfoDestino();
        ocultarError("terceros-error-destino");
        actualizarResumen();
    });
}

async function buscarCuenta() {
    const inputNumero = document.getElementById("terceros-numero-destino");
    const botonBuscar = document.getElementById("terceros-buscar");
    const numero = inputNumero?.value.trim();

    if (!numero) {
        mostrarError("terceros-error-destino", "Ingresa un número de cuenta.");
        return;
    }

    botonBuscar.disabled = true;
    botonBuscar.textContent = "Buscando...";
    ocultarError("terceros-error-destino");
    ocultarInfoDestino();

    try {
        const cuenta = await buscarCuentaPorNumero(numero);

        if (!cuenta) {
            cuentaDestinoEncontrada = null;
            mostrarError("terceros-error-destino", "No se encontró una cuenta con ese número.");
            actualizarResumen();
            return;
        }

        const usuarioId = obtenerSesion();
        if (String(cuenta.userId) === String(usuarioId)) {
            cuentaDestinoEncontrada = null;
            mostrarError("terceros-error-destino", "Esa cuenta te pertenece. Usa la pestaña 'Transferencia' para cuentas propias.");
            actualizarResumen();
            return;
        }

        if (cuenta.bloqueada) {
            cuentaDestinoEncontrada = null;
            mostrarError("terceros-error-destino", "La cuenta destino está bloqueada.");
            actualizarResumen();
            return;
        }

        cuentaDestinoEncontrada = cuenta;
        mostrarInfoDestino(cuenta);
        actualizarResumen();
    } catch (error) {
        console.error("Error buscando cuenta:", error);
        mostrarError("terceros-error-destino", "Ocurrió un error al buscar la cuenta. Intenta de nuevo.");
    } finally {
        botonBuscar.disabled = false;
        botonBuscar.textContent = "Verificar";
    }
}

function mostrarInfoDestino(cuenta) {
    const contenedor = document.getElementById("terceros-info-destino");
    if (!contenedor) return;

    contenedor.innerHTML = `
        <div class="bg-marca/5 border-t-2 border-marca p-4 mt-2">
            <p class="text-xs uppercase tracking-wider text-texto/60 mb-1">Cuenta destino verificada</p>
            <p class="font-medium text-texto">${cuenta.tipo} · ${cuenta.numero}</p>
        </div>
    `;
    contenedor.classList.remove("hidden");
}

function ocultarInfoDestino() {
    const contenedor = document.getElementById("terceros-info-destino");
    if (contenedor) {
        contenedor.innerHTML = "";
        contenedor.classList.add("hidden");
    }
}

// ── Formulario ──────────────────────────────────────────────────

function configurarFormulario() {
    const formulario = document.getElementById("form-terceros");
    const inputMonto = document.getElementById("terceros-monto");
    const selectorOrigen = document.getElementById("terceros-origen");

    if (inputMonto) {
        inputMonto.addEventListener("input", actualizarResumen);
    }

    if (selectorOrigen) {
        selectorOrigen.addEventListener("change", actualizarResumen);
    }

    if (formulario) {
        formulario.addEventListener("submit", enviarTransferencia);
    }
}

function actualizarResumen() {
    const montoEl = document.getElementById("terceros-resumen-monto");
    const origenEl = document.getElementById("terceros-resumen-origen");
    const destinoEl = document.getElementById("terceros-resumen-destino");
    const saldoEl = document.getElementById("terceros-resumen-saldo");

    const selectorOrigen = document.getElementById("terceros-origen");
    const inputMonto = document.getElementById("terceros-monto");

    const cuentaOrigenId = selectorOrigen?.value;
    const cuentaOrigen = cuentasUsuario.find((c) => String(c.id) === String(cuentaOrigenId));
    const valor = leerMontoCOP(inputMonto?.value);
    const monto = esMontoOperacionValido(valor) ? valor : 0;

    if (montoEl) {
        montoEl.textContent = monto > 0 ? formatoMoneda.format(monto) : "$ 0";
    }

    if (origenEl) {
        origenEl.textContent = cuentaOrigen
            ? `${cuentaOrigen.tipo} · ${cuentaOrigen.numero}`
            : "Sin seleccionar";
    }

    if (destinoEl) {
        destinoEl.textContent = cuentaDestinoEncontrada
            ? `${cuentaDestinoEncontrada.tipo} · ${cuentaDestinoEncontrada.numero}`
            : "Sin verificar";
    }

    if (saldoEl && cuentaOrigen) {
        const saldoRestante = cuentaOrigen.saldo - monto;
        saldoEl.textContent = formatoMoneda.format(Math.max(saldoRestante, 0));

        if (monto > cuentaOrigen.saldo) {
            saldoEl.classList.add("text-red-600");
        } else {
            saldoEl.classList.remove("text-red-600");
        }
    } else if (saldoEl) {
        saldoEl.textContent = "—";
    }
}

async function enviarTransferencia(evento) {
    evento.preventDefault();

    const usuarioId = obtenerSesion();
    if (!usuarioId) return;

    const selectorOrigen = document.getElementById("terceros-origen");
    const inputMonto = document.getElementById("terceros-monto");
    const inputDescripcion = document.getElementById("terceros-descripcion");
    const botonEnviar = document.getElementById("terceros-enviar");

    const cuentaOrigenId = selectorOrigen?.value;
    const monto = leerMontoCOP(inputMonto?.value);
    const descripcion = inputDescripcion?.value.trim() || "";

    // Validaciones
    if (!cuentaOrigenId) {
        mostrarError("terceros-error-general", "Selecciona una cuenta de origen.");
        return;
    }

    if (!cuentaDestinoEncontrada) {
        mostrarError("terceros-error-general", "Verifica la cuenta destino antes de transferir.");
        return;
    }

    if (!esMontoOperacionValido(monto)) {
        mostrarError("terceros-error-general", ERROR_MONTO_OPERACION);
        return;
    }

    const cuentaOrigen = cuentasUsuario.find((c) => String(c.id) === String(cuentaOrigenId));
    if (!cuentaOrigen) return;

    if (monto > cuentaOrigen.saldo) {
        mostrarError("terceros-error-general", "El monto supera el saldo disponible.");
        return;
    }

    ocultarError("terceros-error-general");

    // Confirmacion con SweetAlert2
    const confirmacion = await Swal.fire({
        title: "Confirmar transferencia a terceros",
        html: `
            <div style="text-align: left; font-size: 14px; line-height: 1.8;">
                <p><strong>Origen:</strong> ${cuentaOrigen.tipo} · ${cuentaOrigen.numero}</p>
                <p><strong>Destino:</strong> ${cuentaDestinoEncontrada.tipo} · ${cuentaDestinoEncontrada.numero}</p>
                <p><strong>Monto:</strong> ${formatoMoneda.format(monto)}</p>
                ${descripcion ? `<p><strong>Descripción:</strong> ${descripcion}</p>` : ""}
            </div>
        `,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Transferir",
        cancelButtonText: "Cancelar",
        confirmButtonColor: "#ec3013"
    });

    if (!confirmacion.isConfirmed) return;

    botonEnviar.disabled = true;
    botonEnviar.textContent = "Procesando...";

    try {
        const resultado = await transferirATerceros({
            usuarioId,
            cuentaOrigenId,
            numeroCuentaDestino: cuentaDestinoEncontrada.numero,
            monto,
            descripcion
        });

        // Recibo de exito
        await Swal.fire({
            title: "Transferencia exitosa",
            html: `
                <div style="text-align: left; font-size: 14px; line-height: 1.8;">
                    <p><strong>Monto:</strong> ${formatoMoneda.format(resultado.monto)}</p>
                    <p><strong>Desde:</strong> ${resultado.cuentaOrigen.tipo} · ${resultado.cuentaOrigen.numero}</p>
                    <p><strong>Hacia:</strong> ${resultado.cuentaDestino.tipo} · ${resultado.cuentaDestino.numero}</p>
                    <p><strong>Nuevo saldo:</strong> ${formatoMoneda.format(resultado.cuentaOrigen.saldo)}</p>
                </div>
            `,
            icon: "success",
            confirmButtonText: "Aceptar",
            confirmButtonColor: "#ec3013"
        });

        // Reiniciar formulario
        selectorOrigen.value = "";
        inputMonto.value = "";
        if (inputDescripcion) inputDescripcion.value = "";
        document.getElementById("terceros-numero-destino").value = "";
        cuentaDestinoEncontrada = null;
        ocultarInfoDestino();

        await cargarCuentasOrigen(usuarioId);
        actualizarResumen();
    } catch (error) {
        console.error("Error en transferencia a terceros:", error);

        await Swal.fire({
            title: "Error",
            text: error.message || "No se pudo completar la transferencia.",
            icon: "error",
            confirmButtonText: "Aceptar",
            confirmButtonColor: "#ec3013"
        });
    } finally {
        botonEnviar.disabled = false;
        botonEnviar.textContent = "Transferir a terceros";
    }
}

// ── Helpers ─────────────────────────────────────────────────────

function mostrarError(id, mensaje) {
    const contenedor = document.getElementById(id);
    if (contenedor) {
        contenedor.textContent = mensaje;
        contenedor.classList.remove("hidden");
    }
}

function ocultarError(id) {
    const contenedor = document.getElementById(id);
    if (contenedor) {
        contenedor.textContent = "";
        contenedor.classList.add("hidden");
    }
}

// ── Auto-inicialización ─────────────────────────────────────────

inicializarTransferenciaTerceros();
