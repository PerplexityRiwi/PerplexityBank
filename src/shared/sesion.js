const claveSesion = "perplexitybank.usuarioId";

export function guardarSesion(usuarioId) {
    localStorage.setItem(claveSesion, String(usuarioId));
}

export function obtenerSesion() {
    return localStorage.getItem(claveSesion);
}

export function eliminarSesion() {
    localStorage.removeItem(claveSesion);
}