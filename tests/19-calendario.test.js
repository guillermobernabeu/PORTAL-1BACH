const assert = require("assert");
const { U, base } = require("./harness");

// un día del mes que viene dentro del curso, para que las pruebas no dependan de la fecha de hoy
const FIJA = "2027-01-15T10:00:00";
const abrirEn = async (A, ctx, usuario, datos, ruta) => { const p = await A.pagina(ctx, { usuario, datos }); await p.clock.setFixedTime(new Date(FIJA)); await A.abrir(p, ruta, 1200); return p; };
const pon = async (p, dia, { tipo, titulo, asig, texto }) => {
  await p.click(`[data-cadia="${dia}"]`, { position: { x: 12, y: 12 } }); if (await p.isVisible("[data-canew]")) await p.click("[data-canew]");
  if (tipo) await p.check(`#caForm [name=tipo][value=${tipo}]`, { force: true });
  await p.fill("#caForm [name=titulo]", titulo); if (asig) await p.selectOption("#caForm [name=asig]", asig); if (texto) await p.fill("#caForm [name=texto]", texto);
  await p.click("#caForm [type=submit]"); await p.waitForTimeout(400);
};

module.exports = {
  "Mi panel: tocar una fecha añade, cambia, mueve y elimina (con deshacer), sin necesitar la clave": async (A, ctx) => {
    const p = await abrirEn(A, ctx, U.admin, base(), "#mipanel");
    assert.ok(await A.hay(p, "#mpClaveF"), "la clave sigue sin poner"); assert.ok(await A.hay(p, ".ca"), "y el calendario ya está");
    await pon(p, "2027-01-20", { titulo: "Control de derivadas", asig: "mates", texto: "Temas 4 y 5" });
    let ex = (await A.datos(p)).clase.cambios.examenes; const id = Object.keys(ex)[0];
    assert.deepEqual([ex[id].titulo, ex[id].asig, ex[id].fecha, ex[id].alcance, ex[id].nuevo], ["Control de derivadas", "mates", "2027-01-20", "Temas 4 y 5", true]);
    // el día ya tiene algo: se abre su lista, y desde ahí se cambia de fecha
    await p.click('[data-cadia="2027-01-20"]', { position: { x: 12, y: 12 } }); await p.click(".ca-l .ca-it");
    await p.fill("#caForm [name=titulo]", "Examen de derivadas"); await p.fill("#caForm [name=fecha]", "2027-02-03"); await p.click("#caForm [type=submit]"); await p.waitForTimeout(400);
    assert.ok(/Febrero/.test(await A.texto(p, "#caTit")), "el calendario va al mes nuevo");
    assert.ok(/Examen de derivadas/.test(await A.texto(p, '[data-cadia="2027-02-03"]')));
    // eliminar y deshacer
    await p.click('[data-cadia="2027-02-03"]', { position: { x: 12, y: 12 } }); await p.click(".ca-l [data-cadel]"); await p.waitForTimeout(300);
    assert.equal((await A.datos(p)).clase.cambios.examenes[id].borrado, true); assert.ok(!/derivadas/.test(await A.texto(p, ".ca")));
    await p.click("[data-cadeshacer]"); await p.waitForTimeout(300);
    assert.equal((await A.datos(p)).clase.cambios.examenes[id].borrado, false); assert.ok(/derivadas/.test(await A.texto(p, ".ca")));
  },
  "un examen necesita asignatura; una entrega o una excursión pueden ser de toda la clase y no cuentan como examen": async (A, ctx) => {
    const p = await abrirEn(A, ctx, U.admin, base(), "#mipanel");
    await p.click('[data-cadia="2027-01-21"]'); await p.fill("#caForm [name=titulo]", "Sin asignatura"); await p.click("#caForm [type=submit]"); await p.waitForTimeout(200);
    assert.ok(await p.isVisible("#caForm") && /asignatura/.test(await A.texto(p, "#toast"))); await p.keyboard.press("Escape"); assert.ok(!(await p.isVisible("#caForm")));
    await pon(p, "2027-01-21", { tipo: "otro", titulo: "Excursión al museo", texto: "Salida a las 9:00" });
    await pon(p, "2027-01-21", { tipo: "entrega", titulo: "Comentario de texto", asig: "lengua" });
    const ev = Object.values((await A.datos(p)).clase.cambios.eventos); assert.deepEqual(ev.map(e => [e.tipo, e.asig]).sort(), [["entrega", "lengua"], ["otro", ""]]);
    // eliminar una entrega la quita de «eventos»
    await p.click('[data-cadia="2027-01-21"]', { position: { x: 12, y: 12 } }); await p.click('.ca-l li:has-text("Comentario") [data-cadel]'); await p.waitForTimeout(300);
    const d = await A.datos(p); assert.equal(Object.values(d.clase.cambios.eventos).find(e => e.tipo === "entrega").borrado, true); assert.ok(!d.clase.cambios.examenes);
    // lo que ve un compañero
    const q = await abrirEn(A, ctx, U.gon, d, "");
    assert.equal(await q.evaluate(() => S.examenes.filter(e => /museo/.test(e.titulo)).length), 0);
    assert.ok(/Excursión al museo/.test(await A.texto(q, ".leyenda")) && !/Comentario/.test(await A.texto(q, "#view")));
    await q.evaluate(() => document.querySelector('#mscroll [data-dia="2027-01-21"]').click()); await q.waitForTimeout(200);
    assert.ok(/Excursión al museo.*Salida a las 9:00/.test(await A.texto(q, "#adm"))); assert.ok(!(await A.hay(q, "#adm [data-cadel], #adm [data-caed], #adm [data-canew]")));
  },
  "el calendario de Clase es solo de lectura, también para el administrador": async (A, ctx) => {
    const d = base(); d.clase = { cambios: { examenes: { t1: { nuevo: true, titulo: "Prueba de mates", asig: "mates", fecha: "2027-01-19", temas: [] } } } };
    const p = await abrirEn(A, ctx, U.admin, d, "");
    assert.ok(!(await A.hay(p, ".ca")) && !(await A.hay(p, ".agenda [data-admedit], .agenda [data-admdel]")));
    await p.evaluate(() => document.querySelector('#mscroll [data-dia="2027-01-19"]').click()); await p.waitForTimeout(300);
    assert.ok(await p.isVisible("#ficha")); assert.ok(!(await A.hay(p, "#ficha [data-admedit]")));
  },
  "móvil: el calendario de Mi panel cabe y tocar un día con cosas abre el día": async (A, ctx) => {
    await ctx.close(); ctx = await A.contexto({ movil: true });
    const d = base(); d.clase = { cambios: { examenes: { t1: { nuevo: true, titulo: "Prueba de mates", asig: "mates", fecha: "2027-01-19", temas: [] } } } };
    const p = await abrirEn(A, ctx, U.admin, d, "#mipanel");
    const w = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); assert.ok(w[0] <= w[1] + 1, w.join(" > "));
    await p.click('[data-cadia="2027-01-19"] .ca-e'); assert.ok(await A.hay(p, "#adm .ca-l"));
    await ctx.close();
  },
};
