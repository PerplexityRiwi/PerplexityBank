import { obtenerSesion } from "./sesion.js";
import { obtenerUsuarioPorId } from "../services/usuarios.js";

// Control compartido del menú lateral en pantallas pequeñas.

const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("sidebar-overlay");
const botonAbrir = document.getElementById("sidebar-abrir");
const botonCerrar = document.getElementById("sidebar-cerrar");

if (sidebar && overlay && botonAbrir && botonCerrar) {
    const escritorio = window.matchMedia("(min-width: 1024px)");
    let abierto = false;

    botonAbrir.setAttribute("aria-controls", "sidebar");

    function mostrarMenu(visible, devolverFoco = false) {
        abierto = visible && !escritorio.matches;

        sidebar.classList.toggle("sidebar-abierto", abierto);
        overlay.classList.toggle("sidebar-abierto", abierto);
        botonAbrir.setAttribute("aria-expanded", String(abierto));
        sidebar.inert = !escritorio.matches && !abierto;

        if (abierto) {
            botonCerrar.focus();
        } else if (devolverFoco && !escritorio.matches) {
            botonAbrir.focus();
        }
    }

    botonAbrir.addEventListener("click", () => mostrarMenu(true));
    botonCerrar.addEventListener("click", () => mostrarMenu(false, true));
    overlay.addEventListener("click", () => mostrarMenu(false, true));

    document.addEventListener("keydown", (evento) => {
        if (!abierto) return;

        if (evento.key === "Escape") {
            evento.preventDefault();
            mostrarMenu(false, true);
        }

        if (evento.key === "Tab") {
            const elementos = sidebar.querySelectorAll("a[href], button:not([disabled])");
            const primero = elementos[0];
            const ultimo = elementos[elementos.length - 1];

            // Mantiene el foco dentro del menú mientras está abierto.
            if (evento.shiftKey && document.activeElement === primero) {
                evento.preventDefault();
                ultimo.focus();
            } else if (!evento.shiftKey && document.activeElement === ultimo) {
                evento.preventDefault();
                primero.focus();
            }
        }
    });

    escritorio.addEventListener("change", () => mostrarMenu(false));
    mostrarMenu(false);
}


// Mostrar un acceso al panel administrativo solo al usuario con ese rol.
async function agregarEnlaceAdministracion() {
    const nav = document.querySelector("#sidebar nav");

    if (!nav || nav.querySelector("[data-admin-link]")) return;

    const usuarioId = obtenerSesion();
    if (!usuarioId) return;

    try {
        const usuario = await obtenerUsuarioPorId(usuarioId);

        if (usuario.rol !== "admin" || usuario.bloqueado) return;

        const enlace = document.createElement("a");
        enlace.href = "./admin.html";
        enlace.className = "nav-enlace";
        enlace.dataset.adminLink = "";
        enlace.innerHTML = `
            <svg class="nav-icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 22s8-4 8-11V6l-8-4-8 4v5c0 7 8 11 8 11z" />
                <path d="m9 12 2 2 4-4" />
            </svg>
            Administración
        `;

        nav.append(enlace);
    } catch (error) {
        console.error("No se pudo verificar el acceso administrativo.", error);
    }
}
agregarEnlaceAdministracion();