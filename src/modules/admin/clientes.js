import {
    obtenerUsuariosAdmin,
    cambiarBloqueoUsuario,
    cambiarRolUsuario
} from "../../services/usuarios.js";
import { administrador } from "./acceso.js";

const tabla = document.getElementById("admin-clientes-cuerpo");
const mensaje = document.getElementById("admin-clientes-mensaje");

let procesando = false;

async function confirmarCambio(titulo, texto, accion) {
    if (procesando) return;

    procesando = true;

    try {
        const confirmacion = await Swal.fire({
            title: titulo,
            text: texto,
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Confirmar",
            cancelButtonText: "Cancelar"
        });

        if (!confirmacion.isConfirmed) return;

        await accion();

        await cargarClientes();

        await Swal.fire({
            icon: "success",
            title: "Usuario actualizado"
        });

    } catch (error) {
        await Swal.fire({
            icon: "error",
            title: "No se pudo realizar la acción",
            text: error.message
        });

    } finally {
        procesando = false;
    }
}

function agregarCelda(fila, contenido) {
    const celda = fila.insertCell();
    celda.textContent = contenido;
    return celda;
}

function crearAcciones(fila, usuario) {
    const celda = fila.insertCell();

    if (String(usuario.id) === String(administrador.id)) {
        celda.textContent = "Tu usuario";
        return;
    }

    const contenedor = document.createElement("div");
    contenedor.className = "flex flex-wrap gap-2";

    const botonBloqueo = document.createElement("button");

    botonBloqueo.type = "button";
    botonBloqueo.className = "btn-secundario text-xs";

    botonBloqueo.textContent = usuario.bloqueado
        ? "Desbloquear"
        : "Bloquear";

    botonBloqueo.addEventListener("click", () => {
        confirmarCambio(
            `${botonBloqueo.textContent} usuario`,
            `¿Confirmas el cambio de estado de ${usuario.nombre}?`,
            () => cambiarBloqueoUsuario(
                usuario.id,
                !usuario.bloqueado
            )
        );
    });

    const botonRol = document.createElement("button");

    botonRol.type = "button";
    botonRol.className = "btn-secundario text-xs";

    const nuevoRol = usuario.rol === "admin"
        ? "cliente"
        : "admin";

    botonRol.textContent = nuevoRol === "admin"
        ? "Hacer administrador"
        : "Hacer cliente";

    botonRol.addEventListener("click", () => {
        confirmarCambio(
            "Cambiar rol",
            `¿Deseas asignar el rol ${nuevoRol} a ${usuario.nombre}?`,
            () => cambiarRolUsuario(usuario.id, nuevoRol)
        );
    });

    contenedor.append(botonBloqueo, botonRol);
    celda.append(contenedor);
}

function renderizarClientes(usuarios) {
    tabla.replaceChildren();

    for (const usuario of usuarios) {
        const fila = tabla.insertRow();

        fila.dataset.usuarioId = usuario.id;

        agregarCelda(fila, usuario.nombre);
        agregarCelda(fila, usuario.documento);
        agregarCelda(fila, usuario.correo);

        agregarCelda(
            fila,
            usuario.rol === "admin" ? "Administrador" : "Cliente"
        );

        const estado = agregarCelda(
            fila,
            usuario.bloqueado ? "Bloqueado" : "Activo"
        );

        estado.className = usuario.bloqueado
            ? "text-acento-700 font-semibold"
            : "text-green-700 font-semibold";

        crearAcciones(fila, usuario);
    }
}

async function cargarClientes() {
    mensaje.textContent = "Cargando usuarios...";

    try {
        const usuarios = await obtenerUsuariosAdmin();

        renderizarClientes(usuarios);

        mensaje.textContent = `${usuarios.length} usuarios registrados.`;

    } catch (error) {
        console.error(error);
        mensaje.textContent = error.message;
    }
}

if (administrador) {
    cargarClientes();
}