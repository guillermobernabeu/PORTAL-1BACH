// Genera las páginas del manual de formulación: quimica/p/manual-XX.webp, su texto en quimica/paginas.json
// y la posición de cada palabra en quimica/cajas.json (para resaltar lo que se busca).
// Uso: node tools/manual/generar.js   (hace falta Playwright, la fuente Inter y "npm i sharp")
const fs = require("fs"), path = require("path"), sharp = require("sharp"), { chromium } = require("playwright");
const Q = path.resolve(__dirname, "../../quimica"), { html } = require("./contenido.js?v=1798402863");
const CSS = `
*{box-sizing:border-box}body{margin:0;font:14px/1.6 Inter,sans-serif;color:#1d2430;background:#fff;font-feature-settings:"calt","kern"}
.pag{position:relative;width:794px;height:1123px;padding:72px 57px 0;overflow:hidden;background:#fff}.cab{position:absolute;left:57px;right:57px;top:31px;display:flex;justify-content:space-between;align-items:center;color:#6f7885;font-size:14.5px}.cab b{font-size:13.5px;color:#b8142d;border:1.5px solid #b8142d;border-radius:99px;padding:1px 11px}.num{position:absolute;left:0;right:0;bottom:22px;text-align:center;color:#6f7885}
.cuerpo{height:984px;display:flow-root}.cuerpo>*{margin:0 0 11px}.cuerpo>:first-child{margin-top:0!important}
h5{margin:14px 0 4px;font-size:13px;letter-spacing:.12em;color:#1f6f8b}h1{margin:0;font-size:37px;line-height:1.2;letter-spacing:-.02em}.porta p{margin:6px 0 0;font-size:15px;color:#4b5563}
.ind{display:grid;grid-template-columns:1fr 1fr;border:solid #1f6f8b;border-width:2px 0;padding:10px 0 12px;font-size:13.5px;line-height:1.68}.ind>div>div{padding-left:10px}.parte{background:#1f6f8b;color:#fff;font-weight:700;letter-spacing:.1em;font-size:14.5px;padding:9px 15px;border-radius:5px;margin-top:16px!important}
h2{font-size:22px;line-height:1.25;color:#1f6f8b;border-bottom:1.5px solid #1f6f8b;padding-bottom:7px;margin-top:22px!important}h2 i,h3 i{font-style:normal;color:#1f6f8b;margin-right:12px}h2 i{margin-right:20px}h3{font-size:16.5px;line-height:1.3;margin-top:17px!important;margin-bottom:7px!important}
.nw{white-space:nowrap}sub,sup{font-size:.72em;line-height:0}.pie{color:#4b5563;font-size:12.8px}
table{width:100%;border-collapse:collapse;font-size:13.2px;line-height:1.45;table-layout:fixed}table:not([style*=a]):not(:has(col)){table-layout:auto}th{background:#1f6f8b;color:#fff;text-align:left;padding:6px 8px;font-weight:600}td{padding:5.5px 8px;border-bottom:1px solid #dfe5ea;vertical-align:top}tbody tr:nth-child(even) td{background:#f6f8fa}.cen td,.cen th{text-align:center}
.tit th{background:#fff;color:#1f6f8b;font-size:15px;font-weight:700;padding:0 0 6px}
.dos{display:grid;grid-template-columns:3fr 5fr;gap:18px;align-items:start}.dos.igual{grid-template-columns:1fr 1fr}.caja{background:#f6f8fa;border-radius:5px;padding:8px 13px;line-height:1.85}.caja.az{background:#e8f1f5;text-align:center}
.nota{background:#e8f1f5;border-left:4px solid #1f6f8b;border-radius:7px;padding:9px 15px 10px}.nota>span{display:inline-block;background:#1f6f8b;color:#fff;font-size:10.5px;font-weight:700;letter-spacing:.09em;border-radius:99px;padding:1px 11px;margin-bottom:4px}.nota.ojo{background:#fdf6e3;border-color:#b07d12}.nota.ojo>span{background:#a8740b}
.tp{display:grid;grid-template-columns:repeat(18,1fr);border:solid #cfd6dd;border-width:1px 0}.tp em{font:10px/18px Inter;color:#6f7885;text-align:center}.tp div{border:1px solid #c5ced6;margin:0 -1px -1px 0;min-height:43px;text-align:center;padding-top:4px;line-height:1.15}.tp b{display:block;font-size:12.5px}.tp small{display:block;font-size:8.2px;letter-spacing:-.02em}.tp .nm{background:#e1eef5}.tp .h{background:#e9e6fa}
.elec{display:grid;grid-template-columns:auto auto 1fr;grid-template-rows:auto auto;column-gap:10px;justify-content:center;width:560px;margin:0 auto 11px!important}.ejey{display:flex;align-items:center;gap:4px;padding-top:18px}.ejey span{writing-mode:vertical-rl;transform:rotate(180deg);font-size:11.5px;color:#6f7885}.elec svg path,.flecha svg path{fill:none;stroke:#8a3416;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.rej{display:grid;grid-template-columns:18px repeat(5,62px);grid-template-rows:18px repeat(4,43px);gap:3px}.rej em{font:10.5px/1 Inter;color:#6f7885;place-self:center}.rej>div{border-radius:5px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.15}.rej b{font-size:16px}.rej small{font-size:10px}.rej .ox,.rej .met{border:1px dashed #b9c1c9;color:#8a929c}.rej .met b,.rej .ox b{font-size:13.5px;font-weight:600}
.ejex{grid-column:2;display:flex;flex-direction:column;align-items:center;font-size:11.5px;color:#6f7885;padding:6px 0 0 18px;line-height:1.3}.esc{grid-area:1/3;align-self:center;display:flex;flex-direction:column-reverse;align-items:center;gap:5px;font-size:11.5px;color:#6f7885;padding-top:18px}.esc i{width:14px;height:110px;border-radius:99px;transform:none}
.trans{display:flex;align-items:center;justify-content:center;gap:6px}.trans .pal{border:1.5px solid #8b97a3;background:#eef1f4;border-radius:8px;font-weight:700;font-size:15px;padding:9px 12px}.trans .pal.ac{border-color:#1f6f8b;background:#1f6f8b;color:#fff}.aba path{fill:none;stroke:#1f6f8b;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.trans .suf{display:grid;grid-template-rows:repeat(4,32px);align-items:center;font-size:14px;width:74px}.flecha{position:relative;text-align:center;color:#8a3416;font-weight:600;line-height:1.3;margin:0 10px}.flecha svg{display:block}.flecha span{position:absolute;left:0;right:0;bottom:24px}
.oxo th:not(:first-child),.oxo td:not(:first-child){text-align:center;padding:5px 2px}.oxo th{font-size:14px;line-height:1.25}.oxo td{line-height:1.3;vertical-align:middle;height:46px}.oxo td:not(:first-child){border-left:1px solid #e6ebef}.oxo td:first-child{white-space:nowrap}.oxo em{display:block;font-style:normal;font-size:17px;font-weight:700;color:#1f6f8b}.oxo small{font-size:10.5px;color:#4a5563}.oxo th:nth-last-child(-n+2){background:#a86a12}.oxo td:nth-last-child(-n+2){background:#fdf6e3!important}
.fichas{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:10px!important}.fichas>div{border:1px solid #dfe5ea;border-radius:7px;padding:10px 8px 8px;text-align:center;display:flex;flex-direction:column;justify-content:flex-end;line-height:1.4}.fichas b{font-size:12.6px}.fichas small{font-size:10.6px;color:#6f7885}.dib{padding-bottom:8px}
.mol{overflow:visible;max-width:100%}.mol path,.mol circle{fill:none;stroke:#1d2430;stroke-width:1.65;stroke-linecap:round}.mol text{font:14px Inter;fill:#1d2430}.esp td{vertical-align:middle;padding:4px 8px}.esp td:last-child,.esp th:last-child{text-align:center}.zz{display:grid;place-items:center;min-height:34px}.zz svg{zoom:.86}`;

// Reparte los bloques en páginas: los títulos (.k) no se quedan solos al final y las tablas largas se cortan por filas repitiendo la cabecera.
function reparte() {
  const src = [...document.querySelector("#src").children], pags = [];
  const nueva = () => { const d = document.createElement("div"); d.className = "pag"; d.innerHTML = '<div class="cab"><b>Bernabéu</b><span>Física y Química · Manual de formulación</span></div><div class="cuerpo"></div><div class="num"></div>'; document.body.append(d); pags.push(d); return d.querySelector(".cuerpo"); };
  let c = nueva(); const cabe = () => { const u = c.lastElementChild; return !u || u.getBoundingClientRect().bottom <= c.getBoundingClientRect().bottom + .5; };
  const salta = () => { const lleva = []; while (c.lastElementChild && c.lastElementChild.classList.contains("k")) { lleva.unshift(c.lastElementChild); c.lastElementChild.remove(); } c = nueva(); c.append(...lleva); };
  const corta = (b) => {   if (b.classList.contains("entera")) return false;   // lo que no cabe de una tabla pasa a otra página; false si no merece la pena cortarla
    const filas = [...b.tBodies[0].rows], resto = []; while (!cabe() && b.tBodies[0].rows.length) { resto.unshift(b.tBodies[0].lastElementChild); b.tBodies[0].lastElementChild.remove(); }
    if (b.tBodies[0].rows.length < 4 || resto.length < 3) { b.tBodies[0].replaceChildren(...filas); return false; }
    const t = b.cloneNode(true); t.tBodies[0].replaceChildren(...resto); c = nueva(); c.append(t); return cabe() || corta(t);
  };
  for (const b of src) {
    if (b.classList.contains("salto")) c = nueva();
    c.append(b); if (cabe() || (b.tagName === "TABLE" && corta(b))) continue;
    b.remove(); salta(); c.append(b); if (!cabe() && !(b.tagName === "TABLE" && corta(b))) throw new Error("no cabe: " + b.textContent.slice(0, 60));
  }
  document.querySelector("#src").remove(); pags.forEach((p, i) => { p.querySelector(".num").textContent = `${i + 1} / ${pags.length}`; });
  return pags.length;
}
// Palabras de una página con su caja en milésimas: [texto, x, y, ancho, alto]
function palabras(pag) {
  const R = pag.getBoundingClientRect(), out = []; let w = null, bloque = null;
  const cierra = () => { if (w && w.t.trim()) out.push([w.t, Math.round((w.x0 - R.left) / R.width * 1000), Math.round((w.y0 - R.top) / R.height * 1000), Math.ceil((w.x1 - w.x0) / R.width * 1000), Math.ceil((w.y1 - w.y0) / R.height * 1000)]); w = null; };
  const it = document.createTreeWalker(pag, NodeFilter.SHOW_TEXT);
  for (let n; (n = it.nextNode());) {
    if (n.parentElement.closest("svg,.num,.cab")) continue;
    let b = n.parentElement; while (getComputedStyle(b).display === "inline") b = b.parentElement; if (b !== bloque) { cierra(); bloque = b; }
    if (n.previousSibling && n.previousSibling.nodeName === "BR") cierra();
    for (const m of n.data.matchAll(/\s+|\S+/g)) { if (!m[0].trim()) { cierra(); continue; }
      const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const q = r.getBoundingClientRect(); if (!q.width) continue;
      if (w) Object.assign(w, { t: w.t + m[0], x0: Math.min(w.x0, q.left), y0: Math.min(w.y0, q.top), x1: Math.max(w.x1, q.right), y1: Math.max(w.y1, q.bottom) }); else w = { t: m[0], x0: q.left, y0: q.top, x1: q.right, y1: q.bottom }; }
  }
  cierra(); return out;
}
(async () => {
  const nav = await chromium.launch(), pg = await nav.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 3 });
  await pg.setContent(`<!doctype html><html lang="es"><meta charset="utf-8"><style>${CSS}</style><body><div id="src">${html}</div>`); await pg.evaluate(() => document.fonts.ready);
  const n = await pg.evaluate(reparte), hojas = await pg.$$(".pag"), pags = [], cajas = {};
  for (const f of fs.readdirSync(Q + "/p")) if (/^manual-\d+\.webp$/.test(f)) fs.unlinkSync(`${Q}/p/${f}`);
  for (let i = 0; i < n; i++) {
    const f = `manual-${String(i + 1).padStart(2, "0")}`, w = await hojas[i].evaluate(palabras); cajas[f] = w;
    await sharp(await hojas[i].screenshot()).webp({ quality: 82 }).toFile(`${Q}/p/${f}.webp`);
    pags.push({ d: "manual", f, w: 2382, h: 3369, x: w.map(x => x[0]).join(" ") });
  }
  await nav.close();
  const P = JSON.parse(fs.readFileSync(Q + "/paginas.json")), k = P.findIndex(p => p.d === "manual"), otras = P.filter(p => p.d !== "manual"); otras.splice(k, 0, ...pags);
  fs.writeFileSync(Q + "/paginas.json", "[" + otras.map(p => JSON.stringify(p)).join(",\n") + "]\n");
  const fc = Q + "/cajas.json", C = fs.existsSync(fc) ? JSON.parse(fs.readFileSync(fc)) : {}; for (const f in C) if (f.startsWith("manual-")) delete C[f];
  Object.assign(C, cajas); fs.writeFileSync(fc, "{" + Object.entries(C).map(([f, w]) => JSON.stringify(f) + ":" + JSON.stringify(w)).join(",\n") + "}\n");
  console.log(n + " páginas");
})();
