import { obtenerCuentasDelUsuario } from "../../services/cuentas.js";
import { obtenerSesion } from "../../shared/sesion.js";
const contenedor = document.getElementById("dashboard-cuentas");
const plantilla = document.getElementById("plantilla-dashboard-cuenta");
const mensaje = document.getElementById("dashboard-cuentas-mensaje");
const moneda = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP"
});

function enmascararCuenta(numero) {
    return `**** ${String(numero).slice(-4)}`;
}

async function cargarTarjetas() {
    const usuarioId = obtenerSesion();

    if (!usuarioId) return;

    mensaje.textContent = "Cargando cuentas...";

    try {
        const cuentas = await obtenerCuentasDelUsuario(usuarioId);

        const tarjetas = document.createDocumentFragment();

        for (const cuenta of cuentas) {
            const tarjeta = plantilla.content.cloneNode(true);

            tarjeta.querySelector('[data-field="tipo"]').textContent =
                `Cuenta ${cuenta.tipo.toLowerCase()}`;

            tarjeta.querySelector('[data-field="numero"]').textContent =
                enmascararCuenta(cuenta.numero);

            tarjeta.querySelector('[data-field="saldo"]').textContent =
                moneda.format(cuenta.saldo);

            tarjetas.append(tarjeta);
        }

        contenedor.replaceChildren(tarjetas);

        mensaje.textContent = cuentas.length === 0
            ? "Aún no tienes cuentas."
            : "";

    } catch (error) {
        console.error(error);
        mensaje.textContent = "No se pudieron cargar las cuentas.";
    }
}

cargarTarjetas();