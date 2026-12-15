import {
    MAX_TASA_CDT,
    obtenerPlazos,
    obtenerTasaAnual,
    esMontoValido,
    calcularCredito,
    calcularCdt
} from "./calculos.js";

// --- Formatos de presentación ---

const moneda = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
});

const porcentaje = new Intl.NumberFormat("es-CO", {
    style: "percent",
    maximumFractionDigits: 2
});

// --- Vista: pestañas accesibles ---

function inicializarPestanas() {
    const pestanas = Array.from(document.querySelectorAll("[data-simulador]"));

    function activarPestana(seleccionada) {
        for (const pestana of pestanas) {
            const activa = pestana === seleccionada;
            const panel = document.getElementById(pestana.getAttribute("aria-controls"));

            pestana.classList.toggle("operacion-tab-activo", activa);
            pestana.setAttribute("aria-selected", String(activa));
            pestana.tabIndex = activa ? 0 : -1;
            panel.hidden = !activa;
        }
    }

    pestanas.forEach((pestana, indice) => {
        pestana.addEventListener("click", () => activarPestana(pestana));

        pestana.addEventListener("keydown", (evento) => {
            let siguiente = indice;

            switch (evento.key) {
                case "ArrowRight":
                    siguiente = (indice + 1) % pestanas.length;
                    break;
                case "ArrowLeft":
                    siguiente = (indice - 1 + pestanas.length) % pestanas.length;
                    break;
                case "Home":
                    siguiente = 0;
                    break;
                case "End":
                    siguiente = pestanas.length - 1;
                    break;
                default:
                    return;
            }

            evento.preventDefault();
            activarPestana(pestanas[siguiente]);
            pestanas[siguiente].focus();
        });
    });
}

// --- Vista: campos, validación y resultados ---

function mostrarError(campo, elementoError, mensaje = "") {
    campo.setAttribute("aria-invalid", String(Boolean(mensaje)));
    elementoError.textContent = mensaje;
    elementoError.hidden = !mensaje;
}

function cargarPlazos(selector, tipo) {
    // Las opciones salen de las mismas tablas utilizadas por los cálculos.
    const plazos = obtenerPlazos(tipo);
    for (const plazo of plazos) {
        const opcion = document.createElement("option");
        opcion.value = String(plazo);
        opcion.textContent = plazo + (plazo === 1 ? " mes" : " meses");
        selector.append(opcion);
    }

    selector.value = String(plazos.includes(12) ? 12 : plazos[0]);
}

function inicializarSimulador(tipo, calcular) {
    const formulario = document.getElementById("form-" + tipo);
    const monto = formulario.elements.namedItem("monto");
    const plazo = formulario.elements.namedItem("plazo");
    const tasa = formulario.elements.namedItem("tasa");
    const errorMonto = document.getElementById(tipo + "-monto-error");
    const errorPlazo = document.getElementById(tipo + "-plazo-error");
    const camposResultado = document.querySelectorAll("#resultado-" + tipo + " [data-resultado]");

    function actualizarTasa() {
        const tasaAnual = obtenerTasaAnual(tipo, Number(plazo.value));
        tasa.value = tasaAnual === null ? "—" : porcentaje.format(tasaAnual / 100) + " E.A.";
    }

    function limpiarResultado() {
        for (const campo of camposResultado) campo.textContent = "—";
    }

    function mostrarResultado(resultado) {
        for (const campo of camposResultado) {
            campo.textContent = moneda.format(resultado[campo.dataset.resultado]);
        }
    }

    cargarPlazos(plazo, tipo);
    actualizarTasa();

    // Un resultado deja de ser válido cuando cambian los datos.
    monto.addEventListener("input", () => {
        mostrarError(monto, errorMonto);
        limpiarResultado();
    });

    plazo.addEventListener("change", () => {
        mostrarError(plazo, errorPlazo);
        actualizarTasa();
        limpiarResultado();
    });

    formulario.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const valorMonto = monto.valueAsNumber;
        const valorPlazo = Number(plazo.value);

        mostrarError(monto, errorMonto);
        mostrarError(plazo, errorPlazo);
        limpiarResultado();
        actualizarTasa();

        if (!esMontoValido(valorMonto)) {
            mostrarError(monto, errorMonto, "Ingresa un monto entero positivo en pesos colombianos.");
            monto.focus();
            return;
        }

        if (obtenerTasaAnual(tipo, valorPlazo) === null) {
            mostrarError(plazo, errorPlazo, "Selecciona un plazo disponible.");
            plazo.focus();
            return;
        }

        try {
            // La tasa se consulta dentro del cálculo; nunca se toma del campo visual.
            const resultado = calcular(valorMonto, valorPlazo);
            mostrarResultado(resultado);
        } catch (error) {
            mostrarError(monto, errorMonto, error.message);
            monto.focus();
        }
    });
}

// --- Inicialización ---

document.getElementById("cdt-tasa-maxima").textContent = porcentaje.format(MAX_TASA_CDT / 100) + " E.A.";
inicializarPestanas();
inicializarSimulador("credito", calcularCredito);
inicializarSimulador("cdt", calcularCdt);
