const assert = require("assert");
const { U, base } = require("./harness");
async function abrir(A, ctx, ruta) { const p = await A.pagina(ctx, { usuario: U.gon, datos: base() }); await p.goto(A.url + ruta); await p.waitForTimeout(1500); return p; }
module.exports = {
  "formulación: el motor nombra y corrige todo su universo": async (A, ctx) => {
    const p = await abrir(A, ctx, "/formulacion/");
    const r = await p.evaluate(() => { const F = FQ; let mal = 0; for (const c of F.L) { if (F.corrigeF(c, c.f).v !== 2) mal++; for (const k in c.n) if (F.corrigeN(c, c.n[k], k).v !== 2) mal++; }
      const e = (f, t) => { const c = F.porF.get(f), x = /[a-z]{4}/.test(t) ? F.corrigeN(c, t) : F.corrigeF(c, t); return x.v || x.err[0]; };
      return [F.L.length > 8000, mal, e("Pb(CO3)2", "Pb2(CO3)4"), e("Ca(OH)2", "CaOH2"), e("Fe2O3", "óxido de hierro"), e("H2SO4", "ácido sulfuroso"), e("H3PO4", "ácido metafosfórico"), e("Zn(HCO3)2", "carbonato de cinc"), e("Na2O2", "NaO"), e("PtO3", "tetraóxido de platino"), e("H2S2O7", "ácido sulfúrico"), e("SCl4", "Cl4S"), e("Pt(PO3)2", "ortofosfito de platino (VI)"), e("K2SO4", "sulfato potasio")]; });
    assert.deepEqual(r.slice(0, 13), [true, 0, "simplificar", "parentesis", "valencia", "sufijo", "metaorto", "hacidos", "simplificar", "prefijo", "di", "orden", 2]);
  },
  "formulación: fallar repite la pregunta, sube el peso del error y guarda el progreso": async (A, ctx) => {
    const p = await abrir(A, ctx, "/formulacion/"); await p.click("#go");
    await p.click("[data-niv=oxisal]"); await p.click("[data-ir=nf]");
    const id = await p.evaluate(() => R.q.c.id);
    await p.fill("#fRes input", "H2O2"); await p.click("#fRes .btn");
    assert.ok(await A.hay(p, ".fb.ko")); assert.ok(await A.hay(p, ".como[open] .pasos"));
    let vuelve = false;
    for (let i = 0; i < 6 && !vuelve; i++) { await p.click("[data-sig]"); vuelve = await p.evaluate(x => R.q.c.id === x && R.q.rep, id); await p.evaluate(() => { document.querySelector("#fRes input").value = R.q.d === "nf" ? R.q.c.f : principal(R.q.c); }); await p.click("#fRes .btn"); assert.ok(await A.hay(p, ".fb.ok")); }
    assert.ok(vuelve, "la fallada vuelve a salir");
    assert.ok(await p.evaluate(() => Object.values(S.e).some(x => x.n === 1)));
    await p.waitForTimeout(900); const a = (await A.datos(p)).progreso.u2.apps.form; assert.ok(a && a.ok > 0 && a.total === 180, JSON.stringify(a));
  },
  "formulación: el algoritmo saca más lo que se falla": async (A, ctx) => {
    const p = await abrir(A, ctx, "/formulacion/");
    const r = await p.evaluate(() => { TIPOS.forEach(t => DIRS.forEach(d => Object.assign(cel(t.id, d), t.id === "diac" ? { a: 1, f: 6 } : { a: 8, f: 0 }))); const X = { cfg: { tipos: TIPOS.map(t => t.id), dir: "mix", orden: "mez", foco: null }, n: 0, nuevas: 0, rec: [], cola: [] }; let n = 0; for (let i = 0; i < 200; i++) if (siguiente(X).c.t === "diac") n++; return n; });
    assert.ok(r > 40, "diácidos: " + r + " de 200");
  },
  "formulación: examen con nota y análisis de fallos": async (A, ctx) => {
    const p = await abrir(A, ctx, "/formulacion/#examen"); await p.click("[data-exini]");
    assert.equal(await p.evaluate(() => document.querySelectorAll("[data-ex]").length), 20);
    await p.evaluate(() => document.querySelectorAll("[data-ex]").forEach((i, k) => { const q = EX.qs[k]; if (k % 4) i.value = q.d === "nf" ? q.c.f : principal(q.c); }));
    await p.click("[data-entrega]"); if (await A.hay(p, "[data-entrega]")) await p.click("[data-entrega]");
    assert.equal(await A.texto(p, ".nota-r"), "7,5");
    await p.click("[data-tab=fallos]"); assert.ok(/Sin contestar/.test(await A.texto(p, "#main")));
  },
  "apuntes de química: se ven, se buscan y no pone otra marca": async (A, ctx) => {
    const p = await abrir(A, ctx, "/quimica/#tema2");
    assert.equal(await p.evaluate(() => document.querySelectorAll(".pg").length), 27);
    await p.fill("#q", "anhidrido"); assert.ok(await p.evaluate(() => document.querySelectorAll("#res button").length) > 3);
    await p.click("#res button"); await p.waitForTimeout(300); assert.ok(await A.hay(p, ".pg.hit"));
    for (const x of ["organica", "disoluciones", "isomeria"]) { await p.goto(A.url + "/quimica/" + x + ".html"); await p.waitForTimeout(700); assert.ok(!/claude/i.test(await A.texto(p, "body")), x); }
  },
  "apuntes de química: lo buscado sale en amarillo en la lista y en las páginas, y las flechas llevan al inicio y al final": async (A, ctx) => {
    const p = await abrir(A, ctx, "/quimica/#manual");
    await p.fill("#q", "ácido sulfúrico"); const r = await p.evaluate(() => [...document.querySelectorAll("#res button")].map(b => [...b.querySelectorAll("mark")].map(m => m.textContent.toLowerCase())));
    assert.ok(r.length > 3 && r.every(m => m.length && m.every(x => ["ácido", "acido", "sulfúrico", "sulfurico", "ácido sulfúrico", "acido sulfurico"].includes(x))), JSON.stringify(r.slice(0, 5)));
    const enMarca = () => p.evaluate(() => [...document.querySelectorAll(".pg i")].length); assert.ok(await enMarca() >= 4);
    assert.ok(r[0].some(x => x === "ácido sulfúrico"), "primero, la frase seguida: " + r[0]);
    await p.fill("#q", "estibina"); assert.equal(await enMarca(), 1);
    await p.click("#res button[data-ir^=manual]"); await p.waitForTimeout(300);
    assert.ok(await p.evaluate(() => { const b = document.querySelector(".pg i").getBoundingClientRect(); return b.top > 0 && b.bottom < innerHeight; }), "la palabra queda a la vista");
    for (const d of ["inorganica", "tema1", "tema2", "tema3"]) { await p.goto(A.url + "/quimica/#" + d); await p.fill("#q", "de"); assert.ok(await enMarca() > 20, d); }
    await p.fill("#q", ""); assert.equal(await enMarca(), 0);
    await p.click("#alFinal"); await p.waitForTimeout(200); assert.ok(await p.evaluate(() => innerHeight + scrollY >= document.documentElement.scrollHeight - 2));
    await p.click("#alInicio"); await p.waitForTimeout(200); assert.equal(await p.evaluate(() => scrollY), 0);
  },
  "manual de formulación: están los apartados pedidos y no los quitados": async (A, ctx) => {
    const p = await abrir(A, ctx, "/quimica/#manual");
    const t = await p.evaluate(() => P.filter(x => x.d === "manual").map(x => x.x).join(" "));
    for (const x of ["Hidruros volátiles", "Haluros de hidrógeno", "Óxidos ácidos (anhídridos)", "5 Ácidos oxoácidos", "HMnO4 permangánico", "Zigzag"]) assert.ok(t.includes(x), x);
    for (const x of ["Aniones que más salen", "Errores que no hay que repetir", "Anhídridos (óxidos ácidos)"]) assert.ok(!t.includes(x), x);
  },
};
