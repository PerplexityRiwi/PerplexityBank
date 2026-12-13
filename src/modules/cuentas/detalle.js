import { obtenerTransaccionesPorCuenta } from "../../services/transacciones.js";

const POR_PAGINA = 10;

const moneda = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP"
});

const etiquetasTipo = {
    deposito: "Deposito",
    retiro: "Retiro",
    transferencia_envio: "Transferencia enviada",
    transferencia_recepcion: "Transferencia recibida"
};

/**
 * Determina si la transaccion es un ingreso o un egreso.
 * @param {string} tipo
 * @returns {"ingreso"|"egreso"}
 */
function clasificar(tipo) {
    if (tipo === "deposito" || tipo === "transferencia_recepcion") return "ingreso";
    return "egreso";
}

/**
 * Renderiza la lista de movimientos dentro del panel de una tarjeta.
 */
function renderizarMovimientos(panel, datos) {
    const lista = panel.querySelector('[data-field="movimientos-lista"]');
    lista.innerHTML = "";

    if (datos.length === 0) {
        lista.innerHTML = '<p class="text-sm text-neutro-500">Esta cuenta no tiene movimientos.</p>';
        return;
    }

    for (const tx of datos) {
        const clase = clasificar(tx.type);
        const signo = clase === "ingreso" ? "+" : "-";
        const colorMonto = clase === "ingreso" ? "text-green-700" : "text-red-600";

        const fila = document.createElement("div");
        fila.className = "movimiento-fila flex items-center justify-between gap-2 py-2 border-b border-neutro-200 last:border-b-0";

        const fechaFormateada = tx.date
            ? new Date(tx.date).toLocaleDateString("es-CO", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                  timeZone: "America/Bogota"
              })
            : "—";

        fila.innerHTML = `
            <div class="flex-1 min-w-0">
                <p class="text-sm font-semibold truncate">${etiquetasTipo[tx.type] || tx.type}</p>
                <p class="text-xs text-neutro-500 truncate">${tx.description || "Sin descripcion"}</p>
                <p class="text-xs text-neutro-400 mt-0.5">${fechaFormateada}</p>
            </div>
            <div class="text-right shrink-0">
                <p class="text-sm font-bold ${colorMonto}">${signo} ${moneda.format(tx.amount)}</p>
                <p class="text-xs text-neutro-400">Saldo: ${moneda.format(tx.balanceAfter)}</p>
            </div>
        `;

        lista.append(fila);
    }
}

/**
 * Actualiza los controles de paginacion.
 */
function actualizarPaginacion(panel, paginaActual, totalPaginas) {
    const contenedor = panel.querySelector('[data-field="movimientos-paginacion"]');
    const info = panel.querySelector('[data-field="pagina-info"]');
    const btnAnterior = panel.querySelector('[data-action="pagina-anterior"]');
    const btnSiguiente = panel.querySelector('[data-action="pagina-siguiente"]');

    if (totalPaginas <= 1) {
        contenedor.classList.add("hidden");
        return;
    }

    contenedor.classList.remove("hidden");
    info.textContent = `${paginaActual} / ${totalPaginas}`;
    btnAnterior.disabled = paginaActual <= 1;
    btnSiguiente.disabled = paginaActual >= totalPaginas;
}

/**
 * Carga los movimientos de una cuenta y los muestra en el panel.
 */
async function cargarMovimientos(panel, accountId, pagina = 1) {
    const mensaje = panel.querySelector('[data-field="movimientos-mensaje"]');
    mensaje.textContent = "Cargando movimientos…";

    try {
        const resultado = await obtenerTransaccionesPorCuenta(accountId, pagina, POR_PAGINA);
        mensaje.textContent = "";
        renderizarMovimientos(panel, resultado.datos);
        actualizarPaginacion(panel, resultado.pagina, resultado.paginas);

        // Guardar estado de paginacion en el panel
        panel.dataset.accountId = accountId;
        panel.dataset.pagina = resultado.pagina;
        panel.dataset.totalPaginas = resultado.paginas;
    } catch (error) {
        console.error(error);
        mensaje.textContent = "No se pudieron cargar los movimientos.";
    }
}

/**
 * Inicializa los listeners de detalle en las tarjetas de cuentas.
 * Se ejecuta con un MutationObserver para atrapar tarjetas renderizadas
 * dinamicamente por listado.js.
 */
function inicializar() {
    const listaCuentas = document.getElementById("lista-cuentas");
    if (!listaCuentas) return;

    listaCuentas.addEventListener("click", async (evento) => {
        const botonVer = evento.target.closest('[data-action="ver-movimientos"]');
        const botonAnterior = evento.target.closest('[data-action="pagina-anterior"]');
        const botonSiguiente = evento.target.closest('[data-action="pagina-siguiente"]');

        if (botonVer) {
            const tarjeta = botonVer.closest("article");
            const panel = tarjeta.querySelector('[data-panel="movimientos"]');
            const chevron = botonVer.querySelector('[data-icon="chevron"]');

            // Toggle: si ya esta visible, ocultarlo
            if (!panel.classList.contains("hidden")) {
                panel.classList.add("hidden");
                if (chevron) chevron.style.transform = "";
                return;
            }

            panel.classList.remove("hidden");
            if (chevron) chevron.style.transform = "rotate(180deg)";

            // Obtener el accountId desde la tarjeta. listado.js pone el id
            // en data-account-id al clonar la plantilla.
            const accountId = tarjeta.dataset.accountId;
            if (!accountId) {
                panel.querySelector('[data-field="movimientos-mensaje"]').textContent =
                    "No se pudo identificar la cuenta.";
                return;
            }

            await cargarMovimientos(panel, accountId);
            return;
        }

        if (botonAnterior) {
            const panel = botonAnterior.closest('[data-panel="movimientos"]');
            const paginaActual = Number(panel.dataset.pagina) || 1;
            if (paginaActual > 1) {
                await cargarMovimientos(panel, panel.dataset.accountId, paginaActual - 1);
            }
            return;
        }

        if (botonSiguiente) {
            const panel = botonSiguiente.closest('[data-panel="movimientos"]');
            const paginaActual = Number(panel.dataset.pagina) || 1;
            const totalPaginas = Number(panel.dataset.totalPaginas) || 1;
            if (paginaActual < totalPaginas) {
                await cargarMovimientos(panel, panel.dataset.accountId, paginaActual + 1);
            }
            return;
        }
    });
}

inicializar();
