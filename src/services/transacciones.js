import { obtenerUsuariosAdmin } from "./usuarios.js";
import { API_URL } from "./config.js";

const urlTransacciones = `${API_URL}/transactions`;

/**
 * Obtiene las transacciones de una cuenta, ordenadas de la mas reciente
 * a la mas antigua. Soporta paginacion con _page y _per_page de JSON Server.
 *
 * @param {number|string} accountId — id de la cuenta
 * @param {number} [pagina=1] — pagina solicitada (1-indexada)
 * @param {number} [porPagina=10] — registros por pagina
 * @returns {Promise<{datos: Array, total: number, paginas: number, pagina: number}>}
 */
export async function obtenerTransaccionesPorCuenta(accountId, pagina = 1, porPagina = 10) {
    const params = new URLSearchParams({
        accountId: String(accountId),
        _sort: "-date",
        _page: String(pagina),
        _per_page: String(porPagina)
    });

    const respuesta = await fetch(`${urlTransacciones}?${params}`);

    if (!respuesta.ok) {
        throw new Error(`No se pudieron consultar las transacciones (${respuesta.status}).`);
    }

    const cuerpo = await respuesta.json();

    // JSON Server v1 con _page devuelve { data, items, pages, ... }
    if (cuerpo && Array.isArray(cuerpo.data)) {
        return {
            datos: cuerpo.data,
            total: cuerpo.items ?? cuerpo.data.length,
            paginas: cuerpo.pages ?? 1,
            pagina: cuerpo.first ? pagina : 1
        };
    }

    // Fallback: JSON Server sin paginacion (retorna un array directo)
    const todas = Array.isArray(cuerpo) ? cuerpo : [];
    return {
        datos: todas,
        total: todas.length,
        paginas: 1,
        pagina: 1
    };
}

/**
 * Obtiene TODAS las transacciones de varias cuentas (sin paginacion de JSON Server).
 * Util para el historial global donde se filtra en cliente.
 *
 * @param {Array<number|string>} accountIds — ids de las cuentas
 * @returns {Promise<Array>} — transacciones combinadas, ordenadas por fecha desc
 */
export async function obtenerTransaccionesDeVariasCuentas(accountIds) {
    if (!Array.isArray(accountIds) || accountIds.length === 0) return [];

    const promesas = accountIds.map(async (id) => {
        const params = new URLSearchParams({
            accountId: String(id),
            _sort: "-date",
        });

        const respuesta = await fetch(`${urlTransacciones}?${params}`);

        if (!respuesta.ok) {
            throw new Error(`No se pudieron consultar las transacciones de la cuenta ${id} (${respuesta.status}).`);
        }

        const cuerpo = await respuesta.json();

        // JSON Server con _page devuelve { data }, sin _page devuelve array
        return Array.isArray(cuerpo) ? cuerpo : (cuerpo.data ?? []);
    });

    const resultados = await Promise.all(promesas);
    const todas = resultados.flat();

    // Ordenar por fecha descendente
    todas.sort((a, b) => new Date(b.date) - new Date(a.date));

    return todas;
}

export async function obtenerHistorialAdmin() {
    const usuarios = await obtenerUsuariosAdmin();

    const [respuestaCuentas, respuestaTransacciones] =
        await Promise.all([
            fetch(`${API_URL}/accounts`),
            fetch(`${urlTransacciones}?_sort=-date`)
        ]);

    if (!respuestaCuentas.ok || !respuestaTransacciones.ok) {
        throw new Error("No se pudo consultar el historial general.");
    }

    const cuentas = await respuestaCuentas.json();
    const transacciones = await respuestaTransacciones.json();

    return {
        usuarios,
        cuentas,
        transacciones
    };
}