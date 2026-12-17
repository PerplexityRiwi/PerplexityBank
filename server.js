
import { spawn } from "node:child_process";

const port = process.env.PORT || "3000";

const server = spawn(
    process.execPath,
    [
        "./node_modules/json-server/lib/bin.js",
        "db.json",
        "--host",
        "0.0.0.0",
        "--port",
        port
    ],
    {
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
