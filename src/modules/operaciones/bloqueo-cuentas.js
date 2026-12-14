import { obtenerCuentasDelUsuario } from "../../services/cuentas.js";
import { obtenerSesion } from "../../shared/sesion.js";

const camposPorFormulario = new Map([
    ["form-deposito", ["#deposito-cuenta"]],
    ["form-retiro", ["#retiro-cuenta"]],
    ["form-transferencia", ["#transferencia-origen", "#transferencia-destino"]]
]);

const reintentosDeEnvio = new WeakSet();

document.addEventListener("submit", async (evento) => {
    const formulario = evento.target;
    if (!(formulario instanceof HTMLFormElement)) return;

    const selectores = camposPorFormulario.get(formulario.id);
    if (!selectores) return;

    if (reintentosDeEnvio.has(formulario)) {
        reintentosDeEnvio.delete(formulario);
        return;
    }

    const cuentasSeleccionadas = selectores
        .map((selector) => formulario.querySelector(selector)?.value)
        .filter(Boolean);

    if (cuentasSeleccionadas.length === 0) return;

    evento.preventDefault();
    evento.stopImmediatePropagation();

    try {
        const cuentas = await obtenerCuentasDelUsuario(obtenerSesion());
        const cuentaBloqueada = cuentas.find((cuenta) =>
            cuentasSeleccionadas.includes(String(cuenta.id)) && cuenta.bloqueada
        );

        if (cuentaBloqueada) {
            await Swal.fire({
                icon: "warning",
                title: "Cuenta bloqueada",
                text: "No puedes realizar operaciones con una cuenta bloqueada."
            });
            return;
        }

        reintentosDeEnvio.add(formulario);
        if (evento.submitter) {
            formulario.requestSubmit(evento.submitter);
        } else {
            formulario.requestSubmit();
        }
    } catch (error) {
        console.error(error);
        await Swal.fire({
            icon: "error",
            title: "No se pudo verificar la cuenta",
            text: "La operación no se realizó. Intenta de nuevo."
        });
    }
}, true);
