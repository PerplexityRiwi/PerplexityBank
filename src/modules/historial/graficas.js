// --- Constantes y estado de las gráficas ---

const TIPOS_INGRESO = new Set(["deposito", "transferencia_recepcion"]);
const TIPOS_GASTO = new Set(["retiro", "transferencia_envio"]);
const MAX_MESES_BARRAS = 36;

const moneda = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
});

const formatoFecha = new Intl.DateTimeFormat("es-CO", {
    day: "numeric", month: "short", year: "numeric"
});

const formatoMes = new Intl.DateTimeFormat("es-CO", {
    month: "short", year: "2-digit"
});

let graficas = [];

// --- Fechas: mismo criterio para la tabla y las gráficas ---

function inicioDelDia(fecha) {
    const dia = new Date(fecha);
    dia.setHours(0, 0, 0, 0);
    return dia;
}

function diaSiguiente(fecha) {
    const dia = inicioDelDia(fecha);
    dia.setDate(dia.getDate() + 1);
    return dia;
}

// Evita que, por ejemplo, restar un mes al 31 de marzo salte a marzo.
function moverMeses(fecha, cantidad) {
    const resultado = new Date(fecha);
    const diaOriginal = resultado.getDate();
    resultado.setDate(1);
    resultado.setMonth(resultado.getMonth() + cantidad);

    const ultimoDia = new Date(resultado);
    ultimoDia.setMonth(ultimoDia.getMonth() + 1, 0);
    resultado.setDate(Math.min(diaOriginal, ultimoDia.getDate()));
    return resultado;
}

export function obtenerLimitesFechas(desde, hasta) {
    return {
        inicio: desde ? new Date(desde + "T00:00:00") : null,
        // El límite superior es exclusivo: incluye todo el último día.
        fin: hasta ? diaSiguiente(new Date(hasta + "T00:00:00")) : null
    };
}

export function fechaEnIntervalo(fecha, { inicio, fin }) {
    if (!fecha) return false;
    const tiempo = new Date(fecha).getTime();

    return Number.isFinite(tiempo)
        && (!inicio || tiempo >= inicio.getTime())
        && (!fin || tiempo < fin.getTime());
}

// Para fechas abiertas, tomamos los movimientos disponibles de las cuentas visibles.
function completarLimites(limites, transacciones, hoy) {
    let { inicio, fin } = limites;
    let primera = Infinity;
    let ultima = -Infinity;

    if (!inicio || !fin) {
        for (const tx of transacciones) {
            if (!fechaEnIntervalo(tx.date, limites)) continue;
            const tiempo = new Date(tx.date).getTime();
            primera = Math.min(primera, tiempo);
            ultima = Math.max(ultima, tiempo);
        }
    }

    if (!inicio) {
        inicio = Number.isFinite(primera)
            ? inicioDelDia(primera)
            : inicioDelDia(fin.getTime() - 1);
    }

    if (!fin) {
        fin = diaSiguiente(new Date(Math.max(hoy.getTime(), inicio.getTime(), ultima)));
    }

    return { inicio, fin };
}

function cantidadMeses(inicio, fin) {
    const ultimoDia = new Date(fin.getTime() - 1);
    return (ultimoDia.getFullYear() - inicio.getFullYear()) * 12
        + ultimoDia.getMonth() - inicio.getMonth() + 1;
}

export function obtenerIntervaloGrafica(periodo, desde, hasta, transacciones, hoy = new Date()) {
    if (desde || hasta) {
        const limites = obtenerLimitesFechas(desde, hasta);

        if ((limites.inicio && !Number.isFinite(limites.inicio.getTime()))
            || (limites.fin && !Number.isFinite(limites.fin.getTime()))
            || (limites.inicio && limites.fin && limites.inicio >= limites.fin)) {
            return null;
        }

        const { inicio, fin } = completarLimites(limites, transacciones, hoy);
        const ultimoDia = inicioDelDia(fin.getTime() - 1);
        const rangoLargo = ultimoDia > moverMeses(inicio, 6);
        // Para rangos muy largos, conservamos el resumen total sin saturar el canvas.
        const tipo = rangoLargo && cantidadMeses(inicio, fin) <= MAX_MESES_BARRAS
            ? "bar" : "doughnut";

        return { inicio, fin, tipo, personalizado: true };
    }

    const dia = inicioDelDia(hoy);
    let inicio = moverMeses(dia, periodo === 6 ? -6 : -1);

    if (periodo === 12) {
        // Últimos 12 meses calendario, incluido el mes actual hasta hoy.
        inicio = new Date(dia.getFullYear(), dia.getMonth() - 11, 1);
    }

    return {
        inicio,
        fin: diaSiguiente(dia),
        tipo: periodo === 12 ? "bar" : "doughnut",
        personalizado: false
    };
}

// --- Cálculo de importes ---

function acumular(resumen, tx) {
    const monto = Number(tx.amount);

    if (!Number.isFinite(monto) || monto < 0) return;

    if (TIPOS_INGRESO.has(tx.type)) {
        resumen.ingresos += monto;
    } else if (TIPOS_GASTO.has(tx.type)) {
        resumen.gastos += monto;
    }
}

export function calcularResumen(transacciones) {
    const resumen = { ingresos: 0, gastos: 0 };
    for (const tx of transacciones) acumular(resumen, tx);
    return resumen;
}

export function agruparPorMes(transacciones, intervalo) {
    const meses = [];
    const indices = new Map();
    const inicio = intervalo.inicio;
    const cursor = new Date(inicio);
    cursor.setDate(1);

    // Inicializamos incluso los meses sin movimientos.
    while (cursor < intervalo.fin) {
        const clave = cursor.getFullYear() * 12 + cursor.getMonth();
        indices.set(clave, meses.length);
        meses.push({ etiqueta: formatoMes.format(cursor), ingresos: 0, gastos: 0 });
        cursor.setMonth(cursor.getMonth() + 1);
    }

    for (const tx of transacciones) {
        if (!fechaEnIntervalo(tx.date, intervalo)) continue;

        const fecha = new Date(tx.date);
        const clave = fecha.getFullYear() * 12 + fecha.getMonth();
        const indice = indices.get(clave);

        if (indice !== undefined) acumular(meses[indice], tx);
    }

    return meses;
}

// --- Vista: elementos y colores ---

function crearElemento(etiqueta, clases = "", texto = "") {
    const elemento = document.createElement(etiqueta);
    elemento.className = clases;
    elemento.textContent = texto;
    return elemento;
}

function coloresDeMarca() {
    const estilos = getComputedStyle(document.documentElement);
    const tinta = estilos.getPropertyValue("--color-tinta").trim();
    const acento = estilos.getPropertyValue("--color-acento").trim();

    return {
        ingresos: tinta ? "rgb(" + tinta + ")" : "#201e1d",
        gastos: acento ? "rgb(" + acento + ")" : "#ec3013"
    };
}

function crearResumen(resumen, mostrarPorcentajes) {
    const lista = crearElemento("dl", "flex flex-col gap-3 text-sm");
    const total = resumen.ingresos + resumen.gastos;

    const datos = [
        { etiqueta: "Ingresos", monto: resumen.ingresos, color: "bg-tinta", texto: "text-tinta" },
        { etiqueta: "Gastos", monto: resumen.gastos, color: "bg-acento", texto: "text-acento-700" }
    ];

    for (const dato of datos) {
        const fila = crearElemento("div", "flex flex-wrap items-center justify-between gap-2");
        const termino = crearElemento("dt", "flex items-center gap-2");
        const color = crearElemento("span", "h-3 w-3 shrink-0 " + dato.color);
        color.setAttribute("aria-hidden", "true");
        termino.append(color, crearElemento("span", "", dato.etiqueta));

        const porcentaje = total ? (dato.monto / total * 100).toLocaleString("es-CO", {
            maximumFractionDigits: 1
        }) : "0";
        const importe = moneda.format(dato.monto);
        const valor = mostrarPorcentajes ? importe + " (" + porcentaje + " %)" : importe;
        fila.append(termino, crearElemento("dd", "font-extrabold " + dato.texto, valor));
        lista.append(fila);
    }

    return lista;
}

// --- Chart.js: configuración y ciclo de vida ---

function configuracionDona(resumen, colores) {
    return {
        type: "doughnut",
        data: {
            labels: ["Ingresos", "Gastos"],
            datasets: [{
                data: [resumen.ingresos, resumen.gastos],
                backgroundColor: [colores.ingresos, colores.gastos],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "58%",
            animation: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (contexto) => contexto.label + ": " + moneda.format(contexto.parsed)
                    }
                }
            }
        }
    };
}

function configuracionBarras(meses, colores) {
    return {
        type: "bar",
        data: {
            labels: meses.map((mes) => mes.etiqueta),
            datasets: [
                { label: "Ingresos", data: meses.map((mes) => mes.ingresos), backgroundColor: colores.ingresos },
                { label: "Gastos", data: meses.map((mes) => mes.gastos), backgroundColor: colores.gastos }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            interaction: { mode: "index", intersect: false },
            scales: {
                x: { grid: { display: false }, ticks: { autoSkip: false } },
                y: { beginAtZero: true, ticks: { callback: (valor) => moneda.format(valor) } }
            },
            plugins: {
                legend: { display: true, position: "bottom" },
                tooltip: {
                    callbacks: {
                        label: (contexto) => contexto.dataset.label + ": " + moneda.format(contexto.parsed.y)
                    }
                }
            }
        }
    };
}

function destruirGraficas() {
    for (const grafica of graficas) grafica.destroy();
    graficas = [];
}

// --- Vista: una tarjeta por cuenta ---

function renderizarCuenta(contenedor, cuenta, movimientos, intervalo, colores, estado) {
    const resumen = calcularResumen(movimientos);
    const esDona = intervalo.tipo === "doughnut";
    const nombreCuenta = cuenta.tipo + " ···· " + String(cuenta.numero).slice(-4);

    const tarjeta = crearElemento("article", "min-w-0 border-2 border-tinta/10 bg-superficie p-4 sm:p-5");
    tarjeta.append(crearElemento("h3", "mb-4 font-extrabold text-tinta", nombreCuenta));

    const cuerpo = crearElemento("div", esDona
        ? "flex min-w-0 flex-col items-center gap-4 sm:flex-row lg:flex-col xl:flex-row"
        : "flex min-w-0 flex-col gap-4");
    const resumenVisual = crearResumen(resumen, esDona);
    resumenVisual.classList.add("w-full", "min-w-0");

    tarjeta.append(cuerpo);
    contenedor.append(tarjeta);

    if (resumen.ingresos === 0 && resumen.gastos === 0) {
        cuerpo.append(crearElemento("p", "text-sm text-neutro-700", "No hay ingresos ni gastos en este período."), resumenVisual);
        return;
    }

    if (typeof window.Chart !== "function") {
        cuerpo.append(resumenVisual);
        estado.textContent = "No se pudo cargar Chart.js. Se muestran los totales.";
        estado.hidden = false;
        return;
    }

    // El contenedor exclusivo del canvas permite el ajuste responsive de Chart.js.
    const zona = crearElemento("div", esDona ? "w-full max-w-[250px]" : "w-full min-w-0 overflow-x-auto");
    const espacio = crearElemento("div", esDona ? "relative h-[230px] w-full" : "relative h-[300px] w-full");
    const canvas = crearElemento("canvas");
    canvas.setAttribute("role", "img");

    let descripcion = nombreCuenta + ". Ingresos: " + moneda.format(resumen.ingresos)
        + ". Gastos: " + moneda.format(resumen.gastos);
    let configuracion;

    if (esDona) {
        configuracion = configuracionDona(resumen, colores);
    } else {
        const meses = agruparPorMes(movimientos, intervalo);
        espacio.style.minWidth = (meses.length * 65 + 90) + "px";
        configuracion = configuracionBarras(meses, colores);
        descripcion += ". " + meses.map((mes) => mes.etiqueta + ": ingresos "
            + moneda.format(mes.ingresos) + ", gastos " + moneda.format(mes.gastos)).join("; ");
    }

    canvas.setAttribute("aria-label", descripcion);
    espacio.append(canvas);
    zona.append(espacio);
    cuerpo.append(zona, resumenVisual);

    try {
        graficas.push(new window.Chart(canvas, configuracion));
    } catch (error) {
        console.error("No se pudo crear una gráfica:", error);
        window.Chart.getChart?.(canvas)?.destroy();
        zona.hidden = true;
        estado.textContent = "No se pudo mostrar una gráfica. Se muestran los totales.";
        estado.hidden = false;
    }
}

// --- Render general ---

export function renderizarGraficas({ cuentas, transacciones, cuentaId, periodo, desde, hasta }) {
    const seccion = document.getElementById("historial-graficas");
    const contenedor = document.getElementById("graficas-cuentas");
    const rango = document.getElementById("graficas-rango");
    const estado = document.getElementById("graficas-estado");

    destruirGraficas();
    contenedor.replaceChildren();
    estado.hidden = true;
    rango.textContent = "";
    seccion.hidden = false;

    const cuentasVisibles = cuentas.filter((cuenta) => !cuentaId || String(cuenta.id) === cuentaId);
    const ids = new Set(cuentasVisibles.map((cuenta) => String(cuenta.id)));
    const transaccionesVisibles = transacciones.filter((tx) => ids.has(String(tx.accountId)));
    const intervalo = obtenerIntervaloGrafica(periodo, desde, hasta, transaccionesVisibles);

    if (!intervalo) {
        rango.textContent = "Período personalizado";
        estado.textContent = "La fecha Desde no puede ser posterior a la fecha Hasta.";
        estado.hidden = false;
        return;
    }

    const etiquetaRango = formatoFecha.format(intervalo.inicio) + " — "
        + formatoFecha.format(new Date(intervalo.fin.getTime() - 1));
    rango.textContent = (intervalo.personalizado ? "Período personalizado · " : "") + etiquetaRango;

    if (cuentasVisibles.length === 0) {
        estado.textContent = "No tienes cuentas para mostrar.";
        estado.hidden = false;
        return;
    }

    contenedor.classList.toggle("lg:grid-cols-2", intervalo.tipo === "doughnut");

    const movimientosPorCuenta = new Map(cuentasVisibles.map((cuenta) => [String(cuenta.id), []]));
    for (const tx of transaccionesVisibles) {
        if (fechaEnIntervalo(tx.date, intervalo)) {
            movimientosPorCuenta.get(String(tx.accountId)).push(tx);
        }
    }

    const colores = coloresDeMarca();
    for (const cuenta of cuentasVisibles) {
        const movimientos = movimientosPorCuenta.get(String(cuenta.id));
        renderizarCuenta(contenedor, cuenta, movimientos, intervalo, colores, estado);
    }
}
