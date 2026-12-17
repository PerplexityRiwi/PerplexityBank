import { API_URL } from "./config.js";
import { coincideContrasena, hashearContrasena } from "../shared/contrasenas.js";
import { obtenerSesion } from "../shared/sesion.js";

const urlUsuarios = `${API_URL}/users`;

export async function obtenerUsuarioPorId(usuarioId) {
    const respuesta = await fetch(`${urlUsuarios}/${encodeURIComponent(usuarioId)}`);

    if (!respuesta.ok) {
        throw new Error(`JSON Server respondió con ${respuesta.status}`);
    }

    return respuesta.json();
}

export async function validarCredenciales(correo, contrasena) {
    const correoIngresado = correo.trim().toLowerCase();
    const respuesta = await fetch(`${urlUsuarios}?correo=${encodeURIComponent(correoIngresado)}`);

    if (!respuesta.ok) {
        throw new Error(`JSON Server respondió con ${respuesta.status}`);
    }

    const usuarios = await respuesta.json();
    const usuario = usuarios.find(usuario => usuario.correo === correoIngresado);
    if (!usuario || !(await coincideContrasena(contrasena, usuario.contrasena))) return null;

    return {
        id: usuario.id,
        rol: usuario.rol ?? "cliente",
        bloqueado: Boolean(usuario.bloqueado)
    };
}

/**
 * Actualiza parcialmente los datos de un usuario (PATCH).
 * @param {number|string} usuarioId
 * @param {Object} datos - campos de perfil o una nueva contraseña
 * @returns {Promise<Object>} usuario actualizado
 */
export async function actualizarUsuario(usuarioId, datos) {
    const usuarioSesion = obtenerSesion();

    if (!usuarioSesion || String(usuarioId) !== String(usuarioSesion)) {
        throw new Error("Solo puedes modificar tu propio perfil.");
    }

    const camposPermitidos = [
        "nombre",
        "fechaNacimiento",
        "correo",
        "telefono",
        "contrasena"
    ];

    const camposInvalidos = Object.keys(datos).some(
        campo => !camposPermitidos.includes(campo)
    );

    if (camposInvalidos) {
        throw new Error("Estás intentando modificar campos restringidos.");
    }
    const cambios = { ...datos };
    if (Object.hasOwn(cambios, "contrasena")) {
        cambios.contrasena = await hashearContrasena(cambios.contrasena);
    }

    const respuesta = await fetch(`${urlUsuarios}/${encodeURIComponent(usuarioId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cambios),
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
    return coincideContrasena(contrasenaActual, usuario.contrasena);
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

export async function cambiarRolUsuario(usuarioId, nuevoRol) {
    const usuarioSesion = obtenerSesion();

    if (!usuarioSesion) {
        throw new Error("Debes iniciar sesión.");
    }

    const administrador = await obtenerUsuarioPorId(usuarioSesion);

    if (administrador.rol !== "admin" || administrador.bloqueado) {
        throw new Error("No tienes permisos de administrador.");
    }

    if (!["cliente", "admin"].includes(nuevoRol)) {
        throw new Error("El rol seleccionado no es válido.");
    }

    const respuesta = await fetch(
        `${urlUsuarios}/${encodeURIComponent(usuarioId)}`,
        {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                rol: nuevoRol
            })
        }
    );

    if (!respuesta.ok) {
        throw new Error("No se pudo actualizar el rol.");
    }

    return respuesta.json();
}

export async function obtenerUsuariosAdmin() {
    const usuarioId = obtenerSesion();

    if (!usuarioId) {
        throw new Error("Debes iniciar sesión.");
    }

    const administrador = await obtenerUsuarioPorId(usuarioId);

    if (administrador.rol !== "admin" || administrador.bloqueado) {
        throw new Error("No tienes permisos de administrador.");
    }

    const respuesta = await fetch(urlUsuarios);

    if (!respuesta.ok) {
        throw new Error("No se pudieron consultar los usuarios.");
    }

    const usuarios = await respuesta.json();

    return usuarios.map(usuario => ({
        id: usuario.id,
        nombre: usuario.nombre,
        documento: usuario.documento,
        correo: usuario.correo,
        rol: usuario.rol ?? "cliente",
        bloqueado: Boolean(usuario.bloqueado)
    }));
}

export async function cambiarBloqueoUsuario(usuarioId, bloqueado) {
    const usuarioSesion = obtenerSesion();

    if (!usuarioSesion) {
        throw new Error("Debes iniciar sesión.");
    }

    const administrador = await obtenerUsuarioPorId(usuarioSesion);

    if (administrador.rol !== "admin" || administrador.bloqueado) {
        throw new Error("No tienes permisos de administrador.");
    }

    if (String(usuarioId) === String(usuarioSesion)) {
        throw new Error("No puedes bloquear tu propio usuario.");
    }

    if (typeof bloqueado !== "boolean") {
        throw new Error("El estado de bloqueo no es válido.");
    }

    const respuesta = await fetch(
        `${urlUsuarios}/${encodeURIComponent(usuarioId)}`,
        {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ bloqueado })
        }
    );

    if (!respuesta.ok) {
        throw new Error("No se pudo actualizar el estado del usuario.");
    }

    return respuesta.json();
}

export async function obtenerUsuarios() {
    const respuesta = await fetch(urlUsuarios, {
        cache: "no-store"
    });

    if (!respuesta.ok) {
        throw new Error("No se pudieron consultar los usuarios.");
    }

    return respuesta.json();
}

export async function registrarUsuario(usuario, contrasena) {
    const datos = {
        ...usuario,
        contrasena: await hashearContrasena(contrasena),
        rol: "cliente",
        bloqueado: false
    };

    const respuesta = await fetch(urlUsuarios, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(datos)
    });

    if (!respuesta.ok) {
        throw new Error("No se pudo registrar el usuario.");
    }

    return respuesta.json();
}

export async function correoYaExiste(correo, usuarioId) {
    const respuesta = await fetch(
        `${urlUsuarios}?correo=${encodeURIComponent(correo)}`
    );

    if (!respuesta.ok) {
        throw new Error("No se pudo verificar el correo.");
    }

    const usuarios = await respuesta.json();

    return usuarios.some(
        usuario => String(usuario.id) !== String(usuarioId)
    );
}