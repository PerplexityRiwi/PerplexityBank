import { leerMontoCOP, esMontoOperacionValido, MONTO_MINIMO_OPERACION } from "../shared/montos.js";
const API = "http://localhost:3000";

async function solicitar(ruta, opciones = {}, mensajeError = "No se pudo completar la operación.") {
    let respuesta;
    try {
        respuesta = await fetch(`${API}${ruta}`, {
            ...opciones,
            headers: {
                ...(opciones.body ? { "Content-Type": "application/json" } : {}),
                ...opciones.headers
            }
        });
    } catch (error) {
        throw new Error("No fue posible conectar con el servidor. Verifica que JSON Server esté activo.");
    }

    if (!respuesta.ok) {
        let detalle = "";
        try {
            const cuerpo = await respuesta.json();
            detalle = cuerpo.message || cuerpo.error || "";
        } catch { /* La respuesta puede no contener JSON. */ }
        throw new Error(detalle || `${mensajeError} (${respuesta.status}).`);
    }

    if (respuesta.status === 204) return null;
    const texto = await respuesta.text();
    return texto ? JSON.parse(texto) : null;
}

function validarMonto(monto, etiqueta = "El monto") {
    if (!esMontoOperacionValido(monto)) {
        throw new Error(etiqueta + " debe ser un valor entero de al menos $" + MONTO_MINIMO_OPERACION + ".");
    }
}

async function obtenerMetaPropia(usuarioId, metaId) {
    if (!usuarioId) throw new Error("Inicia sesión para gestionar tus metas.");
    const meta = await solicitar(`/savingsGoals/${encodeURIComponent(metaId)}`, {}, "No se pudo consultar la meta");
    if (String(meta.userId) !== String(usuarioId)) {
        throw new Error("No tienes permiso para modificar esta meta.");
    }
    return meta;
}

async function obtenerCuentaPropia(usuarioId, cuentaId) {
    const cuenta = await solicitar(`/accounts/${encodeURIComponent(cuentaId)}`, {}, "No se pudo consultar la cuenta");
    if (String(cuenta.userId) !== String(usuarioId)) {
        throw new Error("La cuenta seleccionada no pertenece a tu usuario.");
    }
    return cuenta;
}

async function actualizarMeta(metaId, cambios) {
    return solicitar(`/savingsGoals/${encodeURIComponent(metaId)}`, {
        method: "PATCH",
        body: JSON.stringify({ ...cambios, updatedAt: new Date().toISOString() })
    }, "No se pudo actualizar la meta");
}

async function actualizarSaldo(cuentaId, saldo) {
    return solicitar(`/accounts/${encodeURIComponent(cuentaId)}`, {
        method: "PATCH",
        body: JSON.stringify({ saldo })
    }, "No se pudo actualizar el saldo de la cuenta");
}

async function crearMovimiento(movimiento) {
    return solicitar("/transactions", {
        method: "POST",
        body: JSON.stringify(movimiento)
    }, "No se pudo registrar el movimiento");
}

async function eliminarMovimiento(movimientoId) {
    return solicitar(`/transactions/${encodeURIComponent(movimientoId)}`, {
        method: "DELETE"
    }, "No se pudo revertir el movimiento");
}

/**
 * Aplica el movimiento a la cuenta bancaria y a la meta.
 * Los aportes se registran como retiros de la cuenta y las liberaciones
 * como depósitos, para que el historial existente los clasifique bien.
 */
async function ejecutarMovimiento({ cuenta, meta, monto, tipo, descripcion, montoMetaNuevo, estadoNuevo }) {
    const saldoAnterior = Number(cuenta.saldo);
    const saldoNuevo = tipo === "retiro" ? saldoAnterior - monto : saldoAnterior + monto;
    if (!Number.isSafeInteger(saldoAnterior) || saldoAnterior < 0 || !Number.isSafeInteger(saldoNuevo) || saldoNuevo < 0) {
        throw new Error("No se pudo validar el saldo de la cuenta.");
    }

    const movimiento = {
        accountId: cuenta.id,
        type: tipo,
        amount: monto,
        description: descripcion,
        targetAccount: null,
        balanceAfter: saldoNuevo,
        date: new Date().toISOString()
    };

    let transaccion = null;
    let saldoActualizado = false;
    let metaActualizada = false;

    try {
        transaccion = await crearMovimiento(movimiento);
        await actualizarSaldo(cuenta.id, saldoNuevo);
        saldoActualizado = true;
        await actualizarMeta(meta.id, {
            montoActual: montoMetaNuevo,
            estado: estadoNuevo
        });
        metaActualizada = true;
    } catch (error) {
        const erroresReversion = [];
        if (metaActualizada) {
            try {
                await actualizarMeta(meta.id, {
                    montoActual: meta.montoActual,
                    estado: meta.estado
                });
            } catch (reversion) { erroresReversion.push(reversion); }
        }
        if (saldoActualizado) {
            try { await actualizarSaldo(cuenta.id, saldoAnterior); }
            catch (reversion) { erroresReversion.push(reversion); }
        }
        if (transaccion?.id !== undefined) {
            try { await eliminarMovimiento(transaccion.id); }
            catch (reversion) { erroresReversion.push(reversion); }
        }
        if (erroresReversion.length) {
            console.error("Falló la reversión de un movimiento de ahorro.", erroresReversion);
            throw new Error("La operación falló y no se pudieron revertir todos los cambios. Verifica el saldo, la meta y el historial antes de volver a intentarlo.");
        }
        throw error;
    }

    return { transaccion, saldoNuevo, montoMetaNuevo, estado: estadoNuevo };
}

export async function obtenerMetasDeAhorro(usuarioId) {
    if (!usuarioId) throw new Error("Inicia sesión para consultar tus metas.");
    const consulta = new URLSearchParams({ userId: String(usuarioId), _sort: "-createdAt"});
    const resultado = await solicitar(`/savingsGoals?${consulta}`, {}, "No se pudieron consultar las metas");
    const metas = Array.isArray(resultado) ? resultado : (resultado?.data ?? []);
    return metas.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function crearMetaDeAhorro(usuarioId, datos) {
    if (!usuarioId) throw new Error("Inicia sesión para crear una meta.");
    const nombre = String(datos.nombre ?? "").trim();
    const descripcion = String(datos.descripcion ?? "").trim();
    const montoObjetivo = leerMontoCOP(datos.montoObjetivo);
    const cuentaId = datos.cuentaId;
    const fechaLimite = String(datos.fechaLimite ?? "").trim();

    if (nombre.length < 3 || nombre.length > 50) throw new Error("El nombre debe tener entre 3 y 50 caracteres.");
    if (descripcion.length > 140) throw new Error("La descripción no puede superar los 140 caracteres.");
    validarMonto(montoObjetivo, "La meta");
    if (cuentaId === undefined || cuentaId === null || String(cuentaId).trim() === "") {
        throw new Error("Selecciona la cuenta asociada a la meta.");
    }
    if (fechaLimite) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaLimite) || Number.isNaN(new Date(`${fechaLimite}T00:00:00`).getTime())) {
            throw new Error("La fecha límite no es válida.");
        }
        const hoy = new Date();
        const fechaHoy = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
        if (fechaLimite < fechaHoy) throw new Error("La fecha límite no puede estar en el pasado.");
    }

    const cuenta = await obtenerCuentaPropia(usuarioId, cuentaId);
    if (cuenta.bloqueada) throw new Error("No puedes asociar una cuenta bloqueada a una meta.");

    const ahora = new Date().toISOString();
    return solicitar("/savingsGoals", {
        method: "POST",
        body: JSON.stringify({
            userId: cuenta.userId,
            accountId: cuenta.id,
            nombre,
            descripcion,
            montoObjetivo,
            montoActual: 0,
            fechaLimite: fechaLimite || null,
            estado: "activa",
            createdAt: ahora,
            updatedAt: ahora
        })
    }, "No se pudo crear la meta");
}

export async function aportarAMeta(usuarioId, metaId, monto) {
    validarMonto(monto, "El aporte");
    const meta = await obtenerMetaPropia(usuarioId, metaId);
    if (meta.estado !== "activa") throw new Error("Solo puedes aportar a una meta activa.");

    const montoActual = Number(meta.montoActual);
    const objetivo = Number(meta.montoObjetivo);
    if (!Number.isSafeInteger(montoActual) || !Number.isSafeInteger(objetivo) || objetivo <= 0) {
        throw new Error("Los valores de la meta no son válidos.");
    }
    if (monto > objetivo - montoActual) throw new Error("El aporte supera el valor que falta para alcanzar la meta.");

    const cuenta = await obtenerCuentaPropia(usuarioId, meta.accountId);
    if (cuenta.bloqueada) throw new Error("La cuenta asociada está bloqueada.");
    if (monto > Number(cuenta.saldo)) throw new Error("El aporte supera el saldo disponible de la cuenta.");

    const nuevoMonto = montoActual + monto;
    const nuevoEstado = nuevoMonto >= objetivo ? "completada" : "activa";
    const resultado = await ejecutarMovimiento({
        cuenta, meta, monto, tipo: "retiro",
        descripcion: `Aporte a meta de ahorro: ${meta.nombre}`,
        montoMetaNuevo: nuevoMonto,
        estadoNuevo: nuevoEstado
    });
    return resultado;
}

export async function retirarDeMeta(usuarioId, metaId, monto) {
    validarMonto(monto, "El retiro");
    const meta = await obtenerMetaPropia(usuarioId, metaId);
    if (!["activa", "completada"].includes(meta.estado)) throw new Error("Esta meta no permite retiros.");

    const montoActual = Number(meta.montoActual);
    if (!Number.isSafeInteger(montoActual) || monto > montoActual) {
        throw new Error("El retiro supera el dinero disponible en la meta.");
    }

    const cuenta = await obtenerCuentaPropia(usuarioId, meta.accountId);
    if (cuenta.bloqueada) throw new Error("La cuenta asociada está bloqueada y no puede recibir el dinero.");
    const nuevoMonto = montoActual - monto;
    const nuevoEstado = nuevoMonto >= Number(meta.montoObjetivo) ? "completada" : "activa";

    return ejecutarMovimiento({
        cuenta, meta, monto, tipo: "deposito",
        descripcion: `Retiro de meta de ahorro: ${meta.nombre}`,
        montoMetaNuevo: nuevoMonto,
        estadoNuevo: nuevoEstado
    });
}

export async function cancelarMetaDeAhorro(usuarioId, metaId) {
    const meta = await obtenerMetaPropia(usuarioId, metaId);
    if (meta.estado === "cancelada") throw new Error("Esta meta ya está cancelada.");

    const montoActual = Number(meta.montoActual);
    if (!Number.isSafeInteger(montoActual) || montoActual < 0) throw new Error("El saldo de la meta no es válido.");

    if (montoActual === 0) {
        await actualizarMeta(meta.id, { estado: "cancelada", montoActual: 0 });
        return { montoLiberado: 0 };
    }

    const cuenta = await obtenerCuentaPropia(usuarioId, meta.accountId);
    if (cuenta.bloqueada) throw new Error("La cuenta asociada está bloqueada. Desbloquéala para liberar el ahorro.");

    const resultado = await ejecutarMovimiento({
        cuenta, meta, monto: montoActual, tipo: "deposito",
        descripcion: `Liberación por cancelación de meta: ${meta.nombre}`,
        montoMetaNuevo: 0,
        estadoNuevo: "cancelada"
    });
    return { ...resultado, montoLiberado: montoActual };
}
