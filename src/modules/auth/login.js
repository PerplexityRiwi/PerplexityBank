import { validarCredenciales } from "../../services/usuarios.js";
import { guardarSesion } from "../../shared/sesion.js";
const mensaje = document.getElementById("login-mensaje");
const botonEntrar = document.getElementById("login-enviar");
const formulario = document.getElementById("form-login");
const correo = document.getElementById("login-correo");
const errorCorreo = document.getElementById("login-correo-error");
const contrasena = document.getElementById("login-contrasena");
const errorContrasena = document.getElementById("login-contrasena-error");
const botonMostrar = formulario.querySelector('[data-action="alternar-contrasena"]');

// Alternar visibilidad sin modificar el valor de la contraseña.
botonMostrar.addEventListener("click", () => {
    const mostrar = contrasena.type === "password";
    contrasena.type = mostrar ? "text" : "password";
    botonMostrar.textContent = mostrar ? "Ocultar" : "Mostrar";
    botonMostrar.setAttribute("aria-pressed", String(mostrar));
});

formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensaje.textContent = "";

    const correoValido = correo.validity.valid;
    const contrasenaValida = contrasena.validity.valid;

    errorCorreo.textContent = correoValido ? "" : "Ingresa un correo válido.";
    errorCorreo.hidden = correoValido;

    errorContrasena.textContent = contrasenaValida ? "" : "Ingresa tu contraseña.";
    errorContrasena.hidden = contrasenaValida;

    if (!correoValido || !contrasenaValida) return;

    botonEntrar.disabled = true;
    mensaje.textContent = "Verificando credenciales…";

    try {
        const usuario = await validarCredenciales(correo.value, contrasena.value);

        if (!usuario) {
            mensaje.textContent = "El correo o la contraseña son incorrectos.";
            return;
        }

        if (usuario.bloqueado) {
            mensaje.textContent =
                "Tu usuario está bloqueado. Contacta al administrador.";
            return;
        }

        guardarSesion(usuario.id);

        window.location.href = usuario.rol === "admin"
            ? "./pages/admin.html"
            : "./pages/dashboard.html";

    } catch {
        mensaje.textContent = "No se pudo verificar el inicio de sesión. Intenta de nuevo.";
    } finally {
        botonEntrar.disabled = false;
    }
});