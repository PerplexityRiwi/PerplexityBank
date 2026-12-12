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