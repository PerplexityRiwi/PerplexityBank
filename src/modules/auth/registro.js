// PERP-11 | Registro y verificación de edad. Solo para datos ficticios.
import { hashearContrasena } from "../../shared/contrasenas.js";

const formulario = document.getElementById("form-registro");
const nombre = document.getElementById("registro-nombre");
const documento = document.getElementById("registro-documento");
const fechaNacimiento = document.getElementById("registro-fecha-nacimiento");
const correo = document.getElementById("registro-correo");
const telefono = document.getElementById("registro-telefono");
const contrasena = document.getElementById("registro-contrasena");
const botonMostrar = formulario.querySelector('[data-action="alternar-contrasena"]');

// Alternar visibilidad sin modificar el valor de la contraseña.
botonMostrar.addEventListener("click", () => {
    const mostrar = contrasena.type === "password";
    contrasena.type = mostrar ? "text" : "password";
    botonMostrar.textContent = mostrar ? "Ocultar" : "Mostrar";
    botonMostrar.setAttribute("aria-pressed", String(mostrar));
});

const botonesContinuar = formulario.querySelectorAll('[data-action="paso-siguiente"]');
const botonRegistrar = document.getElementById("registro-enviar");
const urlUsuarios = "http://localhost:3000/users";

// Cada grupo corresponde a un paso del HTML.
const camposPorPaso = [
    [nombre, documento],
    [fechaNacimiento],
    [correo, telefono],
    [contrasena]
];

function calcularEdad(fecha, hoy = new Date()) {
    const [anio, mes, dia] = fecha.split("-").map(Number);
    const mesActual = hoy.getMonth() + 1;
    let edad = hoy.getFullYear() - anio;

    // Restamos un año si todavía no ha llegado su cumpleaños.
    if (mesActual < mes || (mesActual === mes && hoy.getDate() < dia)) {
        edad--;
    }

    return edad;
}

function validarEdad() {
    const fecha = fechaNacimiento.value;
    const hoy = new Date();
    const mes = String(hoy.getMonth() + 1).padStart(2, "0");
    const dia = String(hoy.getDate()).padStart(2, "0");
    fechaNacimiento.max = `${hoy.getFullYear()}-${mes}-${dia}`;

    if (!fecha || fechaNacimiento.validity.rangeOverflow) {
        Swal.fire({
            icon: "warning",
            title: "Revisa tu fecha de nacimiento",
            text: "La fecha es obligatoria y no puede ser futura."
        });
        return false;
    }

    const edad = calcularEdad(fecha, hoy);

    if (edad < 18) {
        Swal.fire({
            icon: "warning",
            title: "Acércate a la oficina más cercana",
            text: "No se creó la cuenta. En la oficina recibirás asesoría."
        });
        return false;
    }

    return true;
}

// Se usa al avanzar y otra vez antes de enviar. Así se comprueban los
// campos incluso si alguien escribe directamente #paso-4 en la URL.
function validarHastaPaso(ultimoPaso) {
    for (let paso = 1; paso <= ultimoPaso; paso++) {
        if (paso === 2) {
            if (!validarEdad()) {
                window.location.hash = "paso-2";
                return false;
            }
            continue;
        }

        for (const campo of camposPorPaso[paso - 1]) {
            if (!campo.value.trim() || !campo.validity.valid) {
                window.location.hash = `paso-${paso}`;
                const etiqueta = campo.labels[0].textContent.trim();
                Swal.fire({
                    icon: "warning",
                    title: "Revisa tus datos",
                    text: `Completa correctamente el campo «${etiqueta}».`
                });
                return false;
            }
        }
    }

    return true;
}

function avanzarPaso(paso) {
    if (validarHastaPaso(paso)) {
        window.location.hash = `paso-${paso + 1}`;
    }
}

botonesContinuar.forEach(function (boton) {
    boton.addEventListener("click", function () {
        avanzarPaso(Number(boton.dataset.paso));
    });
});

function normalizarIdentificador(valor) {
    return String(valor ?? "").replace(/[\s().-]/g, "");
}

function normalizarCorreo(valor) {
    return String(valor ?? "").trim().toLowerCase();
}

async function buscarCamposRepetidos(usuario) {
    const respuesta = await fetch(urlUsuarios, { cache: "no-store" });

    if (!respuesta.ok) {
        throw new Error("No se pudo comprobar si los datos ya están registrados.");
    }

    const usuarios = await respuesta.json();

    const campos = [
        { clave: "documento", etiqueta: "documento", paso: 1, normalizar: normalizarIdentificador },
        { clave: "correo", etiqueta: "correo", paso: 3, normalizar: normalizarCorreo },
        { clave: "telefono", etiqueta: "teléfono", paso: 3, normalizar: normalizarIdentificador }
    ];

    return campos.filter(({ clave, normalizar }) => {
        const valor = normalizar(usuario[clave]);
        return valor !== "" && usuarios.some(
            existente => normalizar(existente[clave]) === valor
        );
    });
}

formulario.addEventListener("submit", async function (evento) {
    evento.preventDefault();

    if (botonRegistrar.disabled) return;

    const pasoVisible = formulario.querySelector(".registro-paso:target");
    const pasoActual = pasoVisible ? Number(pasoVisible.dataset.paso) : 1;

    if (pasoActual < 4) {
        avanzarPaso(pasoActual);
        return;
    }

    if (!validarHastaPaso(4)) return;

    const usuario = {
        nombre: nombre.value.trim(),
        documento: documento.value.trim(),
        fechaNacimiento: fechaNacimiento.value,
        correo: correo.value.trim().toLowerCase(),
        telefono: telefono.value.trim(),
        rol: "cliente",
        bloqueado: false
    };
    const contrasenaIngresada = contrasena.value;

    botonRegistrar.disabled = true;

    try {
        const repetidos = await buscarCamposRepetidos(usuario);

        if (repetidos.length > 0) {
            const campos = repetidos.map(campo => campo.etiqueta).join(", ");

            window.location.hash = `paso-${repetidos[0].paso}`;

            await Swal.fire({
                icon: "warning",
                title: "Ya hay datos registrados",
                text: `Revisa estos campos: ${campos}. No se creó la cuenta.`
            });

            botonRegistrar.disabled = false;
            return;
        }
        usuario.contrasena = await hashearContrasena(contrasenaIngresada);
        const respuesta = await fetch(urlUsuarios, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(usuario)
        });

        if (!respuesta.ok) {
            throw new Error("El servidor rechazó el registro.");
        }
    } catch {
        botonRegistrar.disabled = false;
        await Swal.fire("No se pudo confirmar el registro", "Revisa la conexión con JSON Server.", "error");
        return;
    }

    await Swal.fire("Registro exitoso", "Ya puedes iniciar sesión.", "success");
    window.location.href = "../index.html";
});
