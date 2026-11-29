const assert = require("assert");
const { U, base } = require("./harness");

module.exports = {
  "lengua: minijuegos con teoría, Enter, tópicos escritos y repaso de fallos": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: U.gon, datos: base() });
    const errores = []; p.on("pageerror", e => errores.push(String(e)));
    await p.goto(A.url + "/lengua/"); await p.waitForTimeout(1500);
    assert.equal(await p.locator("#games button").count(), 6, "hay 6 juegos");
    await p.click('button[data-g="se"]'); await p.waitForTimeout(100);
    await p.keyboard.press("1"); await p.waitForTimeout(100);
    assert.ok(await p.isVisible("#fb.show"), "se corrige con el teclado");
    await p.keyboard.press("Enter"); await p.waitForTimeout(100);
    const s = await p.evaluate(() => window.lenguaStats());
    assert.equal(s.total, 170);
    await p.click('button[data-g="top"]'); await p.waitForTimeout(100);
    assert.ok(await p.isVisible("#defi"), "en tópicos se escribe");
    await p.click("#tT"); await p.waitForTimeout(100);
    assert.ok((await p.textContent("#main")).includes("Vita flumen"), "pestaña de teoría");
    assert.deepEqual(errores, []);
  },
};
