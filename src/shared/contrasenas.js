const iteraciones = 600_000;
const codificador = new TextEncoder();

async function derivarHash(contrasena, sal) {
    const clave = await crypto.subtle.importKey(
        "raw", codificador.encode(contrasena), "PBKDF2", false, ["deriveBits"]
    );
    const bits = await crypto.subtle.deriveBits(
        { name: "PBKDF2", hash: "SHA-256", salt: sal, iterations: iteraciones },
        clave,
        256
    );
    return new Uint8Array(bits);
}

function aBase64(bytes) {
    return btoa(String.fromCharCode(...bytes));
}

export async function hashearContrasena(contrasena) {
    const sal = crypto.getRandomValues(new Uint8Array(16));
    const hash = await derivarHash(contrasena, sal);
    return ["pbkdf2-sha256", iteraciones, aBase64(sal), aBase64(hash)].join("$");
}

export async function coincideContrasena(contrasena, registro) {
    // Solo se admiten registros con los parámetros y tamaños que genera la aplicación.
    const formato = /^pbkdf2-sha256\$(\d+)\$([A-Za-z0-9+/]{22}==)\$([A-Za-z0-9+/]{43}=)$/;
    const partes = formato.exec(registro);
    if (!partes || partes[1] !== String(iteraciones)) return false;

    const sal = Uint8Array.from(atob(partes[2]), caracter => caracter.charCodeAt(0));
    const esperado = atob(partes[3]);
    const calculado = await derivarHash(contrasena, sal);

    // Compara todos los bytes sin detenerse en la primera diferencia.
    let diferencia = 0;
    for (let i = 0; i < calculado.length; i++) {
        diferencia |= calculado[i] ^ esperado.charCodeAt(i);
    }
    return diferencia === 0;
}
