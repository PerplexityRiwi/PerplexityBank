import { obtenerCuentasDelUsuario } from "../../services/cuentas.js";
import { obtenerSesion } from "../../shared/sesion.js";

const lista = document.getElementById("lista-cuentas");
const plantilla = document.getElementById("plantilla-cuenta");
const mensaje = document.getElementById("cuentas-mensaje");
const saldoTotal = document.querySelector('[data-field="saldo-total"]');

const moneda = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP"
});

export async function cargarCuentas() {
    saldoTotal.textContent = "—";
    const usuarioId = obtenerSesion();

    if (usuarioId === null) {
        mensaje.textContent = "Inicia sesión para consultar tus cuentas.";
        return;
    }

    mensaje.textContent = "Cargando cuentas…";

    try {
        const cuentas = await obtenerCuentasDelUsuario(usuarioId);
        const tarjetas = document.createDocumentFragment();
        let total = 0;

        for (const cuenta of cuentas) {
            const tarjeta = plantilla.content.cloneNode(true);
            const estado = cuenta.bloqueada ? "Bloqueada" : "Activa";

            // Marcar la tarjeta con el id de la cuenta para detalle.js
            tarjeta.querySelector("article").dataset.accountId = cuenta.id;

            tarjeta.querySelector('[data-field="titulo"]').textContent =
                `Cuenta ${cuenta.tipo.toLowerCase()}`;
            tarjeta.querySelector('[data-field="fecha-apertura-ahorros"]').textContent = cuenta.fechaApertura
                ? new Date(cuenta.fechaApertura).toLocaleDateString("es-CO", { timeZone: "America/Bogota" })
                : "—";
            tarjeta.querySelector('[data-field="numero"]').textContent =
                `No. ${cuenta.numero}`;
            tarjeta.querySelector('[data-field="saldo"]').textContent =
                moneda.format(cuenta.saldo);
            tarjeta.querySelector('[data-field="tipo"]').textContent = cuenta.tipo;

            const distintivo = tarjeta.querySelector('[data-field="estado"]');
            distintivo.textContent = estado;
            distintivo.classList.toggle("estado-activo", !cuenta.bloqueada);
            tarjeta.querySelector('[data-field="estado-detalle"]').textContent = estado;

            tarjetas.append(tarjeta);
            total += Number(cuenta.saldo);
        }

        lista.replaceChildren(tarjetas);
        saldoTotal.textContent = moneda.format(total);
        mensaje.textContent = cuentas.length === 0 ? "Aún no tienes cuentas." : "";
    } catch (error) {
        console.error(error);
        mensaje.textContent = "No se pudieron cargar las cuentas.";
    }
}
