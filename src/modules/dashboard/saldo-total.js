import { obtenerCuentasDelUsuario } from "../../services/cuentas.js";
import { obtenerSesion } from "../../shared/sesion.js";

const campoSaldoTotal = document.querySelector('[data-field="saldo-total"]');

const moneda = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP"
});

async function cargarSaldoTotal() {
    if (!campoSaldoTotal) return;

    const usuarioId = obtenerSesion();
    if (!usuarioId) return;

    try {
        const cuentas = await obtenerCuentasDelUsuario(usuarioId);
        const total = cuentas
            .filter((cuenta) => !cuenta.bloqueada)
            .reduce((acumulado, cuenta) => {
                const saldo = Number(cuenta.saldo);
                return acumulado + (Number.isFinite(saldo) ? saldo : 0);
            }, 0);

        campoSaldoTotal.textContent = moneda.format(total);
    } catch (error) {
        console.error("No se pudo cargar el saldo total consolidado.", error);
        campoSaldoTotal.textContent = "No disponible";
    }
}

cargarSaldoTotal();
