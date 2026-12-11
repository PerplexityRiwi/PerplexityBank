import { obtenerSesion } from "../../shared/sesion.js";

let haySesion = false;

try {
    haySesion = Boolean(obtenerSesion()?.trim());
} catch {
    haySesion = false;
}

if (haySesion) {
    document.body.hidden = false;
} else {
    const rutaLogin = new URL("../index.html", window.location.href);
    window.location.replace(rutaLogin.href);
}
