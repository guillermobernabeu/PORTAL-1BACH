const assert = require("assert");
const { U, base } = require("./harness");

async function abrir(A, ctx, hash = "") {
  const p = await A.pagina(ctx, { usuario: U.gon, datos: base() });
  await p.goto(A.url + "/weather/" + hash); await p.waitForTimeout(1500);
  if (!hash) { await p.click("#go"); await p.waitForTimeout(300); }
  return p;
}

module.exports = {
  "weather: las 20 definiciones y corrección flexible": async (A, ctx) => {
    const p = await abrir(A, ctx);
    const r = await p.evaluate(() => {
      const g = n => WDEFS[n - 1];
      return [WDEFS.length, g(1).en, g(20).en,
        corrigeW("Acid rain", g(1)), corrigeW("heat wave", g(8)), corrigeW("dust storm", g(5)), corrigeW("the fog", g(6)),
        corrigeW("typhon", g(19)), corrigeW("atmosferic pressure", g(12)), corrigeW("hurricane", g(4)), corrigeW("", g(2))];
    });
    assert.deepEqual(r, [20, "acid rain", "wind", 2, 2, 2, 2, 1, 1, 0, 0]);
  },

  "weather: ronda con opciones y progreso a la nube": async (A, ctx) => {
    const p = await abrir(A, ctx);
    assert.ok(await A.hay(p, ".claude"), "marca Bernabéu");
    assert.ok(await A.hay(p, ".sw a[href='../idioms/']"), "enlace a idioms");
    assert.equal(await p.evaluate(() => S.tipo), "esc", "por defecto se escribe");
    await p.click("[data-tipo=opc]"); await p.waitForTimeout(200);
    assert.equal(await p.evaluate(() => R.qs.length), 10);
    assert.equal(await p.evaluate(() => document.querySelectorAll(".opts button").length), 4);
    await p.evaluate(() => { const q = R.qs[R.n]; document.querySelector(`[data-op="${R.opts.findIndex(o => o.id === q.w.id)}"]`).click(); });
    assert.ok(/Correcto/.test(await A.texto(p, ".fb")));
    await p.evaluate(() => { S.s.w01 = { def: { a: 2, f: 0, r: 2 } }; window.dispatchEvent(new Event("wdef-cambio")); });
    await p.waitForTimeout(1200);
    const a = (await A.datos(p)).progreso.u2.apps.wdef;
    assert.ok(a && a.total === 20 && a.ok >= 1, "progreso: " + JSON.stringify(a));
  },

  "weather: definición → palabra escrita y lista": async (A, ctx) => {
    let p = await abrir(A, ctx);
    assert.equal(await p.evaluate(() => R.qs.every(q => q.dir === "def")), true, "solo definición → palabra");
    await p.evaluate(() => { document.querySelector("#fEsc input").value = R.qs[R.n].w.en; });
    await p.click("#fEsc .btn");
    assert.ok(/Correcto/.test(await A.texto(p, ".fb")));
    p = await abrir(A, ctx, "#lista");
    assert.equal(await p.evaluate(() => document.querySelectorAll(".lista .row").length), 20);
  },
};
