import {
    obtenerSesion,
    eliminarSesion
} from "../../shared/sesion.js";

import { obtenerUsuarioPorId } from "../../services/usuarios.js";

let verificando = false;

function cerrarAcceso() {
    eliminarSesion();
    document.body.hidden = true;
    window.location.replace("../index.html");
}

async function verificarSesion() {
    if (verificando) return;

    verificando = true;

    try {
        const usuarioId = obtenerSesion();

        if (!usuarioId) {
            cerrarAcceso();
            return;
        }

        const usuario = await obtenerUsuarioPorId(usuarioId);

        if (usuario.bloqueado) {
            cerrarAcceso();
            return;
        }

        document.body.hidden = false;

    } catch (error) {
        console.error(error);
        cerrarAcceso();

    } finally {
        verificando = false;
    }
}

verificarSesion();

window.addEventListener("focus", verificarSesion);

setInterval(verificarSesion, 15000);