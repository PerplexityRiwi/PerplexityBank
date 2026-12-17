import { API_URL } from "./config.js";

const urlCuentas = `${API_URL}/accounts`;
const urlUsuarios = `${API_URL}/users`;

async function consultarCuentas() {
    const respuesta = await fetch(urlCuentas);

    if (!respuesta.ok) {
        throw new Error(`No se pudieron consultar las cuentas (${respuesta.status}).`);
    }

    return respuesta.json();
}

export async function obtenerCuentasDelUsuario(usuarioId) {
    const cuentas = await consultarCuentas();
    return cuentas.filter((cuenta) => String(cuenta.userId) === String(usuarioId));
}

export async function actualizarEstadoBloqueo(accountId, bloqueada) {
    if (accountId === undefined || accountId === null || typeof bloqueada !== "boolean") {
        throw new Error("No se pudo identificar la cuenta y su nuevo estado.");
    }

    const respuesta = await fetch(`${urlCuentas}/${encodeURIComponent(accountId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bloqueada })
    });

    if (!respuesta.ok) {
        throw new Error(`No se pudo actualizar el estado de la cuenta (${respuesta.status}).`);
    }

    return respuesta.json();
}

function generarNumeroDisponible(cuentas) {
    const numerosUsados = new Set(cuentas.map((cuenta) => String(cuenta.numero)));

    for (let intento = 0; intento < 20; intento++) {
        const aleatorio = crypto.getRandomValues(new Uint32Array(1))[0];
        const numero = String(aleatorio % 100000000).padStart(8, "0");

        if (!numerosUsados.has(numero)) return numero;
    }

    throw new Error("No se pudo asignar un número disponible. Intenta de nuevo.");
}

export async function abrirCuenta(usuarioId, tipo) {
    if (!usuarioId || !["Ahorros", "Corriente"].includes(tipo)) {
        throw new Error("Revisa la sesión y el tipo de cuenta.");
    }

    // La sesión guarda texto. Conservamos el tipo de id que usa JSON Server.
    const titular = await fetch(`${urlUsuarios}/${encodeURIComponent(usuarioId)}`);
    if (!titular.ok) {
        throw new Error("No se pudo verificar el titular de la cuenta.");
    }

    const usuario = await titular.json();
    const cuentas = await consultarCuentas();
    const cuenta = {
        userId: usuario.id,
        tipo,
        fechaApertura: new Date().toISOString(),
        numero: generarNumeroDisponible(cuentas),
        saldo: 0,
        bloqueada: false
    };

    const respuesta = await fetch(urlCuentas, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cuenta)
    });

    if (!respuesta.ok) {
        throw new Error(`No se pudo abrir la cuenta (${respuesta.status}).`);
    }

    return respuesta.json();
}
