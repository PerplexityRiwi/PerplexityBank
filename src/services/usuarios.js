const urlUsuarios = "http://localhost:3000/users";

export async function validarCredenciales(correo, contrasena) {
    const respuesta = await fetch(urlUsuarios);

    if (!respuesta.ok) {
        throw new Error(`JSON Server respondió con ${respuesta.status}`);
    }

    const usuarios = await respuesta.json();
    const correoIngresado = correo.trim().toLowerCase();

    return usuarios.some(
        (usuario) =>
            usuario.correo === correoIngresado &&
            usuario.contrasena === contrasena
    );
}