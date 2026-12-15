// --- Tasas de referencia del prototipo académico (porcentaje E.A.) ---

export const MAX_TASA_CDT = 13.5;

// El plazo, en meses, es la única variable que determina la tasa.
const TASAS_POR_PLAZO = Object.freeze({
    credito: Object.freeze({
        6: 15.9,
        12: 16.5,
        24: 17.5,
        36: 18.5,
        48: 19.5,
        60: 21
    }),
    cdt: Object.freeze({
        1: 8.5,
        3: 9.5,
        6: 10.5,
        9: 11.5,
        12: 12.3,
        18: 13,
        24: MAX_TASA_CDT
    })
});

function obtenerTabla(tipo) {
    if (!Object.hasOwn(TASAS_POR_PLAZO, tipo)) {
        throw new Error("Tipo de simulador desconocido.");
    }

    return TASAS_POR_PLAZO[tipo];
}

export function obtenerPlazos(tipo) {
    return Object.keys(obtenerTabla(tipo)).map(Number).sort((a, b) => a - b);
}

export function obtenerTasaAnual(tipo, plazo) {
    const tabla = obtenerTabla(tipo);

    if (!Number.isInteger(plazo) || !Object.hasOwn(tabla, plazo)) {
        return null;
    }

    const tasa = tabla[plazo];

    // El límite de rendimiento del CDT también se comprueba en el cálculo.
    return tipo === "cdt" ? Math.min(tasa, MAX_TASA_CDT) : tasa;
}

// --- Validaciones compartidas ---

export function esMontoValido(monto) {
    return Number.isSafeInteger(monto) && monto > 0;
}

function validarParametros(tipo, monto, plazo) {
    if (!esMontoValido(monto)) {
        throw new Error("Ingresa un monto entero positivo en pesos colombianos.");
    }

    const tasa = obtenerTasaAnual(tipo, plazo);

    if (tasa === null) {
        throw new Error("Selecciona un plazo disponible.");
    }

    return tasa;
}

function validarTotal(total) {
    if (!Number.isSafeInteger(Math.round(total))) {
        throw new Error("El monto es demasiado grande para realizar la simulación.");
    }
}

// --- Simulador de crédito: cuota fija mensual ---

export function calcularCredito(monto, plazo) {
    const tasaAnual = validarParametros("credito", monto, plazo);
    // Convertimos la tasa efectiva anual a una tasa efectiva mensual.
    const tasaMensual = Math.pow(1 + tasaAnual / 100, 1 / 12) - 1;

    // Sistema de amortización de cuota fija (sistema francés).
    const cuotaMensual = tasaMensual === 0
        ? monto / plazo
        : monto * tasaMensual / (1 - Math.pow(1 + tasaMensual, -plazo));

    const totalPagar = cuotaMensual * plazo;
    const interesesTotales = totalPagar - monto;

    validarTotal(totalPagar);

    return { monto, plazo, tasaAnual, cuotaMensual, interesesTotales, totalPagar };
}

// --- Simulador de CDT: rendimiento bruto al vencimiento ---

export function calcularCdt(monto, plazo) {
    const tasaAnual = validarParametros("cdt", monto, plazo);

    // El plazo se expresa como una fracción del año para aplicar la tasa E.A.
    const valorFinal = monto * Math.pow(1 + tasaAnual / 100, plazo / 12);
    const rendimiento = valorFinal - monto;

    validarTotal(valorFinal);

    return { monto, plazo, tasaAnual, rendimiento, valorFinal };
}
