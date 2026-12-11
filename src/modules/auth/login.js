import { validarCredenciales } from "../../services/usuarios.js";
const mensaje = document.getElementById("login-mensaje");
const botonEntrar = document.getElementById("login-enviar");
const formulario = document.getElementById("form-login");
const correo = document.getElementById("login-correo");
const errorCorreo = document.getElementById("login-correo-error");
const contrasena = document.getElementById("login-contrasena");
const errorContrasena = document.getElementById("login-contrasena-error");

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
        const credencialesValidas = await validarCredenciales(
            correo.value,
            contrasena.value
        );

        mensaje.textContent = credencialesValidas
            ? "Credenciales válidas."
            : "El correo o la contraseña son incorrectos.";
    } catch {
        mensaje.textContent = "No se pudo verificar el inicio de sesión. Intenta de nuevo.";
    } finally {
        botonEntrar.disabled = false;
    }
});