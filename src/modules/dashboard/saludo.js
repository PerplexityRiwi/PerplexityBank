import { obtenerUsuarioPorId } from "../../services/usuarios.js";
import { obtenerSesion } from "../../shared/sesion.js";

const campoNombreUsuario = document.querySelector('[data-field="nombre-usuario"]');

async function cargarSaludoPersonalizado() {
    if (!campoNombreUsuario) return;

    try {
        const usuarioId = obtenerSesion();
        if (!usuarioId) return;

        const usuario = await obtenerUsuarioPorId(usuarioId);
        const nombre = usuario.nombre?.trim();

        if (nombre) {
            campoNombreUsuario.textContent = nombre;
        }
    } catch (error) {
        console.error("No se pudo cargar el nombre del usuario.", error);
    }
}

cargarSaludoPersonalizado();
