import { verificarContrasena, cambiarContrasena } from "../../services/usuarios.js";
import { obtenerSesion } from "../../shared/sesion.js";

const formContrasena = document.getElementById("form-contrasena");
const campoActual = document.getElementById("contrasena-actual");
const campoNueva = document.getElementById("contrasena-nueva");
const campoConfirmar = document.getElementById("contrasena-confirmar");
const btnCambiar = document.getElementById("btn-cambiar-contrasena");

// ── Toggle mostrar / ocultar contrasena ───────────────────────

document.querySelectorAll('[data-action="toggle-ver"]').forEach((boton) => {
    boton.addEventListener("click", () => {
        const targetId = boton.getAttribute("data-target");
        const input = document.getElementById(targetId);
        if (!input) return;

        const esPassword = input.type === "password";
        input.type = esPassword ? "text" : "password";
        boton.textContent = esPassword ? "Ocultar" : "Mostrar";
        boton.setAttribute("aria-label", esPassword ? "Ocultar contrasena" : "Mostrar contrasena");
    });
});

// ── Validaciones ──────────────────────────────────────────────

function validarCampos() {
    const actual = campoActual.value;
    const nueva = campoNueva.value;
    const confirmar = campoConfirmar.value;

    if (!actual) {
        Swal.fire({ icon: "warning", title: "Campo requerido", text: "Ingresa tu contrasena actual." });
        campoActual.focus();
        return false;
    }

    if (!nueva || nueva.length < 6) {
        Swal.fire({ icon: "warning", title: "Contrasena muy corta", text: "La nueva contrasena debe tener al menos 6 caracteres." });
        campoNueva.focus();
        return false;
    }

    if (nueva !== confirmar) {
        Swal.fire({ icon: "warning", title: "No coinciden", text: "La nueva contrasena y su confirmacion no coinciden." });
        campoConfirmar.focus();
        return false;
    }

    if (actual === nueva) {
        Swal.fire({ icon: "warning", title: "Sin cambios", text: "La nueva contrasena debe ser diferente a la actual." });
        campoNueva.focus();
        return false;
    }

    return true;
}

// ── Cambiar contrasena ────────────────────────────────────────

async function procesarCambio(evento) {
    evento.preventDefault();

    if (!validarCampos()) return;

    const usuarioId = obtenerSesion();
    if (!usuarioId) return;

    btnCambiar.disabled = true;
    btnCambiar.textContent = "Cambiando...";

    try {
        // Verificar contrasena actual
        const esCorrecta = await verificarContrasena(usuarioId, campoActual.value);

        if (!esCorrecta) {
            Swal.fire({ icon: "error", title: "Contrasena incorrecta", text: "La contrasena actual no es correcta." });
            campoActual.focus();
            return;
        }

        // Cambiar contrasena
        await cambiarContrasena(usuarioId, campoNueva.value);

        formContrasena.reset();

        Swal.fire({ icon: "success", title: "Contrasena actualizada", text: "Tu contrasena se cambio correctamente." });
    } catch (error) {
        Swal.fire({ icon: "error", title: "Error", text: "No se pudo cambiar la contrasena. Intenta de nuevo." });
        console.error(error);
    } finally {
        btnCambiar.disabled = false;
        btnCambiar.textContent = "Cambiar contrasena";
    }
}

// ── Listener ──────────────────────────────────────────────────

formContrasena.addEventListener("submit", procesarCambio);
