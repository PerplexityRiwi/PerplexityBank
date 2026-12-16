// Reglas de montos en pesos colombianos (sin centavos).
export const MONTO_MINIMO_OPERACION = 1;
export const MULTIPLO_RETIRO = 100;

const formatoEntero = new Intl.NumberFormat("es-CO");

export const ERROR_MONTO_OPERACION =
    "Ingresa un monto entero de al menos $" + formatoEntero.format(MONTO_MINIMO_OPERACION) + ".";
export const ERROR_MONTO_RETIRO =
    "Ingresa al menos $" + formatoEntero.format(MULTIPLO_RETIRO)
    + ", en múltiplos de $" + formatoEntero.format(MULTIPLO_RETIRO) + ".";

// Acepta 451323 y 451.323. Rechaza decimales y agrupaciones incorrectas.
export function leerMontoCOP(valor) {
    if (typeof valor === "number") {
        return Number.isSafeInteger(valor) ? valor : NaN;
    }

    if (typeof valor !== "string") return NaN;

    const texto = valor.trim();
    if (!/^(?:[0-9]+|[0-9]{1,3}(?:\.[0-9]{3})+)$/.test(texto)) return NaN;

    const monto = Number(texto.replaceAll(".", ""));
    return Number.isSafeInteger(monto) ? monto : NaN;
}

export function esMontoOperacionValido(monto) {
    return Number.isSafeInteger(monto) && monto >= MONTO_MINIMO_OPERACION;
}

export function esMontoRetiroValido(monto) {
    return Number.isSafeInteger(monto) && monto >= MULTIPLO_RETIRO
        && monto % MULTIPLO_RETIRO === 0;
}
