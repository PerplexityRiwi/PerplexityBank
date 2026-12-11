// PERP-11 | Registro de usuario con datos ficticios.
const formulario = document.getElementById("form-registro");
const nombre = document.getElementById("registro-nombre");
const documento = document.getElementById("registro-documento");
const fechaNacimiento = document.getElementById("registro-fecha-nacimiento");
const correo = document.getElementById("registro-correo");
const telefono = document.getElementById("registro-telefono");
const contrasena = document.getElementById("registro-contrasena");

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


// Se usa al avanzar y otra vez antes de enviar. Así se comprueban los
// campos incluso si alguien escribe directamente #paso-4 en la URL.
function validarHastaPaso(ultimoPaso) {
    for (let paso = 1; paso <= ultimoPaso; paso++) {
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
        contrasena: contrasena.value
    };

    botonRegistrar.disabled = true;

    try {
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