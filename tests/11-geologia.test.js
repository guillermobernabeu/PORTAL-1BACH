const assert = require("assert");
const { U, base } = require("./harness");

module.exports = {
  "geología: juego de fósiles guía, cortes y anexo dentro del portal": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: U.gon, datos: base() });
    const errores = []; p.on("pageerror", e => errores.push(String(e)));
    await p.goto(A.url + "/geologia/"); await p.waitForTimeout(1500);
    assert.ok(await p.isVisible("#v-juego"), "se ve el juego");
    await p.click('[data-m="todas"]'); await p.waitForTimeout(200);
    await p.click('[data-v="Pérmico"]'); await p.keyboard.press("Enter"); await p.waitForTimeout(150);
    assert.ok(await p.isVisible("#fb"), "se corrige con Enter");
    const s = await p.evaluate(() => window.fosilesStats());
    assert.equal(s.dom + s.ctrl, 1); assert.equal(s.total, 51);
    await p.goto(A.url + "/geologia/#cortes"); await p.waitForTimeout(1200);
    assert.ok(await p.isVisible("#v-cortes"), "el enlace #cortes abre los cortes");
    assert.equal(await p.locator(".pick").count(), 6);
    await p.goto(A.url + "/geologia/#anexo"); await p.waitForTimeout(1200);
    assert.ok(await p.isVisible("#v-anexo"), "el enlace #anexo abre la tabla");
    assert.equal(await p.locator(".ft tbody tr").count(), 12);
    assert.deepEqual(errores, []);
  },
};
