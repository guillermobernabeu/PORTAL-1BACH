// Solicitudes de acceso, permisos por persona y documentos premium.
// Lo que impiden las reglas de Firestore se prueba aparte, con el emulador: tests/reglas/reglas.mjs
const assert = require("assert"); const { U, base } = require("./harness");
const LUC = { uid: "u9", displayName: "Lucía Martín", email: "lucia@x", photoURL: "" };
const ficha = (x = {}) => ({ estado: "aceptado", nombre: "Lucía Martín", foto: "", correo: "lucia@x", t: 1, chat: false, ranking: true, premium: false, ...x });
const con = (f, extra = {}) => { const d = base(); d.accesos = { u9: f }; d.usuarios.u9 = { nombreGoogle: "Lucía Martín", visto: Date.now() }; d.chat = { m1: { uid: "u2", texto: "mensaje secreto", t: 5 } }; return Object.assign(d, extra); };
const servidor = (p, n, id, d) => p.evaluate(([n, id, d]) => window.__servidor(n, id, d), [n, id, d]);
const PREM = { clase: { cambios: { recursos: { "p-form": { premium: true }, "p-verbos": { premium: true } } } } };

module.exports = {
  "alguien nuevo pide acceso solo, ve «estás siendo procesado» y no se carga nada": async (A, ctx) => {
    A.worker.peticiones.length = 0; const p = await A.pagina(ctx, { usuario: LUC, datos: con(undefined, { accesos: {}, usuarios: base().usuarios }) });
    await p.goto(A.url + "/"); await p.waitForTimeout(1200);
    assert.ok(/Estás siendo procesado.*El administrador está procesando tu solicitud. En cuanto la acepte, esta pantalla cambiará sola y podrás entrar/s.test(await A.texto(p, "#acceso1b")));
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
    assert.ok(/Has sido aceptado, Lucía/.test(t) && /Ahora puedes acceder al contenido del proyecto/.test(t) && /Eres un usuario premium/.test(t), t); assert.ok(!/chat|ranking|asignatura/i.test(t), "no se le dice qué permisos tiene: " + t);
    await p.click("[data-aentrar]"); await p.waitForTimeout(1200); assert.ok(!(await A.hay(p, "#acceso1b"))); assert.equal(await p.evaluate(() => S.uid), "u9");
    await servidor(p, "accesos", "u9", { estado: "denegado" }); await p.waitForTimeout(1500); assert.ok(/no se ha aceptado/.test(await A.texto(p, "#acceso1b h1")), "quitar el acceso echa a quien está dentro");
  },
  "sin permiso de chat no hay ni un mensaje ni un aviso; se abre solo al dárselo": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: LUC, datos: con(ficha()) });
    for (const r of ["#chat", "#privados", "#privado-u2"]) { await A.abrir(p, r); assert.ok(await A.hay(p, ".tiles"), r + " lleva al inicio"); assert.ok(!(await A.hay(p, "#chatform")) && !/no tienes acceso/i.test(await A.texto(p, "#view")), r); assert.equal(await p.evaluate(() => (S.chat || []).length), 0); }
    await p.evaluate(() => { location.hash = "chat"; }); await servidor(p, "accesos", "u9", { chat: true }); await p.waitForTimeout(1200); await p.evaluate(() => document.getElementById("entrar")?.click()); await p.waitForTimeout(500);
    assert.ok(/mensaje secreto/.test(await A.texto(p, "#view")));
    await servidor(p, "accesos", "u9", { chat: false }); await p.waitForTimeout(1500); assert.ok(!(await p.content()).includes("mensaje secreto"), "al quitarlo desaparece todo");
  },
  "expulsar: sale al momento, puede volver a pedir acceso y no entra hasta que le aceptan": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: LUC, datos: con(ficha({ chat: true })) }); await A.abrir(p, "#chat"); assert.ok(/mensaje secreto/.test(await A.texto(p, "#view")));
    await servidor(p, "accesos", "u9", { estado: "expulsado", motivo: "Por <b>insultar</b>", chat: false }); await p.waitForTimeout(1500);
    const t = await A.texto(p, "#acceso1b"); assert.ok(/Has sido expulsado/.test(t) && /Por <b>insultar<\/b>/.test(t), t); assert.ok(!(await p.content()).includes("mensaje secreto"));
    A.worker.peticiones.length = 0; await p.click("[data-aotra]"); await p.waitForTimeout(400); assert.ok(/Estás siendo procesado/.test(await A.texto(p, "#acceso1b h1"))); assert.equal((await A.datos(p)).accesos.u9.estado, "pendiente");
    assert.deepEqual(A.worker.peticiones.filter(x => x.url.endsWith("/push")).map(x => x.cuerpo.tipo), ["solicitud"], "vuelve a avisar al administrador");
    await p.reload(); await p.waitForTimeout(1200); assert.ok(/Estás siendo procesado/.test(await A.texto(p, "#acceso1b h1"))); assert.equal(await p.evaluate(() => S.uid || null), null);
    await servidor(p, "accesos", "u9", ficha()); const a = await A.texto(p, "#acceso1b"); assert.ok(/Has sido aceptado/.test(a) && /Accedes como usuario estándar/.test(a), a);
  },
  "ranking y asignaturas quitados: no aparecen y no se avisa de nada": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: LUC, datos: con(ficha({ ranking: false, asigNo: ["ingles", "bio"] })) }); await A.abrir(p, "");
    assert.ok(!(await A.hay(p, '[data-go="amigos"]')) && !(await A.hay(p, '[data-go="chat"]')) && !(await A.hay(p, '.tile[data-go="ingles"]')) && (await A.hay(p, '.tile[data-go="fyq"]')));
    assert.ok(/Usuario estándar/.test(await A.texto(p, ".yo"))); assert.equal(await p.evaluate(() => S.recursos.concat(S.temas, S.examenes).filter(x => ["ingles", "bio"].includes(x.asig)).length), 0);
    for (const r of ["ingles", "amigos", "chat"]) { await p.evaluate(r => { location.hash = r; }, r); await p.waitForTimeout(250); const t = await A.texto(p, "#view"); assert.ok(await A.hay(p, ".tiles"), r); assert.ok(!/no tienes acceso|permiso|bloquead/i.test(t), r); }
    await p.evaluate(() => { location.hash = "perfil"; }); await p.waitForTimeout(300); const t = await A.texto(p, "#view"); assert.ok(/Accedes como usuario estándar/.test(t) && !/ranking/i.test(t), t);
    await p.goto(A.url + "/verbos/").catch(() => {}); await p.waitForTimeout(1500); assert.equal(new URL(p.url()).pathname, "/", "el enlace directo de una asignatura quitada lleva al inicio");
    await p.goto(A.url + "/formulacion/"); await p.waitForTimeout(1500); assert.equal(new URL(p.url()).pathname, "/formulacion/"); assert.ok(await p.evaluate(() => { const e = document.getElementById("latRk"); return !e || e.hidden; }));
    await servidor(p, "accesos", "u9", { asigNo: [] }); await p.waitForTimeout(1200); await p.goto(A.url + "/verbos/"); await p.waitForTimeout(1200); assert.equal(new URL(p.url()).pathname, "/verbos/");
  },
  "premium: cerrado con su aviso en el icono y en el enlace directo; con permiso se abre": async (A, ctx) => {
    let p = await A.pagina(ctx, { usuario: LUC, datos: con(ficha(), PREM) }); await A.abrir(p, "#ingles");
    await p.click('[data-app="p-verbos"]'); assert.ok(/Documento premium.*Solicita tu acceso al administrador/s.test(await A.texto(p, "#adm"))); assert.ok(await p.evaluate(() => document.querySelector("#ficha").hidden));
    await p.goto(A.url + "/verbos/"); await p.waitForTimeout(1500); assert.ok(/Documento premium/.test(await A.texto(p, "#prem1b")));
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
// asignaturas, expulsar y volver a aceptar
    await p.click('[data-acabrir="u9"]'); await p.click("#accForm .ac-as summary"); await p.click('#accForm label:has([name="as-bio"])'); assert.ok(/8 de 9/.test(await A.texto(p, "#accForm .ac-as em"))); await p.click('#accForm [type=submit]'); await p.waitForTimeout(400); assert.deepEqual((await A.datos(p)).accesos.u9.asigNo, ["bio"]);
    await p.click('[data-acabrir="u9"]'); await p.click("#accForm [data-expulsar]"); await p.fill("#banForm textarea", "Fuera"); await p.click("#banForm [type=submit]"); await p.waitForTimeout(400); d = await A.datos(p);
    assert.deepEqual([d.accesos.u9.estado, d.accesos.u9.motivo, d.accesos.u9.chat, d.accesos.u9.premium, d.usuarios.u9.baneado], ["expulsado", "Fuera", false, false, true]);
    await servidor(p, "accesos", "u9", { estado: "pendiente", t: Date.now() }); await p.waitForTimeout(300); assert.ok(/Ya le expulsaste antes/.test(await A.texto(p, '[data-acficha="u9"]')));
    await p.click('[data-acsi="u9"]'); await p.waitForTimeout(400); d = await A.datos(p); assert.deepEqual([d.accesos.u9.estado, d.usuarios.u9.baneado], ["aceptado", false]);
  },
  "administrador: marcar un material como premium": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: U.admin, datos: { ...base(), compartidos: { doc1: { titulo: "x", paginas: [] } }, clase: { cambios: { recursos: { doc1: { nuevo: true, titulo: "Resumen secreto", asig: "bio", tri: 1, tema: "", tipo: "doc", url: "apuntes/#doc1" } } } } } });
    await A.abrir(p, "#bio"); await p.evaluate(() => admForm("recursos", "doc1")); await p.click('#admForm .dc-e label:has([value="1"])'); await p.click("#admForm [type=submit]"); await p.waitForTimeout(400);
    const d = await A.datos(p); assert.equal(d.clase.cambios.recursos.doc1.premium, true); assert.equal(d.compartidos.doc1.premium, true, "también en el documento de Firebase");
  },
};
