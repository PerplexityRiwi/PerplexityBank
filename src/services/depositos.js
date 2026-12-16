import { leerMontoCOP, esMontoOperacionValido, ERROR_MONTO_OPERACION } from "../shared/montos.js";
const api = "http://localhost:3000";

function enviarJson(url, metodo, datos) {
    return fetch(url, {
        method: metodo,
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(datos)
    });
}

export async function depositarEnCuenta(usuarioId, cuentaId, monto, descripcion = "") {

    const urlCuenta = `${api}/accounts/${encodeURIComponent(cuentaId)}`;

    const respuesta = await fetch(urlCuenta, {
        cache: "no-store"
    });

    if (!respuesta.ok) {
        throw new Error("No se pudo consultar la cuenta.");
    }

    const cuenta = await respuesta.json();

    if (String(cuenta.userId) !== String(usuarioId)) {
        throw new Error("Debes seleccionar una cuenta propia.");
    }

    if (cuenta.bloqueada) {
        throw new Error("La cuenta está bloqueada.");
    }

    const montoNumerico = leerMontoCOP(monto);
    if (!esMontoOperacionValido(montoNumerico)) {
        throw new Error(ERROR_MONTO_OPERACION);
    }

    if (!Number.isSafeInteger(cuenta.saldo) || cuenta.saldo < 0) {
        throw new Error("El saldo de la cuenta no es válido.");
    }

    const saldoNuevo = cuenta.saldo + montoNumerico;

    if (!Number.isSafeInteger(saldoNuevo)) {
        throw new Error("El saldo resultante no es válido.");
    }

    const movimiento = {
        accountId: cuenta.id,
        type: "deposito",
        amount: montoNumerico,
        description: descripcion || "Depósito a cuenta propia",
        targetAccount: null,
        balanceAfter: saldoNuevo,
        date: new Date().toISOString()
    };

    const registro = await enviarJson(
        `${api}/transactions`,
        "POST",
        movimiento
    );

    if (!registro.ok) {
        throw new Error("No se pudo registrar el depósito.");
    }

    const transaccion = await registro.json();

    const actualizacion = await enviarJson(
        urlCuenta,
        "PATCH",
        { saldo: saldoNuevo }
    );

    if (!actualizacion.ok) {
        const reversion = await fetch(
            `${api}/transactions/${encodeURIComponent(transaccion.id)}`,
            { method: "DELETE" }
        );

        if (!reversion.ok) {
            throw new Error(
                "Revisa el saldo y el historial antes de repetir el depósito."
            );
        }

        throw new Error("No se pudo actualizar el saldo.");
    }

    return transaccion;
}