import { abrirCuenta } from "../../services/cuentas.js";
import { obtenerSesion } from "../../shared/sesion.js";
import { cargarCuentas } from "./listado.js";

const formulario = document.getElementById("form-apertura");
const tipoCuenta = document.getElementById("tipo-cuenta");
const botonAbrir = document.getElementById("abrir-cuenta");
const mensaje = document.getElementById("apertura-mensaje");

async function registrarApertura(evento) {
    evento.preventDefault();
    if (botonAbrir.disabled) return;

    const usuarioId = obtenerSesion();
    if (!usuarioId) {
        window.location.replace("../index.html");
        return;
    }

    botonAbrir.disabled = true;
    mensaje.textContent = "Abriendo cuenta…";

    try {
        const cuenta = await abrirCuenta(usuarioId, tipoCuenta.value);
        const fecha = new Date(cuenta.fechaApertura).toLocaleDateString("es-CO", { timeZone: "America/Bogota" });
        mensaje.textContent = `Tu cuenta de tipo ${cuenta.tipo} se abrió el ${fecha}. Tu número es ${cuenta.numero}.`;
        formulario.reset();
        await cargarCuentas();
    } catch (error) {
        console.error(error);
        mensaje.textContent = "No se pudo confirmar la apertura. Actualiza la lista antes de volver a intentarlo.";
    } finally {
        botonAbrir.disabled = false;
    }
}

async function iniciarPagina() {
    if (!obtenerSesion()) {
        window.location.replace("../index.html");
        return;
    }

    formulario.addEventListener("submit", registrarApertura);
    await cargarCuentas();
    botonAbrir.disabled = false;
}

iniciarPagina();
