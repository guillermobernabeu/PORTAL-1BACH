// Documentos de Mi panel: estrella premium/estándar, subir un PDF, fotos o apuntes interactivos y apuntes de compañeros.
const assert = require("assert"), fs = require("fs"), path = require("path"); const { U, base } = require("./harness");
const FOTO = path.join(__dirname, "fixtures", "apunte.jpg"), PDF = path.join(__dirname, "..", "mates", "tema4-trigonometria.pdf");
const HAYPDF = fs.existsSync(path.join(__dirname, "libs", "node_modules", "pdfjs-dist"));
const ficha = premium => ({ estado: "aceptado", nombre: "Gonzalo", foto: "", correo: "gon@x", t: 1, chat: false, ranking: true, premium });
const con = (premium, extra = {}) => ({ ...base(), accesos: { u2: ficha(premium) }, ...extra });
const servidor = (p, n, id, d) => p.evaluate(([n, id, d]) => window.__servidor(n, id, d), [n, id, d]);
const est = id => `[data-estrella="rec:${id}"]`;
const subir = async (A, p, archivos, titulo, premium) => { await p.click("[data-docsubir]"); await p.setInputFiles("#docForm [name=f]", archivos); await p.fill("#docForm [name=titulo]", titulo); await p.selectOption("#docForm [name=asig]", "mates");
  await p.click(`#docForm .dc-e label:has([value="${premium ? 1 : 0}"])`); await p.click("#docForm [type=submit]"); await p.waitForSelector("#adm", { state: "hidden", timeout: 8000 }); await p.waitForTimeout(300); };

module.exports = {
  "la estrella cambia un documento al momento, y se filtra": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: U.admin, datos: base() }); await A.abrir(p, "#mipanel"); await p.click('.adm-acc[href="#documentos"]'); await p.waitForTimeout(300);
    assert.equal(await p.locator(".dc-c").count(), 29); assert.equal(await p.getAttribute(est("p-mat-t4"), "aria-pressed"), "false");
    await p.click(est("p-mat-t4")); await p.waitForTimeout(300); assert.equal((await A.datos(p)).clase.cambios.recursos["p-mat-t4"].premium, true);
    assert.equal(await p.getAttribute(est("p-mat-t4"), "aria-pressed"), "true"); assert.ok(/solo en el portal/.test(await A.texto(p, `.dc-c:has(${est("p-mat-t4")})`)));
    await p.click('[data-docf="premium"]'); assert.equal(await p.locator(".dc-c").count(), 1);
    await p.click(est("p-mat-t4")); await p.waitForTimeout(300); assert.equal((await A.datos(p)).clase.cambios.recursos["p-mat-t4"].premium, false); assert.equal(await p.locator(".dc-c").count(), 0);
    const q = await A.pagina(ctx, { usuario: U.gon, datos: base() }); await A.abrir(q, "#documentos"); assert.ok(/solo para el administrador/.test(await A.texto(q, "#view"))); assert.ok(!(await A.hay(q, "[data-estrella]")));
  },
  "quien lo tiene abierto lo ve cerrarse y abrirse sin recargar": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: U.gon, datos: con(false) }); await p.goto(A.url + "/quimica/#tema1"); await p.waitForTimeout(1500); assert.ok(!(await A.hay(p, "#prem1b")));
    await servidor(p, "clase", "cambios", { recursos: { "p-fyq-ap-t1": { premium: true } } }); await p.waitForTimeout(300); assert.ok(/Solicita tu acceso al administrador/.test(await A.texto(p, "#prem1b")));
    await p.evaluate(() => { location.hash = "tema2"; }); await p.waitForTimeout(300); assert.ok(!(await A.hay(p, "#prem1b")), "el otro tema es estándar");
    await p.evaluate(() => { location.hash = "tema1-p3"; }); await p.waitForTimeout(300); assert.ok(await A.hay(p, "#prem1b"), "también al ir a una de sus páginas");
    await servidor(p, "accesos", "u2", { premium: true }); await p.waitForTimeout(300); assert.ok(!(await A.hay(p, "#prem1b")), "al hacerle premium se abre"); assert.ok(await A.hay(p, "#prem1bm"), "con marco dorado"); await p.evaluate(() => { location.hash = "tema2"; }); await p.waitForTimeout(300); assert.ok(!(await A.hay(p, "#prem1bm")), "el estándar, sin marco");
  },
  "subir fotos como premium: candado en el documento y en cada página": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: U.admin, datos: base() }); await A.abrir(p, "#documentos");
    await p.click("[data-docsubir]"); assert.equal(await p.evaluate(() => document.querySelector("#docForm").elements.premium.value), "", "hay que elegir"); await p.click("[data-admcerrar]");
    await subir(A, p, [FOTO, FOTO], "Límites", true); let d = await A.datos(p); const id = Object.keys(d.clase.cambios.recursos)[0], r = d.clase.cambios.recursos[id];
    assert.deepEqual([r.titulo, r.asig, r.premium, r.url], ["Límites", "mates", true, "apuntes/#" + id]); assert.deepEqual([d.compartidos[id].np, d.compartidos[id].premium, d.compartidos[id + "-p0"].premium, d.compartidos[id + "-p1"].premium], [2, true, true, true]);
    assert.ok(!/solo en el portal/.test(await A.texto(p, `.dc-c:has(${est(id)})`)));
    const q = await A.pagina(ctx, { usuario: U.gon, datos: { ...d, accesos: { u2: ficha(false) } } }); await q.goto(A.url + "/apuntes/#" + id); await q.waitForTimeout(1500); assert.ok(await A.hay(q, "#prem1b"));
    await servidor(q, "accesos", "u2", { premium: true }); await q.waitForTimeout(1800); assert.ok(!(await A.hay(q, "#prem1b"))); assert.equal(await q.evaluate(() => [...document.querySelectorAll("img[data-i]")].filter(i => i.naturalWidth > 0).length), 2, "se ven sus dos páginas");
    await p.evaluate(d => { localStorage.st = JSON.stringify(d); }, d); await A.abrir(p, "#documentos"); await p.click(est(id)); await p.waitForTimeout(400); d = await A.datos(p);
    assert.deepEqual([d.clase.cambios.recursos[id].premium, d.compartidos[id].premium, d.compartidos[id + "-p0"].premium, d.compartidos[id + "-p1"].premium], [false, false, false, false]);
  },
  "subir un PDF: una imagen legible por página": async (A, ctx) => {
    if (!HAYPDF) { console.log("     (sin pdfjs-dist en tests/libs: se omite)"); return; }
    const p = await A.pagina(ctx, { usuario: U.admin, datos: { ...base() } }); await A.abrir(p, "#documentos");
    await p.click("[data-docsubir]"); await p.setInputFiles("#docForm [name=f]", PDF); assert.ok(/trigonometria/.test(await p.inputValue("#docForm [name=titulo]")));
    await p.selectOption("#docForm [name=asig]", "mates"); await p.click('#docForm .dc-e label:has([value="1"])'); await p.click("#docForm [type=submit]");
    await p.waitForFunction(() => document.querySelector("#adm").hidden || /No se ha podido/.test(document.querySelector("#docEst").textContent), null, { timeout: 90000 });
    const x = await p.evaluate(() => document.querySelector("#docEst")?.textContent || "bien"); assert.equal(x, "bien");
  },
  "apuntes interactivos: se suben enteros, van cerrados, se abren aislados y recuerdan lo marcado": async (A, ctx) => {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Límites &amp; más</title></head><body><button id="b">0</button><p id="s"></p><script>const v=()=>{b.textContent=localStorage.getItem("n")||0};v();b.onclick=()=>{localStorage.setItem("n",+b.textContent+1);history.replaceState(null,"","#x");v()};try{s.textContent=parent.document.title}catch(e){s.textContent="aislado ñ"}</` + `script><!--${require("crypto").randomBytes(700000).toString("base64")}--></body></html>`;
    const archivo = { name: "mates_interactivos.html", mimeType: "text/html", buffer: Buffer.from(html) };
    const p = await A.pagina(ctx, { usuario: U.admin, datos: base() }); await A.abrir(p, "#documentos"); await p.click("[data-docsubir]"); await p.setInputFiles("#docForm [name=f]", archivo); await p.waitForTimeout(200);
    assert.equal(await p.inputValue("#docForm [name=titulo]"), "Límites & más"); await p.click("[data-admcerrar]"); await subir(A, p, [archivo], "Límites", true);
    const d = await A.datos(p), id = Object.keys(d.clase.cambios.recursos)[0], c = d.compartidos; assert.deepEqual([c[id].web, c[id].np, c[id].premium, c[id + "-p0"].premium, c[id + "-p1"].premium, d.clase.cambios.recursos[id].nota], [true, 2, true, true, true, "Apuntes interactivos"]); assert.ok(c[id + "-p0"].d.length <= 700000);
    const q = await A.pagina(ctx, { usuario: U.gon, datos: { ...d, accesos: { u2: ficha(false) } } }); await q.goto(A.url + "/apuntes/#" + id); await q.waitForTimeout(1500); assert.ok(await A.hay(q, "#prem1b"));
    await servidor(q, "accesos", "u2", { premium: true }); await q.waitForSelector("iframe", { timeout: 8000 }); const w = q.frameLocator("iframe");
    assert.equal(await w.locator("#s").textContent(), "aislado ñ"); await w.locator("#b").click(); await w.locator("#b").click(); assert.equal(await w.locator("#b").textContent(), "2");
    await q.waitForTimeout(200); assert.equal(await q.evaluate(id => localStorage.getItem("web1b_" + id), id), '{"n":"2"}');
    await servidor(q, "accesos", "u2", { premium: false }); await q.waitForTimeout(400); assert.ok(await A.hay(q, "#prem1b"), "si deja de ser premium, se cierra");
  },
  "un PDF que no se puede leer avisa y no deja nada a medias": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: U.admin, datos: base() }); await A.abrir(p, "#documentos"); await p.click("[data-docsubir]");
    await p.setInputFiles("#docForm [name=f]", { name: "roto.pdf", mimeType: "application/pdf", buffer: Buffer.from("nada") }); await p.selectOption("#docForm [name=asig]", "mates"); await p.click('#docForm .dc-e label:has([value="0"])'); await p.click("#docForm [type=submit]"); await p.waitForTimeout(1500);
    assert.ok(/no se puede leer el PDF/.test(await A.texto(p, "#docEst"))); const d = await A.datos(p); assert.equal(Object.keys(d.compartidos || {}).length, 0); assert.ok(!((d.clase || {}).cambios || {}).recursos); assert.ok(await p.isEnabled("#docForm [type=submit]"));
  },
  "apunte de un compañero: al hacerlo premium su texto y sus fotos salen de lo que lee la clase, y vuelve entero": async (A, ctx) => {
    const datos = { ...base(), apuntes: { a1: { autor: "u3", asig: "mates", titulo: "Derivadas", md: "# Texto secreto", estado: "aprobado", t: 1, aprobadoT: Date.now(), utiles: ["u2"], colaboradores: [] } }, "apuntes/a1/fotos": { 0: { d: "data:,foto0", i: 0 }, 1: { d: "data:,foto1", i: 1 } }, "apuntes/a1/mejoras": { m: { autor: "u2", md: "mejora secreta", estado: "pendiente", t: 1 } } };
    const p = await A.pagina(ctx, { usuario: U.admin, datos }); await A.abrir(p, "#documentos"); await p.click('[data-estrella="ap:a1"]'); await p.waitForTimeout(400); let d = await A.datos(p);
    assert.ok(!/secret|foto/.test(JSON.stringify([d.apuntes, d["apuntes/a1/fotos"], d["apuntes/a1/mejoras"]]))); assert.ok(Object.keys(d.compartidos).length === 3 && Object.values(d.compartidos).every(x => x.premium && x.asig === "mates"));
    await A.abrir(p, "#apunte-a1"); assert.ok(/Texto secreto/.test(await A.texto(p, "#apMd")));
    const q = await A.pagina(ctx, { usuario: U.gon, datos: { ...d, accesos: { u2: ficha(false) } } }); await A.abrir(q, "#apunte-a1"); const t = await A.texto(q, "#view"); assert.ok(/Solicita tu acceso al administrador/.test(t) && !/secreto/.test(t)); assert.ok(!(await A.hay(q, "[data-apfotos]")));
    await servidor(q, "accesos", "u2", { premium: true }); await q.waitForTimeout(500); assert.ok(/Texto secreto/.test(await A.texto(q, "#apMd")), "con permiso se lee");
    await p.evaluate(d => { localStorage.st = JSON.stringify(d); }, d); await A.abrir(p, "#documentos"); await p.click('[data-estrella="ap:a1"]'); await p.waitForTimeout(400); d = await A.datos(p);
    assert.equal(d.apuntes.a1.md, "# Texto secreto"); assert.equal(d["apuntes/a1/mejoras"].m.md, "mejora secreta"); assert.deepEqual([d.compartidos["apm-a1-p1"].premium, d.compartidos["apm-a1-p1"].d, d.apuntes.a1.nfc], [false, "data:,foto1", 2]);
    await p.click('[data-estrella="ap:a1"]'); await p.waitForTimeout(400); d = await A.datos(p); assert.deepEqual([d.apuntes.a1.md, d.compartidos["apm-a1"].np, d.compartidos["apm-a1-p1"].d, d.compartidos["apm-a1-p1"].premium], ["", 2, "data:,foto1", true], "se puede volver a cerrar");
  },
  "aprobar un apunte directamente como premium": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: U.admin, datos: { ...base(), apuntes: { a1: { autor: "u3", asig: "mates", titulo: "Derivadas", md: "secreto", estado: "pendiente", t: 1, utiles: [], colaboradores: [] } } } });
    await A.abrir(p, "#apunte-a1"); await p.click("[data-apaprobar][data-premium]"); await p.waitForTimeout(500); const d = await A.datos(p); assert.deepEqual([d.apuntes.a1.estado, d.apuntes.a1.premium, d.apuntes.a1.md, d.compartidos["apm-a1"].md], ["aprobado", true, "", "secreto"]);
  },
  "Mi panel separa lo que está en Clase de lo que no, y lo retirado vuelve entero": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: U.admin, datos: { ...base(), compartidos: { doc1: { titulo: "Resumen", asig: "fyq", paginas: [], np: 1, premium: false }, "doc1-p0": { d: "x", premium: false } }, clase: { cambios: { recursos: { doc1: { nuevo: true, titulo: "Resumen subido", asig: "fyq", tri: 1, tipo: "doc", url: "apuntes/#doc1", premium: false } } } } } });
    await A.abrir(p, "#mipanel-fyq", 2500); const si = ".mp-si", no = ".mp-no"; assert.ok(/Resumen subido/.test(await A.texto(p, si)), "lo publicado se ve sin la clave");
    const panel = () => p.evaluate(() => { MP.D = { fallos: [], vocab: [], pag: { a: { f: "x", k: "k" } }, examenes: [{ id: "gq", asig: "fyq", titulo: "Global de Química", fecha: "2026-12-01", paginas: ["a"] }], temas: [{ id: "q1", asig: "fyq", titulo: "Formulación inorgánica", tri: 1, apuntes: ["a"] }], recursos: [{ id: "rr", asig: "fyq", titulo: "Resumen privado", tipo: "doc", paginas: ["a"] }, { id: "otro", asig: "fyq", titulo: "Mismo juego", tipo: "app", url: "https://guillermobernabeu.github.io/PORTAL-1BACH/formulacion/" }] }; MP.estado = "listo"; render(); }); await panel();
    const enPanel = await p.evaluate(() => [...document.querySelectorAll(".mp-si .con-s b")].map(b => b.textContent).sort()); await p.evaluate(() => { location.hash = "fyq"; }); await p.waitForTimeout(300);
    assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll("#as-apps .app-i,#as-docs .app-i")].map(b => b.title).sort()), enPanel, "cuadra con Clase"); await p.evaluate(() => { location.hash = "mipanel-fyq"; }); await p.waitForTimeout(300);
    let t = await A.texto(p, no); assert.ok(/Resumen privado/.test(t) && /Apuntes: Formulación inorgánica/.test(t) && !/Global de Química|Mismo juego/.test(t), t); assert.ok(/Global de Química/.test(await A.texto(p, si)));
    const ret = async k => { await p.click(`[data-mpretirar="${k}"]`); await p.click(`[data-mpretirar="${k}"]`); await p.waitForTimeout(300); }; await ret("temas:q1"); await ret("recursos:doc1"); let d = await A.datos(p);
    assert.deepEqual([d.compartidos.doc1.premium, d.compartidos.doc1.retirado, d.compartidos["doc1-p0"].premium, d.clase.cambios.recursos.doc1.borrado], [true, true, true, true], "retirado: cerrado pero sin borrar");
    assert.ok(/Lo retiraste/.test(await A.texto(p, no))); await p.click('[data-mpvolver="temas:q1"]'); await p.waitForTimeout(300); assert.ok(/Formulación inorgánica/.test(await A.texto(p, si)));
    await A.abrir(p, "#mipanel"); await p.click(".adm-bar summary"); await p.click("[data-admpapelera]"); await p.click('[data-admrest="recursos:doc1"]'); await p.waitForTimeout(300); d = await A.datos(p);
    assert.deepEqual([d.compartidos.doc1.premium, d.compartidos.doc1.retirado, d.compartidos["doc1-p0"].premium, d.clase.cambios.recursos.doc1.borrado], [false, false, false, false]);
  },
};
