import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const nextBin = require.resolve("next/dist/bin/next");

const args = process.argv.slice(2);
let port = process.env.PORT || "3000";
let host = process.env.HOST || process.env.HOSTNAME || "0.0.0.0";
const extraArgs = [];

for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];
  if (arg === "--port" || arg === "-p") {
    if (args[i + 1]) {
      port = args[i + 1];
      i += 1;
    }
  } else if (arg.startsWith("--port=")) {
    port = arg.slice("--port=".length);
  } else if (arg === "--host" || arg === "--hostname" || arg === "-H") {
    if (args[i + 1] && !args[i + 1].startsWith("-")) {
      host = args[i + 1];
      i += 1;
    }
  } else if (arg.startsWith("--host=")) {
    const val = arg.slice("--host=".length);
    host = val === "true" || val === "" ? "0.0.0.0" : val;
  } else if (arg.startsWith("--hostname=")) {
    host = arg.slice("--hostname=".length);
  } else if (arg === "--disable-host-check" || arg === "--open" || arg === "--strictPort") {
    // Ignore Vite-only flags that next dev does not accept.
  } else {
    extraArgs.push(arg);
  }
}

const child = spawn(
  process.execPath,
  [nextBin, "dev", "-p", port, "-H", host, ...extraArgs],
  { stdio: "inherit", env: { ...process.env, PORT: port, HOSTNAME: host } },
);

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => {
    if (!child.killed) child.kill(signal);
  });
}

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 0);
});
