import { API_URL as api } from "./config.js";

export function errorDelMonto(monto, saldo) {
    if (!Number.isSafeInteger(monto) || monto < 10000 || monto % 10000 !== 0) {
        return "Ingresa al menos $10.000, en múltiplos de $10.000.";
    }
    if (!Number.isSafeInteger(saldo) || saldo < 0) return "No se pudo validar el saldo.";
    if (monto > saldo) return "El monto supera el saldo disponible.";
    return "";
}

function enviarJson(url, metodo, datos) {
    return fetch(url, {
        method: metodo,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos)
    });
}

const revisar = "No se pudo confirmar el resultado. Revisa el saldo y el historial antes de repetir el retiro.";

async function ejecutarRetiro(usuarioId, cuentaId, monto) {
    const urlCuenta = `${api}/accounts/${encodeURIComponent(cuentaId)}`;
    const lectura = await fetch(urlCuenta, { cache: "no-store" });
    if (!lectura.ok) throw new Error("No se pudo consultar la cuenta.");

    const cuenta = await lectura.json();
    if (String(cuenta.userId) !== String(usuarioId)) throw new Error("Selecciona una cuenta propia.");
    if (cuenta.bloqueada) throw new Error("La cuenta está bloqueada.");
    const error = errorDelMonto(monto, cuenta.saldo);
    if (error) throw new Error(error);

    const saldoNuevo = cuenta.saldo - monto;
    const movimiento = {
        accountId: cuenta.id,
        type: "retiro",
        amount: monto,
        description: "Retiro de cuenta propia",
        targetAccount: null,
        balanceAfter: saldoNuevo,
        date: new Date().toISOString()
    };

    // JSON Server guarda el movimiento y el saldo en peticiones independientes.
    let registro;
    try {
        const respuesta = await enviarJson(`${api}/transactions`, "POST", movimiento);
        if (!respuesta.ok) throw new Error();
        registro = await respuesta.json();
        if (registro.id == null) throw new Error();
    } catch {
        throw new Error(revisar);
    }

    let actualizado = false;
    try {
        const respuesta = await enviarJson(urlCuenta, "PATCH", { saldo: saldoNuevo });
        actualizado = respuesta.ok;
    } catch {
        // Una desconexión puede ocurrir después de guardar. Comprueba el saldo antes de revertir.
    }

    if (!actualizado) {
        try {
            const consulta = await fetch(urlCuenta, { cache: "no-store" });
            if (!consulta.ok) throw new Error();
            const actual = await consulta.json();
            if (actual.saldo !== cuenta.saldo) throw new Error();
            const url = `${api}/transactions/${encodeURIComponent(registro.id)}`;
            const reversion = await fetch(url, { method: "DELETE" });
            if (!reversion.ok) throw new Error();
        } catch {
            throw new Error(revisar);
        }
        throw new Error("No se aplicó el retiro. La cuenta conserva el saldo anterior.");
    }
    return saldoNuevo;
}

export async function retirarDeCuenta(usuarioId, cuentaId, monto) {
    if (!usuarioId || !cuentaId) throw new Error("Inicia sesión y selecciona una cuenta.");
    // Coordina retiros simultáneos en pestañas del mismo navegador cuando está disponible.
    if (navigator.locks) {
        return navigator.locks.request(`retiro-cuenta-${cuentaId}`, () =>
            ejecutarRetiro(usuarioId, cuentaId, monto)
        );
    }
    return ejecutarRetiro(usuarioId, cuentaId, monto);
}
