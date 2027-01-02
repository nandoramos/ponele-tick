import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { randomBytes } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import test from "node:test";
import { encode } from "next-auth/jwt";

async function withServer(configured, verify) {
  const socket = createServer();
  await new Promise((resolve) => socket.listen(0, "127.0.0.1", resolve));
  const port = socket.address().port;
  await new Promise((resolve) => socket.close(resolve));
  const base = `http://127.0.0.1:${port}`;
  const secret = randomBytes(32).toString("base64url");
  const env = { ...process.env };
  for (const key of ["DATABASE_URL", "DATABASE_URL_UNPOOLED", "AUTH_SECRET", "AUTH_GOOGLE_ID", "AUTH_GOOGLE_SECRET", "AUTH_URL", "NEXTAUTH_SECRET", "NEXTAUTH_URL", "AUTH_TRUST_HOST","VAPID_PUBLIC_KEY","VAPID_PRIVATE_KEY","VAPID_SUBJECT","PUSH_DISPATCH_SECRET"]) delete env[key];
  Object.assign(env, {
    AUTH_URL: base,
    AUTH_TRUST_HOST: "true",
    AUTH_SECRET: configured ? secret : "",
    AUTH_GOOGLE_ID: configured ? "test-client.apps.googleusercontent.com" : "",
    AUTH_GOOGLE_SECRET: configured ? "test-only-not-a-real-secret" : "",
  });
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], { env, stdio: "ignore" });
  try {
    let response;
    for (let i = 0; i < 100; i++) {
      try { response = await fetch(base); break; }
      catch { await delay(200); }
    }
    assert.ok(response, "El servidor no respondió");
    assert.equal(response.status, 200);
    await verify({ base, secret, response });
  } finally {
    server.kill();
  }
}

test("sin credenciales, muestra el acceso deshabilitado y protege los datos", async () => {
  await withServer(false, async ({ base, response }) => {
    const html = await response.text();
    assert.match(html, /<html[^>]*lang="es"/);
    assert.match(html, /<html[^>]*class="[^"]*\bdark\b/);
    assert.match(html, /Ponele Tick/);
    assert.match(html, /Estamos preparando el acceso con Google/);
    assert.equal((await fetch(base + "/api/auth/providers")).status, 503);
    assert.equal((await fetch(base + "/api/me")).status, 401);
    assert.equal((await fetch(base+"/api/reminders/dispatch",{method:"POST"})).status,503);
    assert.equal((await fetch(base+"/api/reminders/notification?id=11111111-1111-1111-1111-111111111111")).status,404);
    assert.equal((await fetch(base + "/hoy", { redirect: "manual" })).status, 307);
  });
});

test("Google es el único proveedor y las sesiones se aíslan por identidad verificada", async () => {
  await withServer(true, async ({ base, secret, response }) => {
    assert.match(await response.text(), /Continuar con Google/);
    const providers = await (await fetch(base + "/api/auth/providers")).json();
    assert.deepEqual(Object.keys(providers), ["google"]);
    assert.equal((await fetch(base + "/api/me")).status, 401);
    assert.equal((await fetch(base + "/hoy", { redirect: "manual" })).status, 307);

    // Tokens sintéticos firmados únicamente con la clave efímera del proceso de prueba.
    const salt = "authjs.session-token";
    const sessionCookie = async (ownerId, email) => {
      const token = await encode({ secret, salt, token: { ownerId, email, name: email } });
      return `${salt}=${token}`;
    };
    const alice = await sessionCookie("google:alice", "alice@example.test");
    const bob = await sessionCookie("google:bob", "bob@example.test");
    const me = async (cookie, query = "") => fetch(base + "/api/me" + query, { headers: { cookie } });
    const a = await me(alice, "?userId=google:bob");
    assert.equal(a.status, 200);
    assert.match(a.headers.get("cache-control"), /no-store/);
    assert.equal((await a.json()).id, "google:alice");
    assert.equal((await (await me(bob, "?userId=google:alice")).json()).id, "google:bob");
    assert.equal((await me(alice.slice(0, -12) + "alterado")).status, 401);
    const invalid = await encode({ secret, salt, token: { email: "no-owner@example.test" } });
    assert.equal((await me(`${salt}=${invalid}`)).status, 401);
    const privatePage = await fetch(base + "/hoy", { headers: { cookie: alice } });
    assert.equal(privatePage.status, 200);
    assert.match(await privatePage.text(), /alice@example.test/);
    assert.equal((await fetch(base + "/", { headers: { cookie: alice }, redirect: "manual" })).status, 307);
    const routes = [
      ["/hoy", "Hoy"], ["/semana", "Semana"], ["/agregar", "Agregar"],
      ["/calendario", "Calendario"], ["/mas", "Más"], ["/este-mes", "Este mes"],
      ["/algun-dia", "Algún día"], ["/categorias", "Categorías"],
      ["/busqueda", "Búsqueda"], ["/archivo","Archivo"], ["/papelera", "Papelera"], ["/configuracion", "Configuración"],
    ];
    for (const [path, label] of routes) {
      const guest = await fetch(base + path, { redirect: "manual" });
      assert.equal(guest.status, 307, path + " protege el acceso");
      const authenticated = await fetch(base + path, { headers: { cookie: alice } });
      assert.equal(authenticated.status, 200, path);
      assert.match(authenticated.headers.get("cache-control"), /no-store/);
      const html = await authenticated.text();
      assert.match(html, /aria-label="Navegación de escritorio"/);
      assert.match(html, /aria-label="Navegación inferior"/);
      assert.match(html, new RegExp("<h1[^>]*>" + label + "</h1>"));
      if (path === "/agregar") {
        assert.match(html, /Nombre/);
        assert.match(html, /Planificación/);
        assert.match(html, /Más opciones/);
        assert.match(html, /Guardar tarea/);
      }
      if (path === "/hoy") {
        assert.match(html, /Agregar tarea/);
        const ids = ["hoy-titulo", "dia-titulo", "semana-titulo"].map(id => html.indexOf('id="' + id + '"'));
        assert.ok(ids[0] >= 0 && ids[0] < ids[1] && ids[1] < ids[2], "Hoy, Mañana y Esta semana, en ese orden");
        const plans = [...html.matchAll(/data-list-key="([^"]+)"/g)].map(match => match[1]);
        assert.equal(plans.length, 3);
        assert.match(plans[0], /^date:\d{4}-\d{2}-\d{2}$/);
        assert.match(plans[1], /^date:\d{4}-\d{2}-\d{2}$/);
        const nextDate = new Date(plans[0].slice(5) + "T00:00:00Z");
        nextDate.setUTCDate(nextDate.getUTCDate() + 1);
        assert.equal(plans[1], "date:" + nextDate.toISOString().slice(0, 10));
        assert.equal(plans[2], "list:week");
        assert.match(html, /aria-label="Día anterior"/);
        assert.match(html, /aria-label="Día siguiente"/);
        assert.match(html, /id="dia-titulo"[^>]*>Mañana<\/h2>/);
        const selectedDate = offset => {
          const date = new Date(plans[0].slice(5) + "T00:00:00Z");
          date.setUTCDate(date.getUTCDate() + offset);
          return date.toISOString().slice(0, 10);
        };
        for (const [offset, heading] of [[-5, "Hace 5 días"], [0, "Hoy"], [10, "En 10 días"]]) {
          const date = selectedDate(offset);
          const selected = await fetch(base + "/hoy?fecha=" + date, { headers: { cookie: alice } });
          assert.equal(selected.status, 200);
          const selectedHtml = await selected.text();
          assert.match(selectedHtml, new RegExp('id="dia-titulo"[^>]*>' + heading + '<\\/h2>'));
          const selectedPlans = [...selectedHtml.matchAll(/data-list-key="([^"]+)"/g)].map(match => match[1]);
          assert.deepEqual(selectedPlans, offset === 0 ? [plans[0], "list:week"] : [plans[0], "date:" + date, "list:week"]);
        }
        const invalidDate = await fetch(base + "/hoy?fecha=no-valida", { headers: { cookie: alice } });
        assert.equal(invalidDate.status, 200);
        assert.match(await invalidDate.text(), /id="dia-titulo"[^>]*>Mañana<\/h2>/);
      }
      if (path === "/mas") {
        for (const [secondaryPath] of routes.slice(5)) assert.ok(html.includes('href="' + secondaryPath + '"'));
      }
    }
    const detailPath = "/tareas/11111111-1111-1111-1111-111111111111";
    assert.equal((await fetch(base + detailPath, { redirect: "manual" })).status, 307);
    assert.equal((await fetch(base + detailPath, { headers: { cookie: alice } })).status, 404);
    const invalidPage = await fetch(base + "/no-existe", { headers: { cookie: alice } });
    assert.equal(invalidPage.status, 404);
    const csrf = await fetch(base + "/api/auth/csrf", { headers: { cookie: alice } });
    const csrfToken = (await csrf.json()).csrfToken;
    assert.ok(csrfToken);
    const csrfCookies = csrf.headers.getSetCookie().map(value => value.split(";")[0]);
    const signout = await fetch(base + "/api/auth/signout", {
      method: "POST",
      headers: { cookie: [alice, ...csrfCookies].join("; "), "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ csrfToken, callbackUrl: base + "/" }),
      redirect: "manual",
    });
    assert.ok(signout.status === 302 || signout.status === 303);
    assert.ok(signout.headers.getSetCookie().some(value => value.startsWith(salt + "=") && /Max-Age=0/i.test(value)));
    assert.equal((await fetch(base + "/hoy", { redirect: "manual" })).status, 307);

  });
});


test("PWA: manifiesto instalable, iconos PNG, service worker sin caché de datos",async()=>{
 await withServer(false,async({base,response})=>{
  const html=await response.text();
  assert.match(html,/manifest.webmanifest/);
  assert.match(html,/#161714/i);
  const manifest=await (await fetch(base+"/manifest.webmanifest")).json();
  assert.equal(manifest.display,"standalone");assert.equal(manifest.start_url,"/");assert.equal(manifest.scope,"/");
  assert.equal(manifest.background_color,"#161714");assert.equal(manifest.theme_color,"#161714");
  for(const icon of manifest.icons){
   const response=await fetch(base+icon.src);assert.equal(response.status,200);assert.match(response.headers.get("content-type"),/image\/png/);
   const buffer=Buffer.from(await response.arrayBuffer());const [w,h]=icon.sizes.split("x").map(Number);
   assert.equal(buffer.readUInt32BE(16),w);assert.equal(buffer.readUInt32BE(20),h);
  }
  assert.ok(manifest.icons.some(i=>i.purpose==="maskable"));
  const worker=await fetch(base+"/sw.js");assert.equal(worker.status,200);assert.match(worker.headers.get("cache-control"),/no-store/);const workerText=await worker.text();assert.match(workerText,/Sin conexión/);assert.match(workerText,/#161714/i);assert.match(workerText,/#AFCEA0/i);
 });
});
