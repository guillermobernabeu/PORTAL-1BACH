const assert = require("assert");
const { U, base, enDias } = require("./harness");
const app = () => { const d = base(); d.clase = { cambios: { examenes: {
  q1: { nuevo: true, titulo: "Prueba de química", asig: "fyq", fecha: enDias(6), temas: [] },
  m1: { nuevo: true, titulo: "Prueba de mates", asig: "mates", fecha: enDias(3), temas: [] },
  h1: { nuevo: true, titulo: "Global de Griego", asig: "global", fecha: enDias(4), temas: [] } } } }; return d; };
module.exports = {
  "cada asignatura solo enseña sus exámenes, próximos y realizados": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: U.gon, datos: app() });
    await A.abrir(p, "#fyq");
    const t = await A.texto(p, "#view");
    assert.ok(/Prueba de química/.test(t) && /Global de Química/.test(t), "salen los suyos");
    assert.ok(!/mates|Griego|Historia|Latín|Dibujo/i.test(t), "no sale ninguno de otra asignatura");
    const mal = await p.evaluate(() => ASIG.flatMap(a => { const d = document.createElement("div"); d.innerHTML = renderAsig(a.id);
      const ids = [...d.querySelectorAll("[data-exid]")].map(x => S.examenes.find(e => e.id === x.dataset.exid)).concat([...d.querySelectorAll("[data-app]")].map(x => S.recursos.find(r => r.id === x.dataset.app)));
      return ids.filter(x => x.asig !== a.id).map(x => a.id + ":" + x.id); }));
    assert.deepEqual(mal, []);
  },
  "las apps salen como iconos, con presentación y botón de entrar": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: U.gon, datos: base() });
    await A.abrir(p, "#ingles");
    assert.ok(await p.evaluate(() => document.querySelectorAll("#as-apps .app-i .ico").length) >= 14, "rejilla de iconos");
    await p.click('#as-apps [data-app="p-idioms"]');
    const t = await A.texto(p, "#ficha");
    assert.ok(/Para qué sirve/i.test(t) && /20 idioms/.test(t), t);
    await p.click("#ficha .btn-empezar"); await p.waitForTimeout(800);
    assert.ok(p.url().includes("/idioms/"), p.url());
  },
  "una app añadida por el administrador recibe icono sola": async (A, ctx) => {
    const d = base(); d.clase = { cambios: { recursos: { z1: { nuevo: true, titulo: "Juego de tabla periódica", tipo: "app", asig: "fyq", tri: 2, url: "https://example.com/x" }, z2: { nuevo: true, titulo: "Formulación", asig: "fyq", tri: 2, icono: "⚗️", para: "Practicar <b>nombres</b>", url: "https://example.com/y" } } } };
    const p = await A.pagina(ctx, { usuario: U.gon, datos: d });
    await A.abrir(p, "#fyq");
    assert.equal(await A.texto(p, '[data-app="z1"] .ico'), "JD");
    await p.click('[data-app="z2"]');
    assert.ok((await A.texto(p, "#ficha")).includes("Practicar <b>nombres</b>"), "el texto va escapado");
    await p.keyboard.press("Escape"); await p.waitForTimeout(300);
    assert.ok(await p.evaluate(() => document.querySelector("#ficha").hidden), "Escape cierra");
  },
  "la portada no enseña apps: solo salen en la página de su asignatura": async (A, ctx) => {
    let p = await A.pagina(ctx, { usuario: U.gon, datos: base() });
    await A.abrir(p); assert.equal(await p.evaluate(() => document.querySelectorAll("#view .app-i, #view .dock").length), 0);
    await A.abrir(p, "#fyq");
    const r = await p.evaluate(() => ["#as-apps", "#as-docs"].map(s => [document.querySelector(s + " h2").textContent, document.querySelectorAll(s + " [data-app]").length]));
    assert.deepEqual(r, [["Practicar", 4], ["Apuntes", 5]]);
    await p.close(); p = await A.pagina(ctx, { usuario: null, datos: base() }); await A.abrir(p, "#fyq");
    assert.equal(await p.evaluate(() => document.querySelectorAll("[data-app]").length), 0, "sin cuenta no se ve");
  },
  "el calendario se abre en los meses de hoy": async (A, ctx) => {
    const p = await A.pagina(ctx, { usuario: U.gon, datos: base() });
    await A.abrir(p, "", 1500);
    assert.equal(await p.evaluate(() => calPar), await p.evaluate(() => parActual()));
    await p.evaluate(() => render()); await p.waitForTimeout(400); await p.evaluate(() => render()); await p.waitForTimeout(400);
    assert.equal(await p.evaluate(() => Math.round($("#mscroll").scrollTop / $("#mscroll").clientHeight)), await p.evaluate(() => parActual()));
  },
};
