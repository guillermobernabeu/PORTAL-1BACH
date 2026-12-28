// Descargar la app móvil: el manifest se detecta, el aviso del inicio y la página de pasos (#app).
const assert = require("assert");
const { U, base } = require("./harness");
const movil = (ctx, tipo, app) => ctx.addInitScript(({ tipo, app }) => {
  Object.defineProperty(navigator, "userAgent", { get: () => tipo });
  if (app) Object.defineProperty(navigator, "standalone", { get: () => true });
}, { tipo, app });
module.exports = {
  "inicio en el móvil: Apuntes, Chat y la app; usuario; asignaturas; novedades; ranking": async (A) => {
    const ctx = await A.contexto({ movil: true });
    try { const p = await A.pagina(ctx, { usuario: U.gon, datos: base() }); await A.abrir(p);
      const y = await p.evaluate(() => ['.home a[href="#apuntes"]', '.home .chat-btn', ".bajar-app", ".home .yo", ".home .tiles", ".home .novs", ".home .solo-movil"].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.top), Math.round(r.left)]; }));
      for (let i = 1; i < y.length; i++) assert.ok(y[i][0] > y[i - 1][0] || (y[i][0] === y[i - 1][0] && y[i][1] > y[i - 1][1]), "orden: " + JSON.stringify(y));
      assert.equal(await p.locator('.home [data-go="amigos"]:visible').count(), 1, "un solo botón de ranking a la vista");
    } finally { await ctx.close(); }
  },
  "el navegador encuentra el manifest y el icono (tienen que ir en el <head>)": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: null, datos: {} }); await A.abrir(p);
    const c = await ctx.newCDPSession(p), m = await c.send("Page.getAppManifest");
    assert.ok(m.url.endsWith("/manifest-pc.webmanifest"), "sin manifest no se puede instalar"); assert.deepEqual(m.errors, []);
    assert.ok(await A.hay(p, "head link[rel=apple-touch-icon]"));
  },
  "inicio: el aviso lleva a los pasos del móvil que se usa": async (A, ctx) => {
    await movil(ctx, "iPhone"); const p = await A.pagina(ctx, { usuario: U.gon, datos: base() }); await A.abrir(p);
    await p.click(".bajar-app", { timeout: 4000 }); await p.waitForTimeout(300);
    assert.equal(await A.texto(p, "[data-apptab][aria-pressed=true]"), "iPhone"); assert.ok(/Safari.*Añadir a pantalla de inicio/.test(await A.texto(p, ".app-pasos")));
    await p.click("[data-apptab=android]", { timeout: 4000 }); assert.ok(/Chrome.*Instalar aplicación/.test(await A.texto(p, ".app-pasos")));
    await p.click("[data-apptab=pc]", { timeout: 4000 }); assert.ok(await A.hay(p, ".app-qr img"));
  },
  "al abrir la app instalada el aviso desaparece, y también después en el navegador": async (A, ctx) => {
    await movil(ctx, "iPhone", true); const p = await A.pagina(ctx, { usuario: U.gon, datos: base() }); await A.abrir(p);
    assert.ok(!(await A.hay(p, ".bajar-app"))); const d = await A.datos(p); assert.equal(d.usuarios.u2.appMovil, true); await p.close();
    const ctx2 = await A.contexto(); try { const q = await A.pagina(ctx2, { usuario: U.gon, datos: d }); await A.abrir(q); assert.ok(!(await A.hay(q, ".bajar-app"))); assert.ok(await A.hay(q, ".tiles")); } finally { await ctx2.close(); }
  },
  "Android: al instalarla desde el botón desaparece": async (A, ctx) => {
    await movil(ctx, "Android"); const p = await A.pagina(ctx, { usuario: U.gon, datos: base() }); await A.abrir(p, "#app");
    await p.evaluate(() => { const e = new Event("beforeinstallprompt", { cancelable: true }); e.prompt = () => dispatchEvent(new Event("appinstalled")); e.userChoice = Promise.resolve({ outcome: "accepted" }); dispatchEvent(e); });
    await p.click("[data-instalar]", { timeout: 4000 }); await p.waitForTimeout(500);
    assert.equal((await A.datos(p)).usuarios.u2.appMovil, true);
    await p.evaluate(() => { location.hash = ""; }); await p.waitForTimeout(500); assert.ok(!(await A.hay(p, ".bajar-app")));
  },
  "dentro de otra app avisa de que hay que abrirlo en el navegador": async (A, ctx) => {
    await movil(ctx, "iPhone Instagram"); const p = await A.pagina(ctx, { usuario: U.gon, datos: base() }); await A.abrir(p, "#app");
    assert.ok(/dentro de otra app.*Safari/.test(await A.texto(p, ".app-ojo")));
  },
  "app instalada: el inicio ofrece activar las notificaciones, manda una prueba y el botón se va": async (A, ctx) => {
    await movil(ctx, "iPhone", true);
    await ctx.addInitScript(() => { navigator.serviceWorker.register = async () => ({}); let per = "default"; Object.defineProperty(Notification, "permission", { get: () => per }); Notification.requestPermission = async () => (per = window.__no ? "denied" : "granted"); });
    const d = base(); d.clase = { config: { vapid: "Bclave" } };
    let p = await A.pagina(ctx, { usuario: U.gon, datos: d }); await A.abrir(p);
    A.worker.peticiones.length = 0; A.worker.respuesta = { ok: true, enviados: 1 };
    await p.click(".amis [data-pushon]", { timeout: 4000 }); await p.waitForTimeout(700);
    assert.equal((await A.datos(p)).usuarios.u2.pushToken, "fcm-token-prueba");
    assert.ok(A.worker.peticiones.some(x => x.cuerpo && x.cuerpo.tipo === "prueba")); assert.ok(!(await A.hay(p, ".amis [data-pushon]"))); await p.close();
    p = await A.pagina(ctx, { usuario: U.gon, datos: d }); await A.abrir(p); await p.evaluate(() => { window.__no = true; });
    await p.click(".amis [data-pushon]", { timeout: 4000 }); await p.waitForTimeout(500);
    assert.ok(/bloqueadas/.test(await A.texto(p, ".amis"))); await p.click('.amis a[href="#perfil"]', { timeout: 4000 }); await p.waitForTimeout(400);
    assert.ok(/Ajustes → Notificaciones/.test(await A.texto(p, ".push-c"))); await p.close();
    const q = base(); q.clase = d.clase; q.usuarios.u2.push = false;   // las apagó a propósito: no se insiste
    p = await A.pagina(ctx, { usuario: U.gon, datos: q }); await A.abrir(p); assert.ok(!(await A.hay(p, ".amis [data-pushon]")));
    A.worker.respuesta = { texto: "# Apunte de prueba\n\nTexto." };
  },
  "teléfono: cuadro de fondo, pantalla de carga y después el saludo; en el ordenador, todo igual aunque se instale": async (A) => {
    const AND = "Mozilla/5.0 (Linux; Android 14) Chrome/143 Mobile", PC = "Mozilla/5.0 (Windows NT 10.0) Chrome/143";
    const mirar = async (tipo, app) => { const ctx = await A.contexto({ movil: tipo === AND }); await movil(ctx, tipo, app);
      try { const p = await A.pagina(ctx, { usuario: U.gon, datos: base() }); await p.goto(A.url + "/", { waitUntil: "domcontentloaded" });
        const ver = () => p.evaluate(() => ({ fondo: getComputedStyle(document.querySelector(".wallpaper")).backgroundImage, saludo: ["#hola", ".splash .sub", "#entrar", ".claude-ov"].map(s => getComputedStyle(document.querySelector(s)).visibility).join(), manifest: document.querySelector('link[rel="manifest"]').getAttribute("href") }));
        const carga = await ver(); await p.waitForTimeout(3000); const r = await ver(); const hola = await A.texto(p, "#hola");
        await p.click("#entrar"); await p.waitForTimeout(700); return { ...r, carga: carga.saludo, hola, dentro: await p.evaluate(() => document.getElementById("splash").hidden) }; } finally { await ctx.close(); } };
    const [app, web, pc] = await Promise.all([mirar(AND, true), mirar(AND, false), mirar(PC, true)]), si = "visible,visible,visible,visible";
    for (const x of [app, web]) { assert.ok(/fondo-movil\.jpg/.test(x.fondo)); assert.equal(x.carga, "hidden,hidden,hidden,hidden", "mientras carga, solo 1 BACH"); assert.equal(x.saludo, si); assert.ok(/¡Hola, Gonzalo! Buen/.test(x.hola)); assert.equal(x.manifest, "manifest.webmanifest"); assert.ok(x.dentro); }
    assert.ok(/\/fondo\.jpg/.test(pc.fondo)); assert.equal(pc.saludo, si); assert.equal(pc.carga, si); assert.equal(pc.manifest, "manifest-pc.webmanifest"); assert.ok(pc.dentro);
  },
  "arranque de Android: el conejo es el icono y el cuadro sale en la pantalla de carga, con el borde liso del mismo color": async (A, ctx) => {
    const m = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "../manifest.webmanifest"), "utf8"));
    // Chrome elige por tamaño entre los «maskable»: el mediano para el icono y el grande para la pantalla de carga
    const mk = m.icons.filter(i => i.purpose === "maskable"); assert.deepEqual(mk.map(i => i.sizes), ["432x432", "1024x1024"]); assert.equal(m.name, "1 BACH");
    const p = await A.pagina(ctx, { usuario: null, datos: {} });
    const r = await p.evaluate(async us => Promise.all(us.map(async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.drawImage(i, 0, 0); const n = i.width - 1; return { w: i.width, h: i.height, borde: [[0, 0], [n >> 1, 0], [0, n >> 1], [n, n >> 1], [n >> 1, n]].map(([a, b]) => "#" + [...x.getImageData(a, b, 1, 1).data].slice(0, 3).map(v => v.toString(16).padStart(2, "0")).join("")) }; })), mk.map(i => "/" + i.src));
    assert.deepEqual(r.map(x => [x.w, x.h]), [[432, 432], [1024, 1024]]); assert.ok(r[1].borde.every(c => c === m.background_color), r[1].borde.join());
  },
  "el icono pequeño de las notificaciones es una silueta con fondo transparente": async (A, ctx) => {
    const sw = require("fs").readFileSync(require("path").join(__dirname, "../sw.js"), "utf8"), f = sw.match(/badge: "\.\/([^"]+)"/)[1];
    const p = await A.pagina(ctx, { usuario: null, datos: {} });
    const r = await p.evaluate(async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement("canvas"); c.width = c.height = 96; const x = c.getContext("2d"); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, 96, 96).data; let n = 0; for (let j = 3; j < d.length; j += 4) if (d[j] < 20) n++; return n / 9216; }, "/" + f);
    assert.ok(r > .3 && r < .9, "transparente: " + r);
  },
};
