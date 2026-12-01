const assert = require("assert");
const { U, base } = require("./harness");

async function abrir(A, ctx, hash = "") {
  const p = await A.pagina(ctx, { usuario: U.gon, datos: base() });
  await p.goto(A.url + "/frases/" + hash); await p.waitForTimeout(1500);
  if (!hash) { await p.click("#go"); await p.waitForTimeout(300); }
  return p;
}

module.exports = {
  "frases: 30 frases con hueco y corrección": async (A, ctx) => {
    const p = await abrir(A, ctx);
    const r = await p.evaluate(() => [FRASES.length, FRASES.every(f => f.f.includes("___") && IDI[f.i]),
      corrigeFrase("It's raining cats and dogs", FRASES[1]), corrigeFrase("hit the hay", FRASES[15]), corrigeFrase("face the musik", FRASES[2]), corrigeFrase("hit the books", FRASES[2])]);
    assert.deepEqual(r, [30, true, 2, 2, 1, 0]);
  },

  "frases: siempre nuevas, falladas aparte y progreso a la nube": async (A, ctx) => {
    const p = await abrir(A, ctx);
    assert.equal(await p.evaluate(() => S.tipo), "esc");
    const r1 = await p.evaluate(() => R.qs.map(q => q.id));
    assert.equal(r1.length, 10);
    await p.fill("#fEsc input", "no sé"); await p.click("#fEsc .btn");
    assert.ok(/No\./.test(await A.texto(p, ".fb")));
    await p.click("[data-sig]");
    await p.evaluate(() => { document.querySelector("#fEsc input").value = R.qs[R.n].ok[0]; });
    await p.click("#fEsc .btn");
    assert.ok(/Correcto/.test(await A.texto(p, ".fb")));
    await p.waitForTimeout(1200);
    const a = (await A.datos(p)).progreso.u2.apps.ifrases;
    assert.ok(a && a.total === 30 && a.ok === 1, "progreso: " + JSON.stringify(a));
    await p.click("[data-modo=nuevas]"); await p.waitForTimeout(200);
    const r2 = await p.evaluate(() => R.qs.map(q => q.id));
    assert.ok(!r2.includes(r1[0]) && !r2.includes(r1[1]), "no repite las ya vistas");
    await p.click("[data-modo=falladas]"); await p.waitForTimeout(200);
    assert.deepEqual(await p.evaluate(() => R.qs.map(q => q.id)), [r1[0]], "solo la fallada");
  },

  "frases: con opciones y lista": async (A, ctx) => {
    let p = await abrir(A, ctx);
    await p.click("[data-tipo=opc]"); await p.waitForTimeout(200);
    assert.equal(await p.evaluate(() => document.querySelectorAll(".opts button").length), 4);
    p = await abrir(A, ctx, "#lista");
    assert.equal(await p.evaluate(() => document.querySelectorAll(".lista .row").length), 30);
  },
};
