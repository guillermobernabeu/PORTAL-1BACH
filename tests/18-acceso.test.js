// Solicitudes de acceso, permisos por persona y documentos premium.
// Lo que impiden las reglas de Firestore se prueba aparte, con el emulador: tests/reglas/reglas.mjs
const assert = require("assert"); const { U, base } = require("./harness");
const LUC = { uid: "u9", displayName: "Lucía Martín", email: "lucia@x", photoURL: "" };
const ficha = (x = {}) => ({ estado: "aceptado", nombre: "Lucía Martín", foto: "", correo: "lucia@x", t: 1, chat: false, ranking: true, premium: false, ...x });
const con = (f, extra = {}) => { const d = base(); d.accesos = { u9: f }; d.usuarios.u9 = { nombreGoogle: "Lucía Martín", visto: Date.now() }; d.chat = { m1: { uid: "u2", texto: "mensaje secreto", t: 5 } }; return Object.assign(d, extra); };
const servidor = (p, n, id, d) => p.evaluate(([n, id, d]) => window.__servidor(n, id, d), [n, id, d]);
const PREM = { clase: { cambios: { recursos: { "p-form": { premium: true }, "p-verbos": { premium: true } } } } };

module.exports = {
  "alguien nuevo pide acceso solo, ve «en proceso de revisión» y no se carga nada": async (A, ctx) => {
    A.worker.peticiones.length = 0; const p = await A.pagina(ctx, { usuario: LUC, datos: con(undefined, { accesos: {}, usuarios: base().usuarios }) });
    await p.goto(A.url + "/"); await p.waitForTimeout(1200);
    assert.ok(/Tu solicitud está en proceso de revisión/.test(await A.texto(p, "#acceso1b")));
    const d = await A.datos(p); assert.equal(d.accesos.u9.estado, "pendiente"); assert.ok(!("chat" in d.accesos.u9)); assert.ok(!d.usuarios.u9);
    assert.deepEqual(A.worker.peticiones.filter(x => x.url.endsWith("/push")).map(x => x.cuerpo.tipo), ["solicitud"]);
    assert.equal(await p.evaluate(() => (S.chat || []).length + Object.keys(S.amigos || {}).length), 0);
    await p.goto(A.url + "/verbos/"); await p.waitForTimeout(4800);
    assert.ok(await A.hay(p, "#acceso1b")); assert.equal(await p.evaluate(() => document.documentElement.style.visibility), "hidden", "tampoco por el enlace directo");
    assert.equal(A.worker.peticiones.filter(x => x.url.endsWith("/push")).length, 1, "volver no manda otro aviso");
  },
  "aceptar y denegar se ven al momento": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: LUC, datos: con(ficha({ estado: "pendiente" })) }); await p.goto(A.url + "/"); await p.waitForTimeout(900);
    await servidor(p, "accesos", "u9", { estado: "denegado" }); assert.ok(/no se ha aceptado/.test(await A.texto(p, "#acceso1b h1")));
    await servidor(p, "accesos", "u9", ficha({ premium: true })); const t = await A.texto(p, "#acceso1b");
    assert.ok(/Ya puedes entrar, Lucía/.test(t) && /Eres un usuario premium/.test(t) && /Chat: sin acceso/.test(t), t);
    await p.click("[data-aentrar]"); await p.waitForTimeout(1200); assert.ok(!(await A.hay(p, "#acceso1b"))); assert.equal(await p.evaluate(() => S.uid), "u9");
    await servidor(p, "accesos", "u9", { estado: "denegado" }); await p.waitForTimeout(1500); assert.ok(/no se ha aceptado/.test(await A.texto(p, "#acceso1b h1")), "quitar el acceso echa a quien está dentro");
  },
  "sin permiso de chat no hay ni un mensaje; lo puede pedir y se abre solo al dárselo": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: LUC, datos: con(ficha()) }); await A.abrir(p, "#chat");
    assert.ok(/No tienes acceso a los chats/.test(await A.texto(p, "#view"))); assert.ok(!(await A.hay(p, "#chatform"))); assert.equal(await p.evaluate(() => (S.chat || []).length), 0);
    for (const r of ["privados", "privado-u2"]) { await p.evaluate(r => { location.hash = r; }, r); await p.waitForTimeout(300); assert.ok(/No tienes acceso a los chats/.test(await A.texto(p, "#view")), r); }
    await p.click("[data-pidechat]"); await p.waitForTimeout(300); const f = (await A.datos(p)).accesos.u9; assert.ok(f.pideChat > 1); assert.equal(f.chat, false); assert.ok(/Ya se lo has pedido/.test(await A.texto(p, "#view")));
    await p.evaluate(() => { location.hash = "chat"; }); await servidor(p, "accesos", "u9", { chat: true }); await p.waitForTimeout(1200); await p.evaluate(() => document.getElementById("entrar")?.click()); await p.waitForTimeout(500);
    assert.ok(/mensaje secreto/.test(await A.texto(p, "#view")));
    await servidor(p, "accesos", "u9", { chat: false }); await p.waitForTimeout(1500); assert.ok(!(await p.content()).includes("mensaje secreto"), "al quitarlo desaparece todo");
  },
  "premium: cerrado con su aviso en el icono y en el enlace directo; con permiso se abre": async (A, ctx) => {
    let p = await A.pagina(ctx, { usuario: LUC, datos: con(ficha(), PREM) }); await A.abrir(p, "#ingles");
    await p.click('[data-app="p-verbos"]'); assert.ok(/No eres usuario premium.*no tienes acceso/.test(await A.texto(p, "#adm"))); assert.ok(await p.evaluate(() => document.querySelector("#ficha").hidden));
    await p.goto(A.url + "/verbos/"); await p.waitForTimeout(1500); assert.ok(/No eres usuario premium/.test(await A.texto(p, "#prem1b")));
    await p.close(); p = await A.pagina(ctx, { usuario: LUC, datos: con(ficha({ premium: true }), PREM) }); await A.abrir(p, "#ingles");
    await p.click('[data-app="p-verbos"]'); assert.ok(/Eres un usuario premium: tienes acceso a todo tipo de documentos/.test(await A.texto(p, "#ficha")));
    await p.goto(A.url + "/verbos/"); await p.waitForTimeout(1200); assert.ok(!(await A.hay(p, "#prem1b")));
  },
  "quien ya estaba sigue dentro, con chat y sin premium": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: U.gon, datos: con(ficha()) }); await A.abrir(p, "#chat");
    assert.ok(/mensaje secreto/.test(await A.texto(p, "#view"))); assert.equal(await p.evaluate(() => acceso1b.puede("premium")), false); assert.ok(!((await A.datos(p)).accesos.u2));
  },
  "administrador: aviso, ficha con permisos, aceptar, cambiar y quitar": async (A, ctx) => {
    const datos = con({ estado: "pendiente", nombre: "Lucía Martín", foto: "", correo: "lucia@x", t: Date.now() }); delete datos.usuarios.u9;
    const p = await A.pagina(ctx, { usuario: U.admin, datos }); await A.abrir(p, "");
    assert.ok(/Lucía Martín quiere entrar/.test(await A.texto(p, "#accAviso"))); await p.click("#accAviso"); await p.waitForTimeout(400);
    const sw = k => p.evaluate(k => document.querySelector(`[data-acficha] [name="${k}"]`).checked, k); assert.deepEqual([await sw("chat"), await sw("ranking"), await sw("premium")], [false, true, false]);
    await p.click('[data-acficha] label:has([name="premium"])'); await servidor(p, "accesos", "otro", { estado: "pendiente", nombre: "Otro", t: 1 }); await p.waitForTimeout(200); assert.equal(await sw("premium") || await p.evaluate(() => S.accBor.u9.premium), true, "no se pierde lo marcado si llega otra solicitud");
    await p.click('[data-acsi="u9"]'); await p.waitForTimeout(500); let d = await A.datos(p);
    assert.deepEqual([d.accesos.u9.estado, d.accesos.u9.chat, d.accesos.u9.ranking, d.accesos.u9.premium], ["aceptado", false, true, true]); assert.equal(d.usuarios.u9.sinRanking, false);
    await p.click('[data-acabrir="u9"]'); await p.click('#accForm label:has([name="ranking"])'); await p.click('#accForm label:has([name="chat"])'); await p.click('#accForm [type=submit]'); await p.waitForTimeout(400);
    d = await A.datos(p); assert.equal(d.accesos.u9.chat, true); assert.equal(d.accesos.u9.premium, true); assert.equal(d.usuarios.u9.sinRanking, true);
    // a quien ya estaba también se le puede quitar algo
    await p.click('[data-acabrir="u2"]'); await p.click('#accForm label:has([name="chat"])'); await p.click('#accForm [type=submit]'); await p.waitForTimeout(400); d = await A.datos(p); assert.equal(d.accesos.u2.chat, false); assert.equal(d.accesos.u2.estado, "aceptado");
    await p.click('[data-acabrir="u9"]'); await p.click('#accForm [data-acno]'); await p.click('#accForm [data-acno]'); await p.waitForTimeout(400); d = await A.datos(p); assert.deepEqual([d.accesos.u9.estado, d.accesos.u9.chat, d.accesos.u9.premium], ["denegado", false, false]);
  },
  "administrador: marcar un material como premium": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: U.admin, datos: { ...base(), compartidos: { doc1: { titulo: "x", paginas: [] } }, clase: { cambios: { recursos: { doc1: { nuevo: true, titulo: "Resumen secreto", asig: "bio", tri: 1, tema: "", tipo: "doc", url: "apuntes/#doc1" } } } } } });
    await A.abrir(p, "#bio"); await p.evaluate(() => admForm("recursos", "doc1")); await p.check('#admForm [name="premium"]'); await p.click("#admForm [type=submit]"); await p.waitForTimeout(400);
    const d = await A.datos(p); assert.equal(d.clase.cambios.recursos.doc1.premium, true); assert.equal(d.compartidos.doc1.premium, true, "también en el documento de Firebase");
  },
};
