const urlUsuarios = "http://localhost:3000/users";

export async function obtenerUsuarioPorId(usuarioId) {
    const respuesta = await fetch(`${urlUsuarios}/${encodeURIComponent(usuarioId)}`);

    if (!respuesta.ok) {
        throw new Error(`JSON Server respondió con ${respuesta.status}`);
    }

    return respuesta.json();
}

export async function validarCredenciales(correo, contrasena) {
    const respuesta = await fetch(urlUsuarios);

    if (!respuesta.ok) {
        throw new Error(`JSON Server respondió con ${respuesta.status}`);
    }

    const usuarios = await respuesta.json();
    const correoIngresado = correo.trim().toLowerCase();

    const usuario = usuarios.find(
        (usuario) =>
            usuario.correo === correoIngresado &&
            usuario.contrasena === contrasena
    );

    return usuario ? { id: usuario.id } : null;
}

/**
 * Actualiza parcialmente los datos de un usuario (PATCH).
 * @param {number|string} usuarioId
 * @param {Object} datos - campos a actualizar (nombre, fechaNacimiento, correo, telefono)
 * @returns {Promise<Object>} usuario actualizado
 */
export async function actualizarUsuario(usuarioId, datos) {
    const respuesta = await fetch(`${urlUsuarios}/${encodeURIComponent(usuarioId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
    });

    if (!respuesta.ok) {
        throw new Error(`JSON Server respondió con ${respuesta.status}`);
    }

    return respuesta.json();
}

/**
 * Verifica que la contrasena actual sea correcta comparando con el servidor.
 * @param {number|string} usuarioId
 * @param {string} contrasenaActual
 * @returns {Promise<boolean>}
 */
export async function verificarContrasena(usuarioId, contrasenaActual) {
    const usuario = await obtenerUsuarioPorId(usuarioId);
    return usuario.contrasena === contrasenaActual;
}

/**
 * Cambia la contrasena de un usuario (PATCH solo el campo contrasena).
 * @param {number|string} usuarioId
 * @param {string} nuevaContrasena
 * @returns {Promise<Object>}
 */
export async function cambiarContrasena(usuarioId, nuevaContrasena) {
    return actualizarUsuario(usuarioId, { contrasena: nuevaContrasena });
}