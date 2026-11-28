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
    assert.equal(s.dom + s.ctrl, 1); assert.equal(s.total, 58);
    await p.goto(A.url + "/geologia/#cortes"); await p.waitForTimeout(1200);
    assert.ok(await p.isVisible("#v-cortes"), "el enlace #cortes abre los cortes");
    assert.equal(await p.locator(".pick").count(), 6);
    await p.goto(A.url + "/geologia/#discontinuidades"); await p.waitForTimeout(1200);
    assert.ok(await p.isVisible("#v-disc"), "el enlace #discontinuidades abre el juego de discontinuidades");
    await p.click('[data-dm="todas"]'); await p.waitForTimeout(200);
    assert.equal(await p.locator("#dgame .fig svg").count(), 1);
    await p.fill("#dresp", "disconformidad entre 1 y 2"); await p.keyboard.press("Enter"); await p.waitForTimeout(150);
    assert.ok(await p.isVisible("#dfb"), "se corrige con Enter");
    await p.goto(A.url + "/geologia/#anexo"); await p.waitForTimeout(1200);
    assert.ok(await p.isVisible("#v-anexo"), "el enlace #anexo abre la tabla");
    assert.equal(await p.locator(".ft tbody tr").count(), 12);
    assert.deepEqual(errores, []);
  },
  "geología: modo escribir el periodo (sin opciones), con tildes y erratas": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: U.gon, datos: base() });
    await p.goto(A.url + "/geologia/"); await p.waitForTimeout(1500);
    await p.click('[data-r="escribir"]'); await p.click('[data-m="todas"]'); await p.waitForTimeout(200);
    assert.equal(await p.locator(".per").count(), 0, "no hay botones de periodos");
    await p.fill("#resp", "ordovisico, silurico"); await p.keyboard.press("Enter"); await p.waitForTimeout(150);
    assert.match(await p.textContent("#solesc"), /Ordovícico y Silúrico/);
    await p.keyboard.press("Enter"); await p.waitForTimeout(150);
    await p.fill("#resp", "patata"); await p.keyboard.press("Enter"); await p.waitForTimeout(150);
    assert.match(await p.textContent("#fb"), /No reconozco/);
  },
};
