const assert = require("assert");
const { U, base, enDias } = require("./harness");
const CLAVE = process.env.MIPANEL_CLAVE || "";

module.exports = {
  "el administrador ve sus pestañas y, en Mi panel, su barra; un alumno no, y no puede escribir en clase/*": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: U.admin, datos: base() });
    await A.abrir(p);
    assert.equal(await p.locator(".admtabs a").count(), 2, "solo Mi panel y Clase"); assert.ok(!(await A.hay(p, ".adm-bar")), "en Clase no molesta");
    await A.abrir(p, "#mipanel"); assert.ok(await A.hay(p, ".adm-bar"));
    assert.ok(!(await A.hay(p, ".adm-1b")), "ya no hay interruptor jugador/administrador");
    const q = await A.pagina(ctx, { usuario: U.gon, datos: base() });
    await A.abrir(q);
    assert.ok(!(await A.hay(q, ".adm-bar")) && !(await A.hay(q, ".admtabs")) && !(await A.hay(q, "[data-admedit]")));
    const err = await q.evaluate(() => window.guardarCambio("examenes", "zz", { titulo: "hack", nuevo: true }).then(() => "ok", e => e.code));
    assert.equal(err, "permission-denied", "las reglas impiden que un alumno edite la clase");
  },
  "añadir, editar, mover y borrar un examen desde la barra": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: U.admin, datos: base() });
    await A.abrir(p, "#mipanel"); await p.click(".adm-bar summary");
    await p.click("[data-admnew='examenes']"); await p.waitForTimeout(300);
    await p.fill("#admForm [name=titulo]", "Control de prueba"); await p.selectOption("#admForm [name=asig]", "mates"); await p.fill("#admForm [name=fecha]", enDias(4));
    await p.click("#admForm button[type=submit]"); await p.waitForTimeout(600);
    let d = await A.datos(p); const id = Object.keys(d.clase.cambios.examenes)[0];
    assert.equal(d.clase.cambios.examenes[id].titulo, "Control de prueba");
    await A.abrir(p); assert.ok(/Examen en 4 días/.test(await A.texto(p, '.tile[data-a="mates"]')));
    await A.abrir(p, "#mates");
    await A.mantener(p, ".hero h2, .hero .eyebrow");
    await p.click(`[data-admedit="examenes:${id}"]`); await p.waitForTimeout(300);
    await p.fill("#admForm [name=titulo]", "Control editado"); await p.click("#admForm button[type=submit]"); await p.waitForTimeout(600);
    assert.ok(/Control editado/.test(await A.texto(p, "#view")));
    await A.mantener(p, ".hero h2, .hero .eyebrow");
    await p.click(`[data-admdel="examenes:${id}"]`); await p.waitForTimeout(200);
    await p.click("[data-admok]"); await p.waitForTimeout(600);
    d = await A.datos(p); assert.equal(d.clase.cambios.examenes[id].borrado, true);
    assert.ok(!/Control editado/.test(await A.texto(p, ".exams")));
  },
  "editar y borrar solo salen al mantener pulsado, y no se abre la app al soltar": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: U.admin, datos: base() });
    await A.abrir(p, "#ingles");
    const vis = () => p.evaluate(() => [...document.querySelectorAll(".admx")].filter(x => x.offsetParent).length);
    assert.ok(await A.hay(p, ".admx")); assert.equal(await vis(), 0, "de entrada no se ve ninguno");
    await p.click('[data-app="p-idioms"]'); await p.waitForTimeout(200);
    assert.ok(await p.isVisible("#ficha"), "un toque normal abre la app"); assert.equal(await vis(), 0);
    await p.click("#fcerrar"); await p.waitForTimeout(300);
    await A.mantener(p, '[data-app="p-idioms"]');
    assert.equal(await vis(), 1, "solo los del elemento pulsado"); assert.ok(!(await p.isVisible("#ficha")), "no se abre al soltar");
    await p.evaluate(() => render()); assert.equal(await vis(), 1, "siguen al repintarse la página");
    await p.click(".subj-head h2"); assert.equal(await vis(), 0, "se van al tocar en otro sitio");
    const q = await A.pagina(ctx, { usuario: U.gon, datos: base() });
    await A.abrir(q, "#ingles"); await A.mantener(q, '[data-app="p-idioms"]');
    assert.ok(!(await A.hay(q, ".admx")), "un alumno no los tiene");
  },
  "expulsar, readmitir y quitar el chat desde el perfil": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: U.admin, datos: base() });
    await A.abrir(p, "#companeros");
    assert.ok(/Gonzalo/.test(await A.texto(p, ".co-l")));
    await p.evaluate(() => document.querySelector('.co-it[data-perfil="u2"]').click()); await p.waitForTimeout(300);
    await p.click("[data-expulsar=u2]"); await p.waitForTimeout(300);
    await p.fill("#banForm textarea", "Fuera por insultar"); await p.click("#banForm button[type=submit]"); await p.waitForTimeout(500);
    let d = await A.datos(p); assert.equal(d.accesos.u2.estado, "expulsado"); assert.equal(d.accesos.u2.motivo, "Fuera por insultar"); assert.equal(d.usuarios.u2.baneado, true);
    await A.abrir(p, "#mipanel"); await p.click(".adm-bar summary"); await p.click("[data-admexpulsados]"); await p.waitForTimeout(300);
    assert.equal(await p.evaluate(() => location.hash), "#solicitudes");
    await A.abrir(p, "#companeros"); assert.ok(/Expulsado/.test(await A.texto(p, '.co-it[data-perfil="u2"]')));
    await p.click('.co-it[data-perfil="u2"]'); await p.click("[data-readmitir=u2]"); await p.waitForTimeout(300); await p.click("#accForm [type=submit]"); await p.waitForTimeout(500);
    d = await A.datos(p); assert.ok(d.accesos.u2.estado === "aceptado" && d.usuarios.u2.baneado === false);
    await A.abrir(p, "#companeros");
    await p.evaluate(() => document.querySelector('.co-it[data-perfil="u3"]').click()); await p.waitForTimeout(300);
    assert.ok(!(await A.hay(p, "[data-bloquear]")), "un solo sitio para los permisos");
    await p.click("#pfm [data-acabrir=u3]"); await p.waitForTimeout(500); await p.click('#accForm label:has([name="chat"])'); await p.click("#accForm [type=submit]"); await p.waitForTimeout(500);
    d = await A.datos(p); assert.equal(d.accesos.u3.chat, false); assert.equal(d.accesos.u3.estado, "aceptado");
    assert.ok(/Sin chat/.test(await A.texto(p, '.co-it[data-perfil="u3"]')), "se ve en la lista sin recargar");
  },
  "los bloqueos y expulsiones de antes pasan solos a los permisos nuevos": async (A, ctx) => {
    const datos = base(); datos.bloqueos = { u2: { chat: true, motivo: "Por spam", t: 1 }, u3: { privados: true, t: 1 } };
    datos.usuarios.u7 = { nombreGoogle: "Vieja Expulsada", baneado: true, visto: 1 }; datos.baneos = { u7: { motivo: "Por insultar", t: 1 } }; datos.usuarios.u2.sinRanking = true;
    datos.chat = { m1: { uid: "u3", texto: "mensaje secreto", t: 5 } };
    const p = await A.pagina(ctx, { usuario: U.admin, datos }); await A.abrir(p, "#companeros", 2500);
    let d = await A.datos(p); const f = d.accesos.u2, e = d.accesos.u7;
    assert.deepEqual([f.estado, f.chat, f.ranking, f.premium, (d.bloqueos || {}).u2], ["aceptado", false, false, false, undefined], "se queda sin chat y con lo demás como estaba");
    assert.deepEqual([e.estado, e.motivo, d.baneos.u7, d.usuarios.u7.baneado], ["expulsado", "Por insultar", undefined, true]);
    assert.equal(d.bloqueos.u3.privados, true, "el de solo privados sigue valiendo"); assert.ok(!d.accesos.u3);
    assert.ok(/Sin chat/.test(await A.texto(p, '.co-it[data-perfil="u2"]')) && /Sin privados/.test(await A.texto(p, '.co-it[data-perfil="u3"]')));
    // y desde la ficha se cambia de verdad: al guardar, el bloqueo antiguo desaparece
    await p.click('.co-it[data-perfil="u3"]'); await p.click("#pfm [data-acabrir=u3]"); await p.waitForTimeout(500); assert.ok(/bloqueo antiguo solo de mensajes privados/.test(await A.texto(p, "#accForm")));
    await p.click("#accForm [type=submit]"); await p.waitForTimeout(400); d = await A.datos(p); assert.ok(!d.bloqueos.u3 && d.accesos.u3.chat === true);
    // la persona bloqueada, con los datos ya pasados
    const g = await A.pagina(ctx, { usuario: U.gon, datos: d }); await A.abrir(g, "#chat"); assert.ok(!(await g.content()).includes("mensaje secreto") && !(await A.hay(g, "#chatform")) && !(await A.hay(g, '[data-go="chat"]')));
  },
  "Compañeros está dentro de Clase y solo lo ve el administrador": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: U.admin, datos: base() }); await A.abrir(p);
    await p.click('.amis a[href="#companeros"]'); await p.waitForTimeout(300);
    assert.ok(/Gonzalo/.test(await A.texto(p, ".co-l"))); assert.ok(/Clase/.test(await A.texto(p, '.admtabs [aria-current="true"]')));
    await p.click(".back"); await p.waitForTimeout(300); assert.ok(await A.hay(p, ".tiles"), "vuelve a Clase");
    const q = await A.pagina(ctx, { usuario: U.gon, datos: base() }); await A.abrir(q); assert.ok(!(await A.hay(q, '[href="#companeros"]')));
  },
  "Mi panel sin la clave: Accesos funciona y Administrador es una línea que se despliega al pinchar": async (A, ctx) => {
    const datos = base(); datos.accesos = { u9: { estado: "pendiente", nombre: "Lucía Martín", correo: "lucia@x", t: Date.now() } };
    const p = await A.pagina(ctx, { usuario: U.admin, datos }); await A.abrir(p, "#mipanel", 2500);
    assert.ok(await A.hay(p, "#mpClaveF"), "sin clave puesta"); assert.ok(/1 por revisar/.test(await A.texto(p, ".adm-acc"))); assert.ok(/1/.test(await A.texto(p, ".admtabs .badge")));
    assert.ok(!(await p.isVisible("[data-admnew]"))); assert.ok((await p.locator(".adm-bar").boundingBox()).height < 50, "una sola línea");
    await p.click(".adm-bar summary"); assert.ok(await p.isVisible("[data-admnew='temas']"));
    await p.evaluate(() => render()); assert.ok(await p.isVisible("[data-admnew='temas']"), "sigue abierta al repintarse");
    await p.click(".adm-bar summary"); assert.ok(!(await p.isVisible("[data-admnew='temas']")));
    await p.evaluate(() => window.__servidor("accesos", "u8", { estado: "pendiente", nombre: "Otro", t: 1 })); await p.waitForTimeout(300);
    assert.ok(/2 por revisar/.test(await A.texto(p, ".adm-acc"))); assert.ok(!(await A.hay(p, "#accAviso")), "el aviso flotante sobra aquí");
    await p.click(".adm-acc"); await p.waitForTimeout(300); assert.ok(/Mi panel/.test(await A.texto(p, '.admtabs [aria-current="true"]')));
    await p.click('[data-acsi="u9"]'); await p.waitForTimeout(500); assert.equal((await A.datos(p)).accesos.u9.estado, "aceptado");
    await p.click(".back"); await p.waitForTimeout(300); assert.ok(await A.hay(p, ".adm-acc"), "vuelve a Mi panel");
  },
  "Mi panel: pide la clave, rechaza una mala y (con clave) muestra asignaturas y publica": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: U.admin, datos: base() });
    await A.abrir(p, "#mipanel", 2500);
    assert.ok(await A.hay(p, "#mpClaveF"), "pide la clave");
    await p.fill("#mpClaveF input", "mala"); await p.click("#mpClaveF button"); await p.waitForTimeout(1000);
    assert.ok(/no es correcta/.test(await A.texto(p, ".mp-err")));
    if (!CLAVE) { console.log("     (sin MIPANEL_CLAVE: se omite la parte con datos)"); return; }
    await p.fill("#mpClaveF input", CLAVE); await p.click("#mpClaveF button"); await p.waitForTimeout(2000);
    assert.ok(/Asignaturas/.test(await A.texto(p, "#view")) && await A.hay(p, '.mp-tiles .tile[data-a="fyq"]'));
    const d = await A.datos(p); assert.ok(d.adminpriv && d.adminpriv.clave.k === CLAVE, "la clave se guarda en la cuenta");
    await A.abrir(p, "#mipanel-fyq", 2000);
    assert.ok(!/Word formation|Vocabulary.*en \d+ días/.test(await A.texto(p, "#view")));
    const pub = await p.evaluate(() => document.querySelector("[data-mppub^='recursos:']")?.dataset.mppub);
    assert.ok(pub, "hay algo que publicar");
    await p.click(`[data-mppub="${pub}"]`); await p.waitForTimeout(300); if (await A.hay(p, "#mpPubF .dc-e")) await p.click('#mpPubF .dc-e label:has([value="0"])'); await p.click("#mpPubF button[type=submit]"); await p.waitForTimeout(800);
    const d2 = await A.datos(p); const id = pub.split(":")[1];
    assert.ok(d2.clase.cambios.recursos[id] && d2.clase.cambios.recursos[id].nuevo, "publicado en la clase");
    const q = await A.pagina(ctx, { usuario: U.gon, datos: d2 });
    await A.abrir(q);
    assert.ok(/Novedades de la clase/.test(await A.texto(q, "#view")), "el compañero ve la novedad");
    assert.ok(!(await A.hay(q, ".admtabs")));
    await A.abrir(q, "#mipanel");
    assert.ok(/solo para el administrador/.test(await A.texto(q, "#view")));
  },
};
