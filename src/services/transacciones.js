const urlTransacciones = "http://localhost:3000/transactions";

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
        _sort: "date",
        _order: "desc",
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
