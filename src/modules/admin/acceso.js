import { obtenerSesion, eliminarSesion } from "../../shared/sesion.js";
import { obtenerUsuarioPorId } from "../../services/usuarios.js";

export async function verificarAccesoAdmin() {
    const usuarioId = obtenerSesion();

    if (!usuarioId) {
        window.location.replace("../index.html");
        return null;
    }

    try {
        const usuario = await obtenerUsuarioPorId(usuarioId);

        if (usuario.bloqueado) {
            eliminarSesion();
            window.location.replace("../index.html");
            return null;
        }

        if (usuario.rol !== "admin") {
            window.location.replace("./dashboard.html");
            return null;
        }

        document.body.hidden = false;
        return usuario;
    } catch (error) {
        console.error("No se pudo verificar el acceso administrativo.", error);
        window.location.replace("../index.html");
        return null;
    }
}

export const administrador = await verificarAccesoAdmin();
