const urlCuentas = "http://localhost:3000/accounts";

export async function obtenerCuentasDelUsuario(usuarioId) {
    const respuesta = await fetch(urlCuentas);

    if (!respuesta.ok) {
        throw new Error(`No se pudieron consultar las cuentas (${respuesta.status}).`);
    }

    const cuentas = await respuesta.json();

    return cuentas.filter(
        (cuenta) => String(cuenta.userId) === String(usuarioId)
    );
}