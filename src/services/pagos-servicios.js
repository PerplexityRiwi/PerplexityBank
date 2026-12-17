import { API_URL as api } from "./config.js";

async function solicitar(url, opciones, mensajeError) {
    const respuesta = await fetch(url, opciones);
    if (!respuesta.ok) throw new Error(`${mensajeError} (${respuesta.status}).`);
    return respuesta.status === 204 ? null : respuesta.json();
}

async function consultarServicio(servicioId) {
    return solicitar(
        `${api}/services/${encodeURIComponent(servicioId)}`,
        { cache: "no-store" },
        "No se pudo consultar el servicio"
    );
}

export async function obtenerServiciosDisponibles() {
    const servicios = await solicitar(
        `${api}/services`,
        { cache: "no-store" },
        "No se pudo cargar el catálogo de servicios"
    );

    if (!Array.isArray(servicios)) {
        throw new Error("El catálogo de servicios no tiene un formato válido.");
    }

    return servicios.filter((servicio) => servicio.activo === true);
}

async function ejecutarPago({ usuarioId, cuentaId, servicioId, referencia, monto }) {
    if (usuarioId === null || usuarioId === undefined || String(usuarioId).trim() === "") {
        throw new Error("Inicia sesión para realizar el pago.");
    }
    if (cuentaId === null || cuentaId === undefined || String(cuentaId).trim() === "") {
        throw new Error("Selecciona una cuenta para realizar el pago.");
    }

    const montoNumerico = Number(monto);
    if (!Number.isSafeInteger(montoNumerico) || montoNumerico < 1000 || montoNumerico % 1000 !== 0) {
        throw new Error("El monto debe ser un valor entero de al menos $1.000 y en múltiplos de $1.000.");
    }

    const referenciaNormalizada = String(referencia ?? "").trim();
    if (referenciaNormalizada.length < 3 || referenciaNormalizada.length > 40) {
        throw new Error("La referencia debe tener entre 3 y 40 caracteres.");
    }

    const servicio = await consultarServicio(servicioId);
    if (!servicio || servicio.activo !== true) {
        throw new Error("El servicio seleccionado no está disponible.");
    }

    const cuenta = await solicitar(
        `${api}/accounts/${encodeURIComponent(cuentaId)}`,
        { cache: "no-store" },
        "No se pudo consultar la cuenta"
    );

    if (String(cuenta.userId) !== String(usuarioId)) {
        throw new Error("Debes seleccionar una cuenta propia.");
    }
    if (cuenta.bloqueada) {
        throw new Error("La cuenta está bloqueada.");
    }
    if (!Number.isSafeInteger(cuenta.saldo) || cuenta.saldo < 0) {
        throw new Error("El saldo de la cuenta no es válido.");
    }
    if (montoNumerico > cuenta.saldo) {
        throw new Error("El monto supera el saldo disponible de la cuenta.");
    }

    const saldoNuevo = cuenta.saldo - montoNumerico;
    const fecha = new Date().toISOString();
    const movimiento = {
        accountId: cuenta.id,
        type: "pago_servicio",
        amount: montoNumerico,
        description: `Pago de servicio: ${servicio.nombre}`,
        targetAccount: null,
        balanceAfter: saldoNuevo,
        date: fecha,
        serviceId: servicio.id,
        serviceName: servicio.nombre,
        serviceReference: referenciaNormalizada
    };

    const transaccion = await solicitar(
        `${api}/transactions`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(movimiento)
        },
        "No se pudo registrar el pago"
    );

    try {
        await solicitar(
            `${api}/accounts/${encodeURIComponent(cuenta.id)}`,
            {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ saldo: saldoNuevo })
            },
            "No se pudo actualizar el saldo de la cuenta"
        );
    } catch (error) {
        try {
            await solicitar(
                `${api}/transactions/${encodeURIComponent(transaccion.id)}`,
                { method: "DELETE" },
                "No se pudo revertir el registro del pago"
            );
        } catch (errorReversion) {
            console.error("No se pudo revertir el movimiento de pago.", errorReversion);
            throw new Error("El pago no pudo completarse y no fue posible revertir el movimiento. Verifica el saldo y el historial antes de intentarlo nuevamente.");
        }
        throw error;
    }

    return { transaccion, servicio, cuenta: { ...cuenta, saldo: saldoNuevo }, monto: montoNumerico };
}

/** Realiza un pago de servicios y evita pagos simultáneos sobre la misma cuenta en el navegador. */
export async function pagarServicio(datos) {
    if (navigator.locks) {
        return navigator.locks.request(`pago-servicio-cuenta-${datos.cuentaId}`, () => ejecutarPago(datos));
    }
    return ejecutarPago(datos);
}
