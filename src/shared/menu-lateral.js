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
