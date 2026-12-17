
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const port = process.env.PORT || "3000";

const dbPath = path.join(__dirname, "db.json");
const jsonServerPath = path.join(
    __dirname,
    "node_modules",
    "json-server",
    "lib",
    "bin.js"
);

// Verificar que estamos leyendo la base de datos correcta
const db = JSON.parse(fs.readFileSync(dbPath, "utf8"));

console.log("Base de datos:", dbPath);

for (const collection of [
    "users",
    "accounts",
    "transactions",
    "services",
    "savingsGoals"
]) {
    console.log(
        `${collection}:`,
        Array.isArray(db[collection]) ? db[collection].length : "NO EXISTE"
    );
}

// Iniciar JSON Server usando rutas absolutas
const server = spawn(
    process.execPath,
    [
        jsonServerPath,
        dbPath,
        "--host",
        "0.0.0.0",
        "--port",
        String(port)
    ],
    {
        cwd: __dirname,
        stdio: "inherit"
    }
);

server.on("error", (error) => {
    console.error("Error iniciando JSON Server:", error);
    process.exit(1);
});

server.on("exit", (code) => {
    process.exit(code ?? 0);
});
