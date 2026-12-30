import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import test from "node:test";

test("la página inicial está disponible en español y en modo oscuro", async () => {
  const socket = createServer();
  await new Promise((resolve) => socket.listen(0, "127.0.0.1", resolve));
  const port = socket.address().port;
  await new Promise((resolve) => socket.close(resolve));
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], { stdio: "ignore" });
  try {
    let response;
    for (let i = 0; i < 100; i++) {
      try { response = await fetch(`http://127.0.0.1:${port}`); break; }
      catch { await delay(200); }
    }
    assert.ok(response, "El servidor no respondió");
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /<html[^>]*lang="es"/);
    assert.match(html, /<html[^>]*class="[^"]*\bdark\b/);
    assert.match(html, /Ponele Tick/);
  } finally {
    server.kill();
  }
});
