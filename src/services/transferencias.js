import { obtenerCuentasDelUsuario } from "./cuentas.js";
import { API_URL } from "./config.js";

const urlCuentas = `${API_URL}/accounts`;
const urlTransacciones = `${API_URL}/transactions`;

async function solicitar(url, opciones, mensajeError) {
    const respuesta = await fetch(url, opciones);

    if (!respuesta.ok) {
        throw new Error(`${mensajeError} (${respuesta.status}).`);
    }

    return respuesta.status === 204 ? null : respuesta.json();
}

function crearRegistro({ cuenta, tipo, monto, descripcion, contraparte, saldo, fecha }) {
    return {
        accountId: cuenta.id,
        type: tipo,
        amount: monto,
        description: descripcion,
        targetAccount: contraparte.numero,
        balanceAfter: saldo,
        date: fecha
    };
}

async function guardarMovimiento(movimiento) {
    return solicitar(urlTransacciones, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(movimiento)
    }, "No se pudo registrar el movimiento");
}

async function eliminarMovimiento(movimientoId) {
    await solicitar(`${urlTransacciones}/${encodeURIComponent(movimientoId)}`, {
        method: "DELETE"
    }, "No se pudo revertir el movimiento");
}

async function actualizarSaldo(cuentaId, saldo) {
    await solicitar(`${urlCuentas}/${encodeURIComponent(cuentaId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ saldo })
    }, "No se pudo actualizar el saldo de la cuenta");
}

/**
 * Busca una cuenta en JSON Server por su numero de cuenta.
 * Retorna la cuenta encontrada o null si no existe.
 *
 * @param {string} numeroCuenta — numero de cuenta a buscar
 * @returns {Promise<Object|null>}
 */
export async function buscarCuentaPorNumero(numeroCuenta) {
    const numero = String(numeroCuenta).trim();
    if (!numero) return null;

    const respuesta = await fetch(`${urlCuentas}?numero=${encodeURIComponent(numero)}`);

    if (!respuesta.ok) {
        throw new Error(`No se pudo buscar la cuenta (${respuesta.status}).`);
    }

    const cuentas = await respuesta.json();
    const lista = Array.isArray(cuentas) ? cuentas : (cuentas.data ?? []);

    return lista.length > 0 ? lista[0] : null;
}

/**
 * Debita una cuenta propia, acredita otra y registra los dos movimientos.
 * Si una petición falla, intenta revertir los cambios ya realizados.
 */
export async function transferirEntreCuentas({
    usuarioId,
    cuentaOrigenId,
    cuentaDestinoId,
    monto,
    descripcion = ""
}) {
    if (usuarioId === null || usuarioId === undefined || String(usuarioId).trim() === "") {
        throw new Error("Inicia sesión para realizar la transferencia.");
    }

    if (cuentaOrigenId === null || cuentaOrigenId === undefined || cuentaOrigenId === "" ||
        cuentaDestinoId === null || cuentaDestinoId === undefined || cuentaDestinoId === "") {
        throw new Error("Selecciona las cuentas de origen y destino.");
    }

    if (String(cuentaOrigenId) === String(cuentaDestinoId)) {
        throw new Error("Las cuentas de origen y destino deben ser diferentes.");
    }

    const montoNumerico = Number(monto);
    if (!Number.isSafeInteger(montoNumerico) || montoNumerico < 1000 || montoNumerico % 1000 !== 0) {
        throw new Error("El monto debe ser un valor entero de al menos $1.000 y en múltiplos de $1.000.");
    }

    const detalle = String(descripcion).trim();
    if (detalle.length > 100) {
        throw new Error("La descripción no puede superar los 100 caracteres.");
    }

    const cuentas = await obtenerCuentasDelUsuario(usuarioId);
    const cuentaOrigen = cuentas.find((cuenta) => String(cuenta.id) === String(cuentaOrigenId));
    const cuentaDestino = cuentas.find((cuenta) => String(cuenta.id) === String(cuentaDestinoId));

    if (!cuentaOrigen || !cuentaDestino) {
        throw new Error("Solo puedes transferir entre tus propias cuentas.");
    }

    if (cuentaOrigen.bloqueada || cuentaDestino.bloqueada) {
        throw new Error("No puedes operar con una cuenta bloqueada.");
    }

    const saldoOrigen = Number(cuentaOrigen.saldo);
    const saldoDestino = Number(cuentaDestino.saldo);
    if (!Number.isSafeInteger(saldoOrigen) || !Number.isSafeInteger(saldoDestino) ||
        !Number.isSafeInteger(saldoDestino + montoNumerico)) {
        throw new Error("No se pudieron validar los saldos de las cuentas.");
    }

    if (montoNumerico > saldoOrigen) {
        throw new Error("El monto supera el saldo disponible de la cuenta de origen.");
    }

    const saldoOrigenNuevo = saldoOrigen - montoNumerico;
    const saldoDestinoNuevo = saldoDestino + montoNumerico;
    const fecha = new Date().toISOString();
    const movimientosCreados = [];
    const saldosPorRevertir = [];

    try {
        const movimientoEnvio = await guardarMovimiento(crearRegistro({
            cuenta: cuentaOrigen,
            tipo: "transferencia_envio",
            monto: montoNumerico,
            descripcion: detalle || "Transferencia a cuenta propia",
            contraparte: cuentaDestino,
            saldo: saldoOrigenNuevo,
            fecha
        }));
        movimientosCreados.push(movimientoEnvio);

        const movimientoRecepcion = await guardarMovimiento(crearRegistro({
            cuenta: cuentaDestino,
            tipo: "transferencia_recepcion",
            monto: montoNumerico,
            descripcion: detalle || "Transferencia recibida de cuenta propia",
            contraparte: cuentaOrigen,
            saldo: saldoDestinoNuevo,
            fecha
        }));
        movimientosCreados.push(movimientoRecepcion);

        saldosPorRevertir.push({ id: cuentaOrigen.id, saldo: cuentaOrigen.saldo });
        await actualizarSaldo(cuentaOrigen.id, saldoOrigenNuevo);

        saldosPorRevertir.push({ id: cuentaDestino.id, saldo: cuentaDestino.saldo });
        await actualizarSaldo(cuentaDestino.id, saldoDestinoNuevo);
    } catch (error) {
        const erroresReversion = [];

        for (const movimiento of movimientosCreados.reverse()) {
            try {
                await eliminarMovimiento(movimiento.id);
            } catch (errorReversion) {
                erroresReversion.push(errorReversion);
            }
        }

        for (const cuenta of saldosPorRevertir.reverse()) {
            try {
                await actualizarSaldo(cuenta.id, cuenta.saldo);
            } catch (errorReversion) {
                erroresReversion.push(errorReversion);
            }
        }

        if (erroresReversion.length > 0) {
            console.error("No se pudieron revertir todos los cambios de la transferencia.", erroresReversion);
            throw new Error("La transferencia falló y no fue posible revertir todos los cambios. Verifica los saldos y movimientos antes de volver a intentarlo.");
        }

        throw error;
    }

    return {
        cuentaOrigen: { ...cuentaOrigen, saldo: saldoOrigenNuevo },
        cuentaDestino: { ...cuentaDestino, saldo: saldoDestinoNuevo },
        monto: montoNumerico
    };
}

/**
 * Transfiere dinero a una cuenta de terceros (otro usuario).
 * Busca la cuenta destino por numero, valida que no sea del mismo usuario,
 * y ejecuta la transferencia con reversion en caso de error.
 *
 * @param {Object} params
 * @param {string|number} params.usuarioId — id del usuario que transfiere
 * @param {string|number} params.cuentaOrigenId — id de la cuenta origen (propia)
 * @param {string} params.numeroCuentaDestino — numero de la cuenta destino
 * @param {number} params.monto — monto a transferir
 * @param {string} [params.descripcion] — descripcion opcional
 * @returns {Promise<Object>} — resultado con cuentas y monto
 */
export async function transferirATerceros({
    usuarioId,
    cuentaOrigenId,
    numeroCuentaDestino,
    monto,
    descripcion = ""
}) {
    if (usuarioId === null || usuarioId === undefined || String(usuarioId).trim() === "") {
        throw new Error("Inicia sesión para realizar la transferencia.");
    }

    if (!cuentaOrigenId && cuentaOrigenId !== 0) {
        throw new Error("Selecciona una cuenta de origen.");
    }

    const numeroDestino = String(numeroCuentaDestino).trim();
    if (!numeroDestino) {
        throw new Error("Ingresa el número de la cuenta destino.");
    }

    const montoNumerico = Number(monto);
    if (!Number.isSafeInteger(montoNumerico) || montoNumerico < 1000 || montoNumerico % 1000 !== 0) {
        throw new Error("El monto debe ser un valor entero de al menos $1.000 y en múltiplos de $1.000.");
    }

    const detalle = String(descripcion).trim();
    if (detalle.length > 100) {
        throw new Error("La descripción no puede superar los 100 caracteres.");
    }

    // Obtener cuenta origen (propia)
    const cuentasPropias = await obtenerCuentasDelUsuario(usuarioId);
    const cuentaOrigen = cuentasPropias.find((c) => String(c.id) === String(cuentaOrigenId));

    if (!cuentaOrigen) {
        throw new Error("La cuenta de origen no pertenece a tu usuario.");
    }

    if (cuentaOrigen.bloqueada) {
        throw new Error("No puedes operar con una cuenta bloqueada.");
    }

    // Buscar cuenta destino por numero
    const cuentaDestino = await buscarCuentaPorNumero(numeroDestino);

    if (!cuentaDestino) {
        throw new Error("No se encontró una cuenta con ese número. Verifica e intenta de nuevo.");
    }

    if (cuentaDestino.bloqueada) {
        throw new Error("La cuenta destino se encuentra bloqueada y no puede recibir transferencias.");
    }

    if (String(cuentaOrigen.id) === String(cuentaDestino.id)) {
        throw new Error("No puedes transferir a la misma cuenta de origen.");
    }

    if (String(cuentaDestino.userId) === String(usuarioId)) {
        throw new Error("Para transferir entre tus propias cuentas, usa la pestaña 'Transferencia'.");
    }

    const saldoOrigen = Number(cuentaOrigen.saldo);
    const saldoDestino = Number(cuentaDestino.saldo);

    if (!Number.isSafeInteger(saldoOrigen) || !Number.isSafeInteger(saldoDestino)) {
        throw new Error("No se pudieron validar los saldos de las cuentas.");
    }

    if (montoNumerico > saldoOrigen) {
        throw new Error("El monto supera el saldo disponible de la cuenta de origen.");
    }

    const saldoOrigenNuevo = saldoOrigen - montoNumerico;
    const saldoDestinoNuevo = saldoDestino + montoNumerico;
    const fecha = new Date().toISOString();
    const movimientosCreados = [];
    const saldosPorRevertir = [];

    try {
        const movimientoEnvio = await guardarMovimiento(crearRegistro({
            cuenta: cuentaOrigen,
            tipo: "transferencia_envio",
            monto: montoNumerico,
            descripcion: detalle || `Transferencia a tercero (${numeroDestino})`,
            contraparte: cuentaDestino,
            saldo: saldoOrigenNuevo,
            fecha
        }));
        movimientosCreados.push(movimientoEnvio);

        const movimientoRecepcion = await guardarMovimiento(crearRegistro({
            cuenta: cuentaDestino,
            tipo: "transferencia_recepcion",
            monto: montoNumerico,
            descripcion: detalle || `Transferencia recibida de cuenta ${cuentaOrigen.numero}`,
            contraparte: cuentaOrigen,
            saldo: saldoDestinoNuevo,
            fecha
        }));
        movimientosCreados.push(movimientoRecepcion);

        saldosPorRevertir.push({ id: cuentaOrigen.id, saldo: cuentaOrigen.saldo });
        await actualizarSaldo(cuentaOrigen.id, saldoOrigenNuevo);

        saldosPorRevertir.push({ id: cuentaDestino.id, saldo: cuentaDestino.saldo });
        await actualizarSaldo(cuentaDestino.id, saldoDestinoNuevo);
    } catch (error) {
        const erroresReversion = [];

        for (const movimiento of movimientosCreados.reverse()) {
            try {
                await eliminarMovimiento(movimiento.id);
            } catch (errorReversion) {
                erroresReversion.push(errorReversion);
            }
        }

        for (const cuenta of saldosPorRevertir.reverse()) {
            try {
                await actualizarSaldo(cuenta.id, cuenta.saldo);
            } catch (errorReversion) {
                erroresReversion.push(errorReversion);
            }
        }

        if (erroresReversion.length > 0) {
            console.error("No se pudieron revertir todos los cambios de la transferencia a terceros.", erroresReversion);
            throw new Error("La transferencia falló y no fue posible revertir todos los cambios. Verifica los saldos y movimientos antes de volver a intentarlo.");
        }

        throw error;
    }

    return {
        cuentaOrigen: { ...cuentaOrigen, saldo: saldoOrigenNuevo },
        cuentaDestino: { ...cuentaDestino, saldo: saldoDestinoNuevo },
        numeroCuentaDestino: numeroDestino,
        monto: montoNumerico
    };
}
