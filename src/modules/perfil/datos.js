import { obtenerUsuarioPorId, actualizarUsuario } from "../../services/usuarios.js";
import { obtenerSesion } from "../../shared/sesion.js";

const formDatos = document.getElementById("form-datos");
const btnEditar = document.getElementById("btn-editar");
const btnGuardar = document.getElementById("btn-guardar");
const btnCancelar = document.getElementById("btn-cancelar");
const datosMensaje = document.getElementById("datos-mensaje");

const campos = {
    documento: document.getElementById("perfil-documento"),
    nombre: document.getElementById("perfil-nombre"),
    fechaNacimiento: document.getElementById("perfil-fecha"),
    correo: document.getElementById("perfil-correo"),
    telefono: document.getElementById("perfil-telefono"),
};

// Nombre en el header
const spanNombre = document.querySelector('[data-field="nombre-usuario"]');

let datosOriginales = {};

// ── Cargar datos del usuario ──────────────────────────────────

async function cargarDatos() {
    const usuarioId = obtenerSesion();
    if (!usuarioId) return;

    try {
        const usuario = await obtenerUsuarioPorId(usuarioId);

        campos.documento.value = usuario.documento || "";
        campos.nombre.value = usuario.nombre || "";
        campos.fechaNacimiento.value = usuario.fechaNacimiento || "";
        campos.correo.value = usuario.correo || "";
        campos.telefono.value = usuario.telefono || "";

        if (spanNombre) {
            spanNombre.textContent = usuario.nombre || "Usuario";
        }

        datosOriginales = {
            nombre: usuario.nombre || "",
            fechaNacimiento: usuario.fechaNacimiento || "",
            correo: usuario.correo || "",
            telefono: usuario.telefono || "",
        };
    } catch (error) {
        mostrarMensaje("No se pudieron cargar los datos del perfil.", "error");
        console.error(error);
    }
}

// ── Modo edicion ──────────────────────────────────────────────

function activarEdicion() {
    campos.nombre.removeAttribute("readonly");
    campos.fechaNacimiento.removeAttribute("readonly");
    campos.correo.removeAttribute("readonly");
    campos.telefono.removeAttribute("readonly");

    // Fecha maxima = hoy (no permitir fechas futuras)
    campos.fechaNacimiento.max = new Date().toISOString().split("T")[0];

    btnEditar.classList.add("hidden");
    btnGuardar.classList.remove("hidden");
    btnGuardar.disabled = false;
    btnCancelar.classList.remove("hidden");

    ocultarMensaje();
}

function cancelarEdicion() {
    campos.nombre.value = datosOriginales.nombre;
    campos.fechaNacimiento.value = datosOriginales.fechaNacimiento;
    campos.correo.value = datosOriginales.correo;
    campos.telefono.value = datosOriginales.telefono;

    campos.nombre.setAttribute("readonly", "");
    campos.fechaNacimiento.setAttribute("readonly", "");
    campos.correo.setAttribute("readonly", "");
    campos.telefono.setAttribute("readonly", "");

    btnEditar.classList.remove("hidden");
    btnGuardar.classList.add("hidden");
    btnCancelar.classList.add("hidden");

    ocultarMensaje();
}

// ── Validaciones ──────────────────────────────────────────────

function calcularEdad(fechaNacimiento) {
    const hoy = new Date();
    const nacimiento = new Date(fechaNacimiento);
    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const mes = hoy.getMonth() - nacimiento.getMonth();
    if (mes < 0 || (mes === 0 && hoy.getDate() < nacimiento.getDate())) {
        edad--;
    }
    return edad;
}

function validarFormulario() {
    const nombre = campos.nombre.value.trim();
    const fecha = campos.fechaNacimiento.value;
    const correo = campos.correo.value.trim();
    const telefono = campos.telefono.value.trim();

    if (!nombre || nombre.length < 3) {
        Swal.fire({ icon: "warning", title: "Nombre invalido", text: "El nombre debe tener al menos 3 caracteres." });
        campos.nombre.focus();
        return false;
    }

    if (!fecha) {
        Swal.fire({ icon: "warning", title: "Fecha requerida", text: "Debes ingresar tu fecha de nacimiento." });
        campos.fechaNacimiento.focus();
        return false;
    }

    const fechaIngresada = new Date(fecha);
    if (fechaIngresada > new Date()) {
        Swal.fire({ icon: "warning", title: "Fecha invalida", text: "La fecha de nacimiento no puede ser futura." });
        campos.fechaNacimiento.focus();
        return false;
    }

    if (calcularEdad(fecha) < 18) {
        Swal.fire({ icon: "warning", title: "Edad insuficiente", text: "Debes ser mayor de 18 anos." });
        campos.fechaNacimiento.focus();
        return false;
    }

    if (!correo || !campos.correo.validity.valid) {
        Swal.fire({ icon: "warning", title: "Correo invalido", text: "Ingresa un correo electronico valido." });
        campos.correo.focus();
        return false;
    }

    if (!telefono) {
        Swal.fire({ icon: "warning", title: "Telefono requerido", text: "Debes ingresar tu numero de telefono." });
        campos.telefono.focus();
        return false;
    }

    return true;
}

// ── Verificar unicidad de correo ──────────────────────────────

async function correoYaExiste(correo, usuarioId) {
    try {
        const respuesta = await fetch(`http://localhost:3000/users?correo=${encodeURIComponent(correo)}`);
        if (!respuesta.ok) return false;
        const usuarios = await respuesta.json();
        return usuarios.some((u) => String(u.id) !== String(usuarioId));
    } catch {
        return false;
    }
}

// ── Guardar cambios ───────────────────────────────────────────

async function guardarCambios(evento) {
    evento.preventDefault();

    if (!validarFormulario()) return;

    const usuarioId = obtenerSesion();
    if (!usuarioId) return;

    const nombre = campos.nombre.value.trim();
    const fechaNacimiento = campos.fechaNacimiento.value;
    const correo = campos.correo.value.trim().toLowerCase();
    const telefono = campos.telefono.value.trim();

    // Verificar unicidad de correo si cambio
    if (correo !== datosOriginales.correo.toLowerCase()) {
        const existe = await correoYaExiste(correo, usuarioId);
        if (existe) {
            Swal.fire({ icon: "error", title: "Correo en uso", text: "Ya existe un usuario con ese correo electronico." });
            campos.correo.focus();
            return;
        }
    }

    btnGuardar.disabled = true;
    btnGuardar.textContent = "Guardando...";

    try {
        await actualizarUsuario(usuarioId, { nombre, fechaNacimiento, correo, telefono });

        datosOriginales = { nombre, fechaNacimiento, correo, telefono };

        if (spanNombre) {
            spanNombre.textContent = nombre;
        }

        cancelarEdicion();

        Swal.fire({ icon: "success", title: "Perfil actualizado", text: "Tus datos se guardaron correctamente." });
    } catch (error) {
        Swal.fire({ icon: "error", title: "Error al guardar", text: "No se pudieron guardar los cambios. Intenta de nuevo." });
        console.error(error);
    } finally {
        btnGuardar.disabled = false;
        btnGuardar.textContent = "Guardar cambios";
    }
}

// ── Mensajes de estado ────────────────────────────────────────

function mostrarMensaje(texto, tipo) {
    datosMensaje.textContent = texto;
    datosMensaje.className = `mb-4 text-sm font-medium ${tipo === "error" ? "text-acento" : "text-green-700"}`;
}

function ocultarMensaje() {
    datosMensaje.textContent = "";
    datosMensaje.className = "mb-4";
}

// ── Listeners ─────────────────────────────────────────────────

btnEditar.addEventListener("click", activarEdicion);
btnCancelar.addEventListener("click", cancelarEdicion);
formDatos.addEventListener("submit", guardarCambios);

// Cargar al iniciar
cargarDatos();
