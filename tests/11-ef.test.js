const assert = require("assert");
const { U, base } = require("./harness");
module.exports = {
  "educación física: test sin examen modelo, acierto guarda progreso y simulacro con netas": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: U.gon, datos: base() });
    await p.goto(A.url + "/ef/test.html"); await p.waitForTimeout(1500);
    await p.click("[data-tab=R]"); assert.ok(/Qué músculo hace cada movimiento/.test(await A.texto(p, "#app"))); await p.click("[data-tab=N]");
    assert.ok(!(await A.hay(p, "[data-tab=M]")) && !/modelo/i.test(await p.evaluate(() => document.body.innerText)), "sin examen modelo");
    await p.evaluate(() => { const b = [...document.querySelectorAll("[data-op]")]; b[0].click(); }); await p.click("[data-corr]");
    assert.ok(await p.evaluate(() => !document.querySelector(".teo-box[open]")), "cerrada"); await p.click(".teo-box summary");
    assert.ok(await p.evaluate(() => document.querySelector(".teo-box[open] section.rc") !== null), "teoría debajo de la pregunta");
    await p.waitForTimeout(1200);
    const d = await A.datos(p);
    assert.ok(d.progreso.u2.apps.ef && d.progreso.u2.apps.ef.total === 146, JSON.stringify(d.progreso.u2.apps));
    await p.click("[data-tab=S]");
    for (let i = 0; i < 20; i++) { await p.click("[data-op='1']"); await p.click("[data-corr]"); }
    assert.ok(/netas de 20/.test(await A.texto(p, ".fin")));
  },
};
