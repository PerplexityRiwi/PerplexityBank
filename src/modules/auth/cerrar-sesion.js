import { eliminarSesion } from "../../shared/sesion.js";

const botonesCerrarSesion = document.querySelectorAll('[data-action="cerrar-sesion"]');

botonesCerrarSesion.forEach((boton) => {
    boton.addEventListener("click", async (evento) => {
        evento.preventDefault();

        const confirmacion = await Swal.fire({
            icon: "warning",
            title: "¿Cerrar sesión?",
            text: "Tu sesión se cerrará y volverás al inicio.",
            showCancelButton: true,
            confirmButtonText: "Cerrar sesión",
            cancelButtonText: "Cancelar"
        });

        if (!confirmacion.isConfirmed) {
            return;
        }

        eliminarSesion();
        const rutaInicio = new URL("../index.html", window.location.href);
        window.location.replace(rutaInicio.href);
    });
});
