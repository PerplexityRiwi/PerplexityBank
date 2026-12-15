function escaparCelda(valor) {
    if (typeof valor === "number" && Number.isFinite(valor)) {
        return String(valor);
    }

    const texto = String(valor ?? "");
    const empiezaConFormula = /^[\s\uFEFF]*[=+\-@]/.test(texto);
    const textoSeguro = empiezaConFormula ? `'${texto}` : texto;

    return `"${textoSeguro.replaceAll('"', '""')}"`;
}

export function descargarCsv(filas) {
    const contenido = filas
        .map(fila => fila.map(escaparCelda).join(";"))
        .join("\r\n");

    const archivo = new Blob(["\uFEFF", contenido], {
        type: "text/csv;charset=utf-8"
    });

    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement("a");

    enlace.href = url;
    enlace.download = "extracto-movimientos.csv";
    document.body.append(enlace);
    enlace.click();
    enlace.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}