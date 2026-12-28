// Busca dónde está cada palabra en las páginas de apuntes que solo existen como imagen (quimica/p/*.webp)
// y lo guarda en quimica/cajas.json, para que el buscador pueda resaltarlas. El manual no pasa por aquí: lo hace tools/manual/generar.js.
// Uso: npm i tesseract.js @tesseract.js-data/spa sharp && node tools/cajas-ocr.js [prefijo de página, p. ej. uni-]
const fs = require("fs"), path = require("path"), sharp = require("sharp"), { createWorker } = require("tesseract.js?v=1798482259");
const Q = path.resolve(__dirname, "../quimica"), LANG = path.join(path.dirname(require.resolve("@tesseract.js-data/spa/package.json")), "4.0.0_best_int");
const P = JSON.parse(fs.readFileSync(Q + "/paginas.json")).filter(p => p.d !== "manual" && p.f.startsWith(process.argv[2] || ""));
const vale = (w) => w.confidence >= 40 && /[\p{L}\p{N}]{2}|^[\p{L}\p{N}]$/u.test(w.text);
const N = 2320;   // ancho al que se lee cada página
const pisa = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
(async () => {
  const res = {}; let i = 0;
  await Promise.all([1, 2, 3].map(async () => {
    const w = await createWorker("spa", 1, { langPath: LANG, cacheMethod: "none" });
    while (i < P.length) {
      const p = P[i++], img = await sharp(`${Q}/p/${p.f}.webp`).resize(N).grayscale().png({ compressionLevel: 1 }).toBuffer(), ws = [];
      for (const psm of ["3", "11"]) {   // página normal y, además, texto suelto (tablas y dibujos)
        await w.setParameters({ tessedit_pageseg_mode: psm });
        const r = await w.recognize(img, {}, { blocks: true, text: false }), antes = ws.slice();
        for (const b of r.data.blocks || []) for (const g of b.paragraphs) for (const l of g.lines) for (const x of l.words) if (vale(x) && !antes.some(a => pisa(a.bbox, x.bbox))) ws.push(x);
      }
      const W = N / 1000, A = p.h * N / p.w / 1000;
      res[p.f] = ws.map(({ text, bbox: b }) => [text, Math.round(b.x0 / W), Math.round(b.y0 / A), Math.ceil((b.x1 - b.x0) / W), Math.ceil((b.y1 - b.y0) / A)]);
    }
    await w.terminate();
  }));
  const f = Q + "/cajas.json", C = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : {};
  Object.assign(C, res); fs.writeFileSync(f, "{" + Object.keys(C).sort().map(k => JSON.stringify(k) + ":" + JSON.stringify(C[k])).join(",\n") + "}\n");
  console.log(Object.keys(res).length + " páginas");
})();
