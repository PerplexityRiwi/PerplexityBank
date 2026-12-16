import { leerMontoCOP, esMontoOperacionValido, ERROR_MONTO_OPERACION } from "../../shared/montos.js";
import { obtenerCuentasDelUsuario } from "../../services/cuentas.js";
import {
    obtenerMetasDeAhorro,
    crearMetaDeAhorro,
    aportarAMeta,
    retirarDeMeta,
    cancelarMetaDeAhorro
} from "../../services/metas-ahorro.js";
import { obtenerSesion } from "../../shared/sesion.js";

const formulario = document.getElementById("form-crear-meta");
const selectorCuenta = document.getElementById("meta-cuenta");
const campoFecha = document.getElementById("meta-fecha");
const campoObjetivo = document.getElementById("meta-objetivo");
const botonCrear = document.getElementById("meta-crear");
const mensajeFormulario = document.getElementById("meta-form-mensaje");
const mensajeMetas = document.getElementById("metas-mensaje");
const listaMetas = document.getElementById("metas-lista");
const plantillaMeta = document.getElementById("plantilla-meta");
const moneda = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
});

let cuentas = [];
let metas = [];
let procesando = false;

function fechaLocalISO() {
    const hoy = new Date();
    return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
}

function formatearFecha(fecha) {
    if (!fecha) return "Sin fecha límite";
    const valor = new Date(`${fecha}T12:00:00`);
    return Number.isNaN(valor.getTime())
        ? "Sin fecha límite"
        : valor.toLocaleDateString("es-CO", { year: "numeric", month: "short", day: "numeric", timeZone: "America/Bogota" });
}

function cuentaDeMeta(meta) {
    return cuentas.find((cuenta) => String(cuenta.id) === String(meta.accountId));
}

function mostrarError(error, titulo = "No se pudo completar la operación") {
    console.error(error);
    if (window.Swal) {
        return Swal.fire({ icon: "error", title: titulo, text: error.message || "Inténtalo nuevamente." });
    }
    mensajeFormulario.textContent = error.message || "Ocurrió un error.";
}

function actualizarResumen() {
    const vigentes = metas.filter((meta) => meta.estado !== "cancelada");
    const totalAhorrado = vigentes.reduce((total, meta) => total + (Number(meta.montoActual) || 0), 0);
    const totalObjetivo = vigentes.reduce((total, meta) => total + (Number(meta.montoObjetivo) || 0), 0);
    document.getElementById("resumen-ahorrado").textContent = moneda.format(totalAhorrado);
    document.getElementById("resumen-activas").textContent = metas.filter((meta) => meta.estado === "activa").length;
    document.getElementById("resumen-objetivo").textContent = moneda.format(totalObjetivo);
}

function crearTarjeta(meta) {
    const tarjeta = plantillaMeta.content.firstElementChild.cloneNode(true);
    const actual = Number(meta.montoActual) || 0;
    const objetivo = Number(meta.montoObjetivo) || 0;
    const porcentaje = objetivo > 0 ? Math.min(100, Math.round((actual / objetivo) * 100)) : 0;
    const cuenta = cuentaDeMeta(meta);

    tarjeta.querySelector('[data-field="nombre"]').textContent = meta.nombre;
    tarjeta.querySelector('[data-field="descripcion"]').textContent = meta.descripcion || "Sin descripción adicional.";
    tarjeta.querySelector('[data-field="monto-actual"]').textContent = moneda.format(actual);
    tarjeta.querySelector('[data-field="monto-objetivo"]').textContent = moneda.format(objetivo);
    tarjeta.querySelector('[data-field="porcentaje"]').textContent = `${porcentaje}% completado · Faltan ${moneda.format(Math.max(0, objetivo - actual))}`;
    tarjeta.querySelector('[data-field="cuenta"]').textContent = cuenta
        ? `${cuenta.tipo} ···· ${String(cuenta.numero).slice(-4)}`
        : "Cuenta no disponible";
    tarjeta.querySelector('[data-field="fecha"]').textContent = formatearFecha(meta.fechaLimite);

    const barra = tarjeta.querySelector('[data-field="barra"]');
    barra.style.width = `${porcentaje}%`;
    tarjeta.querySelector('[role="progressbar"]').setAttribute("aria-valuenow", String(porcentaje));

    const estado = tarjeta.querySelector('[data-field="estado"]');
    const etiquetas = { activa: "Activa", completada: "Completada", cancelada: "Cancelada" };
    estado.textContent = etiquetas[meta.estado] || meta.estado;
    if (meta.estado === "completada") {
        estado.classList.add("border-green-700", "text-green-700");
    } else if (meta.estado === "cancelada") {
        estado.classList.add("border-acento-700", "text-acento-700");
    } else {
        estado.classList.add("border-tinta/30", "text-tinta");
    }

    const botonAportar = tarjeta.querySelector('[data-action="aportar"]');
    const botonRetirar = tarjeta.querySelector('[data-action="retirar"]');
    const botonCancelar = tarjeta.querySelector('[data-action="cancelar"]');

    botonAportar.hidden = meta.estado !== "activa";
    botonRetirar.hidden = meta.estado === "cancelada" || actual <= 0;
    botonCancelar.hidden = meta.estado === "cancelada";

    botonAportar.addEventListener("click", () => solicitarMonto(meta, "aportar"));
    botonRetirar.addEventListener("click", () => solicitarMonto(meta, "retirar"));
    botonCancelar.addEventListener("click", () => confirmarCancelacion(meta));
    return tarjeta;
}

function renderizarMetas() {
    listaMetas.replaceChildren();
    actualizarResumen();

    if (!metas.length) {
        mensajeMetas.textContent = "Aún no tienes metas de ahorro. Crea tu primer objetivo para comenzar.";
        return;
    }

    mensajeMetas.textContent = `${metas.length} ${metas.length === 1 ? "meta registrada" : "metas registradas"}.`;
    const fragmento = document.createDocumentFragment();
    metas.forEach((meta) => fragmento.append(crearTarjeta(meta)));
    listaMetas.append(fragmento);
}

function cargarSelectorCuentas() {
    selectorCuenta.replaceChildren(new Option("Selecciona una cuenta activa", ""));
    const activas = cuentas.filter((cuenta) => !cuenta.bloqueada);

    for (const cuenta of cuentas) {
        const opcion = new Option(
            `${cuenta.tipo} ···· ${String(cuenta.numero).slice(-4)} — ${moneda.format(Number(cuenta.saldo))}${cuenta.bloqueada ? " (bloqueada)" : ""}`,
            String(cuenta.id)
        );
        opcion.disabled = Boolean(cuenta.bloqueada);
        selectorCuenta.add(opcion);
    }

    selectorCuenta.disabled = activas.length === 0;
    botonCrear.disabled = activas.length === 0 || procesando;
    document.getElementById("meta-cuenta-mensaje").textContent = activas.length
        ? "El dinero de tus aportes se descontará de esta cuenta."
        : "Necesitas una cuenta activa para crear una meta.";
}

async function cargarDatos() {
    const usuarioId = obtenerSesion();
    if (!usuarioId) {
        mensajeMetas.textContent = "Inicia sesión para consultar tus metas.";
        return;
    }

    mensajeMetas.textContent = "Cargando tus metas...";
    try {
        const [cuentasUsuario, metasUsuario] = await Promise.all([
            obtenerCuentasDelUsuario(usuarioId),
            obtenerMetasDeAhorro(usuarioId)
        ]);
        cuentas = cuentasUsuario;
        metas = metasUsuario;
        cargarSelectorCuentas();
        renderizarMetas();
    } catch (error) {
        console.error(error);
        mensajeMetas.textContent = "No se pudieron cargar tus metas. Verifica que JSON Server esté activo y vuelve a intentarlo.";
    }
}

async function solicitarMonto(meta, accion) {
    if (procesando) return;
    const esAporte = accion === "aportar";
    const disponible = esAporte
        ? Number(meta.montoObjetivo) - Number(meta.montoActual)
        : Number(meta.montoActual);

    const decision = await Swal.fire({
        title: esAporte ? "Agregar dinero a la meta" : "Retirar dinero de la meta",
        text: esAporte
            ? `El aporte se descontará de la cuenta asociada. Te faltan ${moneda.format(disponible)} para alcanzar el objetivo.`
            : `El dinero regresará a la cuenta bancaria asociada. Tienes ${moneda.format(disponible)} ahorrados.`,
        input: "text",
        inputLabel: "Monto en pesos colombianos",
        inputAttributes: { inputmode: "numeric" },
        inputPlaceholder: "Ej. 451.323",
        showCancelButton: true,
        confirmButtonText: esAporte ? "Continuar con el aporte" : "Continuar con el retiro",
        cancelButtonText: "Volver",
        reverseButtons: true,
        inputValidator: (valor) => {
            const monto = leerMontoCOP(valor);
            if (!esMontoOperacionValido(monto)) {
                return ERROR_MONTO_OPERACION;
            }
            if (monto > disponible) return "El monto supera el dinero disponible.";
            return undefined;
        }
    });
    if (!decision.isConfirmed) return;

    procesando = true;
    botonCrear.disabled = true;
    try {
        const usuarioId = obtenerSesion();
        if (!usuarioId) throw new Error("La sesión expiró. Inicia sesión nuevamente.");
        const monto = leerMontoCOP(decision.value);
        const resultado = esAporte
            ? await aportarAMeta(usuarioId, meta.id, monto)
            : await retirarDeMeta(usuarioId, meta.id, monto);

        await cargarDatos();
        await Swal.fire({
            icon: "success",
            title: esAporte ? "¡Aporte realizado!" : "¡Retiro realizado!",
            text: `${moneda.format(monto)} ${esAporte ? "se agregó a" : "se retiró de"} tu meta. Saldo actualizado de la cuenta: ${moneda.format(resultado.saldoNuevo)}.`
        });
    } catch (error) {
        await mostrarError(error, esAporte ? "No se pudo agregar el dinero" : "No se pudo retirar el dinero");
        await cargarDatos();
    } finally {
        procesando = false;
        botonCrear.disabled = !cuentas.some((cuenta) => !cuenta.bloqueada);
    }
}

async function confirmarCancelacion(meta) {
    if (procesando) return;
    const monto = Number(meta.montoActual) || 0;
    const decision = await Swal.fire({
        icon: "warning",
        title: "¿Cancelar esta meta?",
        text: monto > 0
            ? `Se devolverán ${moneda.format(monto)} a la cuenta bancaria asociada y la meta quedará cancelada.`
            : "La meta quedará cancelada. Esta acción no se puede deshacer.",
        showCancelButton: true,
        confirmButtonText: "Sí, cancelar meta",
        cancelButtonText: "Conservar meta",
        reverseButtons: true
    });
    if (!decision.isConfirmed) return;

    procesando = true;
    botonCrear.disabled = true;
    try {
        const usuarioId = obtenerSesion();
        if (!usuarioId) throw new Error("La sesión expiró. Inicia sesión nuevamente.");
        const resultado = await cancelarMetaDeAhorro(usuarioId, meta.id);
        await cargarDatos();
        await Swal.fire({
            icon: "success",
            title: "Meta cancelada",
            text: resultado.montoLiberado > 0
                ? `${moneda.format(resultado.montoLiberado)} regresaron a tu cuenta bancaria.`
                : "La meta se canceló correctamente."
        });
    } catch (error) {
        await mostrarError(error, "No se pudo cancelar la meta");
        await cargarDatos();
    } finally {
        procesando = false;
        botonCrear.disabled = !cuentas.some((cuenta) => !cuenta.bloqueada);
    }
}

formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (procesando || !formulario.reportValidity()) return;

    const montoObjetivo = leerMontoCOP(campoObjetivo.value);
    if (!esMontoOperacionValido(montoObjetivo)) {
        await mostrarError(new Error(ERROR_MONTO_OPERACION), "Monto inválido");
        campoObjetivo.focus();
        return;
    }

    const usuarioId = obtenerSesion();
    if (!usuarioId) {
        await mostrarError(new Error("Inicia sesión para crear una meta."));
        return;
    }

    procesando = true;
    botonCrear.disabled = true;
    mensajeFormulario.textContent = "Creando tu meta...";
    try {
        await crearMetaDeAhorro(usuarioId, {
            nombre: document.getElementById("meta-nombre").value,
            descripcion: document.getElementById("meta-descripcion").value,
            montoObjetivo,
            cuentaId: selectorCuenta.value,
            fechaLimite: campoFecha.value
        });
        formulario.reset();
        mensajeFormulario.textContent = "Meta creada correctamente. Ya puedes comenzar a ahorrar.";
        await cargarDatos();
        await Swal.fire({ icon: "success", title: "¡Meta creada!", text: "Tu objetivo de ahorro ya está listo." });
    } catch (error) {
        await mostrarError(error, "No se pudo crear la meta");
    } finally {
        procesando = false;
        botonCrear.disabled = !cuentas.some((cuenta) => !cuenta.bloqueada);
    }
});

document.getElementById("metas-recargar").addEventListener("click", cargarDatos);
campoFecha.min = fechaLocalISO();

cargarDatos();
window.addEventListener("pageshow", (evento) => {
    if (evento.persisted) cargarDatos();
});
