import { actualizarEstadoBloqueo } from "../../services/cuentas.js";
import { cargarCuentas } from "./listado.js";

const listaCuentas = document.getElementById("lista-cuentas");

listaCuentas?.addEventListener("click", async (evento) => {
    const boton = evento.target.closest('[data-action="alternar-bloqueo"]');
    if (!boton || boton.disabled) return;

    const tarjeta = boton.closest("article");
    const accountId = tarjeta?.dataset.accountId;
    if (!accountId) return;

    const desbloqueando = boton.textContent.trim() === "Desbloquear cuenta";
    boton.disabled = true;

    try {
        const confirmacion = await Swal.fire({
            icon: "warning",
            title: desbloqueando ? "¿Desbloquear cuenta?" : "¿Bloquear cuenta?",
            text: desbloqueando
                ? "La cuenta volverá a estar disponible para realizar operaciones."
                : "La cuenta bloqueada no podrá realizar operaciones.",
            showCancelButton: true,
            confirmButtonText: desbloqueando ? "Desbloquear cuenta" : "Bloquear cuenta",
            cancelButtonText: "Cancelar"
        });

        if (!confirmacion.isConfirmed) return;

        await actualizarEstadoBloqueo(accountId, !desbloqueando);
        await cargarCuentas();
        await Swal.fire({
            icon: "success",
            title: desbloqueando ? "Cuenta desbloqueada" : "Cuenta bloqueada",
            text: desbloqueando
                ? "La cuenta ya puede realizar operaciones."
                : "La cuenta ya no puede realizar operaciones."
        });
    } catch (error) {
        console.error(error);
        await Swal.fire({
            icon: "error",
            title: "No se pudo actualizar la cuenta",
            text: "Verifica la conexión e inténtalo de nuevo."
        });
    } finally {
        if (boton.isConnected) boton.disabled = false;
    }
});
