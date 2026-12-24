// Motor de formulación inorgánica · Bernabéu
// Genera todos los compuestos a partir de las valencias del cuaderno, los nombra, corrige respuestas y dice QUÉ ha fallado.
(function (G) {
"use strict";
// ---------- elementos: [nombre, valencias positivas, rareza 1-3] ----------
const MET = {
  Li: ["litio", [1], 1], Na: ["sodio", [1], 1], K: ["potasio", [1], 1], Rb: ["rubidio", [1], 3], Cs: ["cesio", [1], 3], Fr: ["francio", [1], 3], Ag: ["plata", [1], 1],
  Be: ["berilio", [2], 2], Mg: ["magnesio", [2], 1], Ca: ["calcio", [2], 1], Sr: ["estroncio", [2], 3], Ba: ["bario", [2], 2], Ra: ["radio", [2], 3], Zn: ["cinc", [2], 1], Cd: ["cadmio", [2], 2],
  Al: ["aluminio", [3], 1], Cu: ["cobre", [1, 2], 1], Hg: ["mercurio", [1, 2], 2], Au: ["oro", [1, 3], 2], Fe: ["hierro", [2, 3], 1], Co: ["cobalto", [2, 3], 2], Ni: ["níquel", [2, 3], 2],
  Pd: ["paladio", [2, 4], 3], Sn: ["estaño", [2, 4], 2], Pb: ["plomo", [2, 4], 1], Ge: ["germanio", [2, 4], 3], Pt: ["platino", [2, 4, 5, 6], 3], Ti: ["titanio", [2, 3, 4], 3],
  V: ["vanadio", [2, 3, 4, 5], 3], Cr: ["cromo", [2, 3, 6], 2], Mn: ["manganeso", [2, 3, 4, 6, 7], 3], Bi: ["bismuto", [3, 5], 3],
};
// no metales: nombre, valencias +, valencia −, raíz en -uro, rareza
const NOM = {
  B: ["boro", [3], 3, "bor", 2], C: ["carbono", [2, 4], 4, "carb", 1], Si: ["silicio", [4], 4, "silici", 2], N: ["nitrógeno", [1, 2, 3, 4, 5], 3, "nitr", 1], P: ["fósforo", [1, 3, 5], 3, "fosf", 1],
  As: ["arsénico", [3, 5], 3, "arseni", 3], Sb: ["antimonio", [3, 5], 3, "antimoni", 3], S: ["azufre", [2, 4, 6], 2, "sulf", 1], Se: ["selenio", [2, 4, 6], 2, "seleni", 2], Te: ["teluro", [2, 4, 6], 2, "telur", 3],
  F: ["flúor", [], 1, "fluor", 1], Cl: ["cloro", [1, 3, 5, 7], 1, "clor", 1], Br: ["bromo", [1, 3, 5, 7], 1, "brom", 1], I: ["yodo", [1, 3, 5, 7], 1, "yod", 1],
};
const ROM = ["", "I", "II", "III", "IV", "V", "VI", "VII"], PRE = ["", "mono", "di", "tri", "tetra", "penta", "hexa", "hepta"];
// valencia → [hipo/per, terminación]
const ESC = { hal: { 1: ["hipo", "oso"], 3: ["", "oso"], 5: ["", "ico"], 7: ["per", "ico"] }, az: { 2: ["hipo", "oso"], 4: ["", "oso"], 6: ["", "ico"] }, p: { 1: ["hipo", "oso"], 3: ["", "oso"], 5: ["", "ico"] }, a: { 3: ["", "oso"], 5: ["", "ico"] } };
const TERM = { Cl: ESC.hal, Br: ESC.hal, I: ESC.hal, S: ESC.az, Se: ESC.az, Te: ESC.az, N: ESC.p, P: ESC.p, As: ESC.a, Sb: ESC.a, B: { 3: ["", "ico"] }, C: { 4: ["", "ico"] }, Si: { 4: ["", "ico"] }, Cr: { 6: ["", "ico"] }, Mn: { 7: ["per", "ico"] } };
// raíces: [-oso, -ico, -ito, -ato]
const RAIZ = { Cl: ["clor", "clór", "clor", "clor"], Br: ["brom", "bróm", "brom", "brom"], I: ["yod", "yód", "yod", "yod"], S: ["sulfur", "sulfúr", "sulf", "sulf"], Se: ["seleni", "selén", "selen", "seleni"], Te: ["telur", "telúr", "telur", "telur"],
  N: ["nitr", "nítr", "nitr", "nitr"], P: ["fosfor", "fosfór", "fosf", "fosf"], As: ["arseni", "arsén", "arsen", "arseni"], Sb: ["antimoni", "antimón", "antimon", "antimoni"], B: ["", "bór", "", "bor"], C: ["", "carbón", "", "carbon"], Si: ["", "silíc", "", "silic"], Cr: ["", "cróm", "", "crom"], Mn: ["", "mangán", "", "mangan"] };
const TIPOS = [
  { id: "hidmet", n: "Hidruros metálicos", ej: "FeH3", g: 1 }, { id: "hidvol", n: "Hidruros volátiles", ej: "NH3", g: 1 }, { id: "halu", n: "Haluros de hidrógeno", ej: "HCl", g: 1 },
  { id: "oxmet", n: "Óxidos metálicos", ej: "Fe2O3", g: 1 }, { id: "anh", n: "Óxidos ácidos (anhídridos)", ej: "SO3", g: 1 }, { id: "per", n: "Peróxidos", ej: "Na2O2", g: 1 },
  { id: "salneu", n: "Sales neutras", ej: "FeCl2", g: 1 }, { id: "salvol", n: "Sales volátiles", ej: "SCl4", g: 1 }, { id: "hidrox", n: "Hidróxidos", ej: "Ca(OH)2", g: 2 },
  { id: "acido", n: "Oxoácidos", ej: "H2SO4", g: 2 }, { id: "diac", n: "Diácidos", ej: "H2S2O7", g: 2 }, { id: "oxisal", n: "Oxisales", ej: "Al(ClO3)3", g: 2 },
  { id: "salac", n: "Sales ácidas (cuaternarios)", ej: "Zn(HCO3)2", g: 3 }, { id: "amonio", n: "Ion amonio", ej: "(NH4)2SO4", g: 3 },
];
const mcd = (a, b) => b ? mcd(b, a % b) : a;
const May = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const grupo = (f, n, poli) => n === 1 ? f : poli ? `(${f})${n}` : f + n;
const sinT = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
// clave para comparar nombres: sin tildes, espacios, paréntesis ni variantes admitidas
function clave(s) {
  let t = sinT(String(s)).replace(/\(?\s*\+?([1-7])\+?\s*\)?\s*$/, (_, d) => " " + ROM[+d].toLowerCase()).replace(/[^a-z]/g, "");
  return t.replace(/zinc/g, "cinc").replace(/iod/g, "yod").replace(/telurio/g, "teluro").replace(/arsenic(?=o$)/g, "arsenic").replace(/(tetr|pent|hex|hept|mon)[ao]*oxido/g, (_, p) => p + "oxido")
    .replace(/(selen|arsen|antimon)i(ato|oso)/g, "$1$2").replace(/hidrojeno/g, "hidrogeno").replace(/hidrogeno(?=di|orto|carb|sulf|selen|telur|crom|bor|fosf|arsen|antimon|silic)/g, "hidrogeno");
}
const L = [], porF = new Map(), porN = new Map();
function mete(c) {
  // hay fórmulas con dos nombres correctos, p. ej. Pt(PO3)2: metafosfato de platino (II) u ortofosfito de platino (VI)
  const ya = porF.get(c.f); if (ya) { if (c.t === ya.t && c.n.trad) { ya.otros = (ya.otros || []).concat(c.n.trad); const k = clave(c.n.trad); ya.forms.trad.push(k); (c.alt && c.alt.trad || []).forEach(z => ya.forms.trad.push(clave(z))); porN.set(k, [ya]); } return; }
  c.id = c.f; c.forms = {};
  for (const k of ["sis", "stock", "trad"]) if (c.n[k]) c.forms[k] = [clave(c.n[k]), ...((c.alt || {})[k] || []).map(clave)];
  L.push(c); porF.set(c.f, c);
  for (const k in c.forms) for (const x of c.forms[k]) { if (!porN.has(x)) porN.set(x, []); if (!porN.get(x).includes(c)) porN.get(x).push(c); }
}
const valTxt = (nombre, vals, v) => nombre + (vals.length > 1 ? ` (${ROM[v]})` : "");
const cats = []; for (const s in MET) for (const v of MET[s][1]) cats.push({ s, v, n: MET[s][0], vals: MET[s][1], r: MET[s][2], poli: false });
const NH4 = { s: "NH4", v: 1, n: "amonio", vals: [1], r: 1, poli: true };
const cruza = (a, va, pa, b, vb, pb) => { const g = mcd(va, vb), na = vb / g, nb = va / g; return { f: grupo(a, na, pa) + grupo(b, nb, pb), na, nb, g, crudo: grupo(a, vb, pa) + grupo(b, va, pb), mal: grupo(a, nb, pa) + grupo(b, na, pb) }; };

// 1.A Hidruros
for (const m of cats) { const x = cruza(m.s, m.v, 0, "H", 1, 0); mete({ t: "hidmet", f: x.f, m, a: { f: "H", v: 1 }, x, dif: m.r, n: { sis: May(PRE[m.v] + "hidruro de " + m.n), stock: "Hidruro de " + valTxt(m.n, m.vals, m.v) } }); }
[["BH3", "B", "boro", "Borano"], ["CH4", "C", "carbono", "Metano"], ["SiH4", "Si", "silicio", "Silano"], ["NH3", "N", "nitrógeno", "Amoniaco", ["azano", "amoníaco"]], ["PH3", "P", "fósforo", "Fosfina", ["fosfano"]], ["AsH3", "As", "arsénico", "Arsina", ["arsano"]], ["SbH3", "Sb", "antimonio", "Estibina", ["estibano"]]]
  .forEach(([f, s, n, tr, alt]) => mete({ t: "hidvol", f, nm: s, dif: 1, n: { sis: May(PRE[+f.slice(-1)] + "hidruro de " + n), trad: tr }, alt: { trad: alt || [] } }));
[["F", "fluor", "fluorhídrico"], ["Cl", "clor", "clorhídrico"], ["Br", "brom", "bromhídrico"], ["I", "yod", "yodhídrico"], ["S", "sulf", "sulfhídrico"], ["Se", "seleni", "selenhídrico"], ["Te", "telur", "telurhídrico"]]
  .forEach(([s, r, tr]) => { const dos = NOM[s][2] === 2; mete({ t: "halu", f: (dos ? "H2" : "H") + s, nm: s, dif: 1, n: { sis: May(r + "uro de " + (dos ? "di" : "") + "hidrógeno"), trad: "Ácido " + tr }, alt: { sis: dos ? [r + "uro de hidrogeno"] : ["mono" + r + "uro de hidrogeno"] } }); });
// 1.B Óxidos
for (const m of cats) { const x = cruza(m.s, m.v, 0, "O", 2, 0); mete({ t: "oxmet", f: x.f, m, a: { f: "O", v: 2 }, x, dif: m.r, n: { sis: May(PRE[x.nb].replace(/^mono$/, "mon") + "óxido de " + (x.na > 1 ? PRE[x.na] : "") + m.n), stock: "Óxido de " + valTxt(m.n, m.vals, m.v) } }); }
for (const s in NOM) for (const v of NOM[s][1]) {
  const x = cruza(s, v, 0, "O", 2, 0), t = (TERM[s] || {})[v], i = t && (t[1] === "oso" ? 0 : 1), esAnh = t;
  mete({ t: "anh", f: x.f, m: { s, v, n: NOM[s][0], vals: NOM[s][1], nm: 1 }, a: { f: "O", v: 2 }, x, dif: Math.max(NOM[s][4], !esAnh ? 2 : 1),
    n: { sis: May(PRE[x.nb].replace(/^mono$/, "mon") + "óxido de " + (x.na > 1 ? PRE[x.na] : "") + NOM[s][0]), stock: "Óxido de " + valTxt(NOM[s][0], NOM[s][1], v), ...(esAnh ? { trad: "Anhídrido " + t[0] + RAIZ[s][i] + t[1] } : {}) } });
}
for (const m of cats) if (m.v <= 2 && (m.vals.length === 1 || m.s === "Cu" || m.s === "Hg")) mete({ t: "per", f: m.v === 1 ? m.s + "2O2" : m.s + "O2", m, a: { f: "O2", v: 2 }, dif: m.r, n: { sis: "Dióxido de " + (m.v === 1 ? "di" : "") + m.n, stock: "Peróxido de " + valTxt(m.n, m.vals, m.v) } });
mete({ t: "per", f: "H2O2", m: { s: "H", v: 1, n: "hidrógeno", vals: [1], nm: 1 }, a: { f: "O2", v: 2 }, dif: 1, n: { sis: "Dióxido de dihidrógeno", stock: "Peróxido de hidrógeno", trad: "Agua oxigenada" } });
// 1.C Sales binarias
function sal(t, m, s, dif) {
  const [, , vn, r] = NOM[s], x = cruza(m.s, m.v, m.poli, s, vn, 0), uro = r + "uro";
  const sis = (x.nb > 1 ? PRE[x.nb] : "") + uro + " de " + (x.na > 1 ? PRE[x.na] : "") + m.n;
  mete({ t, f: x.f, m, a: { f: s, v: vn }, nm: s, x, dif, n: t === "amonio" ? { stock: May(uro) + " de amonio" } : { sis: May(sis), stock: May(uro) + " de " + valTxt(m.n, m.vals, m.v) }, alt: t !== "amonio" && x.nb === 1 ? { sis: ["mono" + sis] } : {} });
}
for (const m of cats) for (const s in NOM) sal("salneu", m, s, Math.max(m.r, NOM[s][4]));
const VOL = { F: "B C Si N P As Sb S Se Te Cl Br I", Cl: "B C Si N P As Sb S Se Te Br I", Br: "B C Si P As Sb S Se Te I", I: "B C Si P As Sb", S: "B C Si P As Sb Se Te", Se: "B C Si P As Sb", N: "B C Si P As Sb", P: "B Si As Sb", C: "B Si" };
for (const s in VOL) for (const p of VOL[s].split(" ")) for (const v of NOM[p][1]) sal("salvol", { s: p, v, n: NOM[p][0], vals: NOM[p][1], nm: 1 }, s, Math.max(NOM[p][4], NOM[s][4], s === "C" || s === "P" ? 2 : 1));
sal("salvol", { s: "I", v: 5, n: "yodo", vals: NOM.I[1], nm: 1 }, "S", 3); sal("salvol", { s: "Se", v: 6, n: "selenio", vals: NOM.Se[1], nm: 1 }, "N", 3);
// 2.1 Hidróxidos
for (const m of cats) { const x = cruza(m.s, m.v, 0, "OH", 1, 1); mete({ t: "hidrox", f: x.f, m, a: { f: "OH", v: 1, poli: 1 }, x, dif: m.r, n: { sis: May((m.v > 1 ? PRE[m.v] : "") + "hidróxido de " + m.n), stock: "Hidróxido de " + valTxt(m.n, m.vals, m.v) }, alt: { sis: m.v === 1 ? ["monohidroxido de " + m.n] : [] } }); }
// 2.2 Oxoácidos y diácidos
const AC = [];
function acido(s, v, hid, di) {
  const [pre, ter] = TERM[s][v], par = v % 2 === 0, w = hid === "orto" ? 3 : 1;
  let h = par ? 2 * w : w, o = par ? v / 2 + w : (v + w) / 2;
  const base = "H" + (h > 1 ? h : "") + s + "O" + (o > 1 ? o : ""), sumaF = par ? null : "H" + 2 * w + s + "2O" + (v + w);
  let nx = 1, H = h, O = o; if (di) { H = 2 * h - 2; O = 2 * o - 1; nx = 2; }
  const cent = (nx > 1 ? s + 2 : s) + "O" + (O > 1 ? O : ""), pr = (di ? "di" : "") + (hid || "") + pre, k = ter === "oso" ? 0 : 1;
  const ac = { s, v, hid: hid || "", di: !!di, H, O, cent, pr, pre, ter, w, base, sumaF, par, sal: pr + RAIZ[s][k + 2] + (k ? "ato" : "ito"),
    ox: par ? s + "O" + (v / 2 > 1 ? v / 2 : "") : s + "2O" + (v > 1 ? v : ""), n: "Ácido " + pr + RAIZ[s][k] + ter,
    r: Math.max(NOM[s] ? NOM[s][4] : 2, hid ? 2 : 1, di ? 2 : 1, s === "Si" ? 2 : 1) };
  ac.f = "H" + (H > 1 ? H : "") + cent; AC.push(ac);
  mete({ t: di ? "diac" : "acido", f: ac.f, ac, dif: ac.r, n: { trad: ac.n } });
}
const HID = { B: 1, P: 1, As: 1, Sb: 1 };
for (const s of ["Cl", "Br", "I", "S", "Se", "Te", "N", "C", "Si", "B", "P", "As", "Sb", "Cr", "Mn"]) for (const v of Object.keys(TERM[s]).map(Number)) {
  if (s === "N" && v === 1) continue; // el hiponitroso no entra en el examen
  if (HID[s]) { acido(s, v, "meta"); acido(s, v, "orto"); } else acido(s, v);
}
for (const s of ["S", "Se", "Te", "C", "Si", "Cr"]) for (const v of Object.keys(TERM[s]).map(Number)) if (v > 2) acido(s, v, "", 1);
for (const s of ["B", "P", "As", "Sb"]) for (const v of Object.keys(TERM[s]).map(Number)) acido(s, v, "orto", 1);
// 2.3 Oxisales, 3 sales ácidas y amonio
const ACI = ["", "ácido", "diácido", "triácido"], HGE = ["", "hidrogeno", "dihidrogeno", "trihidrogeno"];
function oxi(t, m, ac, q) {
  const an = (q ? "H" + (q > 1 ? q : "") : "") + ac.cent, v = ac.H - q, x = cruza(m.s, m.v, m.poli, an, v, 1), de = " de " + valTxt(m.n, m.vals, m.v);
  mete({ t, f: x.f, m, a: { f: an, v, poli: 1 }, ac, q, x, dif: Math.max(m.r, ac.r), n: { trad: May(ac.sal) + (q ? " " + ACI[q] : "") + de }, alt: { trad: q ? [HGE[q] + ac.sal + de].concat(ac.s === "C" && !ac.di ? ["bicarbonato" + de] : []) : [] } });
}
for (const m of cats) for (const ac of AC) { oxi("oxisal", m, ac, 0); }
for (const m of cats) for (const ac of AC) for (let q = 1; q < ac.H; q++) oxi("salac", m, ac, q);
for (const s in NOM) sal("amonio", NH4, s, NOM[s][4]);
mete({ t: "amonio", f: "NH4OH", m: NH4, a: { f: "OH", v: 1, poli: 1 }, x: cruza("NH4", 1, 1, "OH", 1, 1), dif: 1, n: { stock: "Hidróxido de amonio" } });
for (const ac of AC) for (let q = 0; q < ac.H; q++) oxi("amonio", NH4, ac, q);

// Los que salen en el cuaderno: pesan más
const CUAD = "FeH2 FeH3 PbH4 CaH2 AuH3 Fe2O3 Al2O3 PbO PbO2 Ag2O CaO K2O Cu2O CuO V2O5 PtO3 Ni2O3 Mn2O7 MgO CdO Na2O2 Cu2O2 CaO2 CuO2 K2O2 MgO2 ZnO2 CdO2 Ag2O2 H2O2 Fe3N2 FeN PbS PbS2 Al4C3 Zn3P2 MgCl2 Cu3B CuBr2 PtF6 Al4Si3 Zn3As2 PtSb2 Ni2Se3 K2Te CuI2 Ba2C V2C Pb3B2 Pb3B4 CuF CuF2 CdCl2 FeCl2 FeI3 AgI Au3N AuN Ag3N Pt2C3 P3N PN P3N5 B4C3 BP SiS2 I2S5 CF4 Sb3P5 BCl3 Si3N4 BBr3 SiC SeS3 SeN2 IBr5 ClF ClF3 ClF5 ClF7 SCl2 SCl4 SCl6 Al(OH)3 Ca(OH)2 NaOH Fe(OH)2 Fe(OH)3 Zn(OH)2 AgOH Cd(OH)2 KOH Mg(OH)2 Ni(OH)3 Au(OH)3 Ni(OH)2 Mn(OH)6 Pb(OH)4 FrOH H2S2O7 H4P2O5 H2C2O5 H4P2O7 H4B2O5 H2Cr2O7 Al(ClO3)3 Pb3(PO3)4 K2CO3 Ni(BO2)2 Cr(PO4)2 Au(NO2)3 Pt(SiO3)2 Na2SO2 Zn(PO2)2 Ca(IO4)2 Fe2(SO3)3 Pb(ClO3)2 Pb(CO3)2 FePO3 FeSO3 K2SO4 CuBrO CaCO3 NiPO3 KPO3 AlPO2 Pb(IO)4 Pb(SO3)2 CuClO2 CuSO2 AuPO4 NaMnO4 Na2Cr2O7 Na3PO3 Na4P2O5 Fe(MnO4)2 FeCr2O7 Fe3(PO3)2 Fe2P2O5 Al(MnO4)3 Al2(Cr2O7)3 AlPO3 Al4(P2O5)3 Pb(MnO4)4 PbP2O5 Zn(HCO3)2 Zn(HC2O5)2 Ni2(H2B2O5)3 CuMnO4 Cu(ClO2)2 Pt(C2O5)3 CaHBO3 NH4HCO3 Ca(HCr2O7)2 Cu(H3P2O5)2 (NH4)2S NH4MnO4 NH4ClO PbH2P2O7 FeHP2O5 AlPO4 (NH4)4C CaHPO3 NH4Cl (NH4)2SO4 NH4NO3 NaNO3 Fe(NO3)2 Al(NO3)3 Na2SO4 FeSO4 Al2(SO4)3 Na3PO4 Fe3(PO4)2".split(" ");
CUAD.forEach(f => { const c = porF.get(f); if (c) c.cuad = 1; });
const porT = {}; TIPOS.forEach(t => porT[t.id] = L.filter(c => c.t === t.id));

// ---------- fórmulas: lectura ----------
const SUBI = "₀₁₂₃₄₅₆₇₈₉";
const limpiaF = (s) => String(s || "").replace(/[₀-₉]/g, c => SUBI.indexOf(c)).replace(/\[/g, "(").replace(/\]/g, ")").replace(/[\s·.,_^+\-]/g, "");
const SIMB = new Set([...Object.keys(MET), ...Object.keys(NOM), "H", "O"]);
function cuenta(f) { // átomos en orden; null si no se entiende
  const r = {}, orden = []; let i = 0;
  function bloque(prof) {
    const o = [];
    while (i < f.length) {
      if (f[i] === "(") { i++; const b = bloque(prof + 1); if (!b || f[i] !== ")") return null; i++; let d = ""; while (/\d/.test(f[i] || "")) d += f[i++]; b.forEach(([s, n]) => o.push([s, n * (+d || 1)])); }
      else if (f[i] === ")") return prof ? o : null;
      else { const m = /^[A-Z][a-z]?/.exec(f.slice(i)); if (!m) return null; let s = m[0]; if (!SIMB.has(s)) { s = s[0]; if (!SIMB.has(s)) return null; } i += s.length; let d = ""; while (/\d/.test(f[i] || "")) d += f[i++]; o.push([s, +d || 1]); }
    }
    return prof ? null : o;
  }
  const o = bloque(0); if (!o || !o.length) return null;
  o.forEach(([s, n]) => { if (!r[s]) orden.push(s); r[s] = (r[s] || 0) + n; });
  return { r, orden };
}
// ---------- errores ----------
const ERR = {
  valencia: ["Valencia del metal", "Usas una valencia que no es, o te falta (o sobra) el número romano."],
  sufijo: ["Prefijos y sufijos (hipo-, -oso, -ico, -ito, -ato, per-)", "La terminación dice la valencia del átomo central. Repasa la escalera: hipo…oso, …oso, …ico, per…ico."],
  metaorto: ["Meta- y orto-", "Solo en B, P, As y Sb: meta es + 1 H₂O (1 hidrógeno) y orto es + 3 H₂O (3 hidrógenos)."],
  di: ["Diácidos (di-)", "Se hacen con 2 moléculas del ácido menos 1 H₂O. Se reconocen por el 2 del átomo central que no se puede simplificar."],
  hacidos: ["Hidrógenos de las sales ácidas", "Los H que quedan en el anión son «ácido», «diácido» o «triácido»; la carga son los H que se han ido."],
  cruce: ["Cruce de valencias", "La valencia de cada parte pasa a ser el subíndice de la otra. Al final las cargas + y − tienen que sumar lo mismo."],
  simplificar: ["Simplificar los subíndices", "Si los dos subíndices se pueden dividir, se dividen. Solo los peróxidos se quedan con su O₂."],
  parentesis: ["Paréntesis", "Se ponen cuando un grupo (OH, SO₄, NH₄…) lleva subíndice 2 o más, y se quitan si es 1."],
  orden: ["Orden de los elementos", "El más electronegativo va a la derecha al escribir y se nombra primero."],
  prefijo: ["Prefijos de cantidad (mono, di, tri…)", "En la sistemática cuentas los átomos de la fórmula tal y como está escrita."],
  anion: ["El grupo del ácido o del anión", "El metal está bien, pero el grupo no. Saca primero el ácido y luego quítale los hidrógenos."],
  simbolo: ["Elementos y símbolos", "Has confundido un elemento con otro."],
  tipo: ["Tipo de compuesto", "Has nombrado o formulado otra familia de compuestos."],
  nomen: ["Nomenclatura que te piden", "El nombre existe, pero te lo pedían en otra nomenclatura."],
  blanco: ["Sin contestar", "Lo has dejado en blanco."], otro: ["Otros fallos", "No se parece a ninguna respuesta posible."],
};
function compara(c, u) { // c = lo pedido, u = lo que ha puesto (compuesto real)
  const e = [], cm = c.m || {}, um = u.m || {};
  if (c.t !== u.t) {
    const fam = (t) => ({ salac: "o", oxisal: "o", acido: "a", diac: "a" })[t] || t;
    if (c.t === "per" || u.t === "per") return cm.s === um.s ? ["tipo"] : ["tipo", "simbolo"];
    if (fam(c.t) !== fam(u.t) && !(c.t === "amonio" || u.t === "amonio")) return ["tipo"];
  }
  if ((cm.s || c.nm) !== (um.s || u.nm) && !(c.ac && !c.m)) e.push("simbolo"); else if (cm.s && cm.v !== um.v) e.push("valencia");
  if (c.ac && u.ac) { if (c.ac.s !== u.ac.s) e.push("simbolo"); else { if (c.ac.v !== u.ac.v) e.push("sufijo"); if (c.ac.di !== u.ac.di) e.push("di"); else if (c.ac.hid !== u.ac.hid) e.push("metaorto"); } if ((c.q || 0) !== (u.q || 0)) e.push("hacidos"); }
  else if (!!c.ac !== !!u.ac) e.push("tipo"); else if (c.a && u.a && c.a.f !== u.a.f) e.push("simbolo");
  return e.length ? [...new Set(e)] : ["otro"];
}
const ok = (v, nota) => ({ v, err: [], nota: nota || "" }), mal = (err, msg, u) => ({ v: 0, err, msg, u });
const aSuf = (c, e, trad) => c.t === "anh" && trad ? e.map(x => x === "valencia" ? "sufijo" : x) : e;
function corrigeF(c, txt, pide) {
  let t = limpiaF(txt); if (!t) return mal(["blanco"], "Sin contestar.");
  if (t === c.f) return ok(2);
  if (t === c.f.toLowerCase()) return ok(1, "Ojo con las mayúsculas: cada símbolo empieza por mayúscula.");
  const s1 = t.replace(/([A-Za-z)])1(?!\d)/g, "$1"); if (s1 === c.f) return ok(1, "El 1 no se escribe.");
  const s2 = s1.replace(/\(([^()]+)\)(?!\d)/g, "$1"); if (s2 === c.f) return ok(1, "Bien, pero si el grupo lleva un 1 se quita el paréntesis.");
  t = s2;
  const u = porF.get(t); if (u) return mal(aSuf(c, compara(c, u), pide === "trad"), `Eso es ${lower(principal(u))}.`, u);
  const a = cuenta(t), b = cuenta(c.f);
  if (!a) return mal(["simbolo"], "Hay algún símbolo que no existe. Comprueba mayúsculas y letras.");
  if (t === c.f.replace(/[()]/g, "")) return mal(["parentesis"], "Falta el paréntesis: el subíndice de fuera multiplica a todo el grupo.");
  if (c.t === "per" && (t === c.m.s + "O" || t === c.m.s + "O2")) return mal(["simplificar"], "El O₂ del ion peroxo no se simplifica nunca.");
  const ks = Object.keys(b.r), mismos = ks.length === Object.keys(a.r).length && ks.every(k => a.r[k]);
  if (mismos) {
    const q = a.r[ks[0]] / b.r[ks[0]], prop = ks.every(k => a.r[k] / b.r[k] === q);
    if (prop && q > 1) return mal(["simplificar"], "Las cargas cuadran, pero falta simplificar.");
    if (prop && q === 1 && a.orden.join() !== b.orden.join()) return mal(["orden"], "Están los átomos justos, pero en otro orden: el más electronegativo va a la derecha.");
    if (prop) return mal(["parentesis"], "Los átomos son los justos, pero el grupo está mal escrito.");
  }
  if (c.x && t === c.x.mal) return mal(["cruce"], "Has cruzado al revés: el subíndice de cada uno es la valencia del OTRO.");
  if (c.m && c.a) for (const v of c.m.vals || []) if (v !== c.m.v) { const y = cruza(c.m.s, v, c.m.poli, c.a.f, c.a.v, c.a.poli); if (t === y.crudo) return mal(["valencia", "simplificar"], "Has usado la valencia " + ROM[v] + " y además falta simplificar."); }
  if (!mismos && Object.keys(a.r).some(k => !b.r[k])) return mal(["simbolo"], "Hay algún elemento que no va en este compuesto.");
  if (c.ac && c.m) return t.includes(c.a.f) ? mal(["cruce"], `El grupo ${sub(c.a.f)} está bien; lo que falla son los subíndices: cuadra las cargas.`) : mal(["anion"], `El grupo tenía que ser ${sub(c.a.f)}.`);
  if (c.ac) { const ga = a.r.H !== b.r.H; return mal([c.ac.di ? "di" : ga && c.ac.hid ? "metaorto" : "sufijo"], ga ? "No salen esos hidrógenos: suma el agua y mira si se puede dividir." : "Los oxígenos no cuadran con la valencia del átomo central."); }
  return mal(["cruce"], "Los subíndices no cuadran las cargas.");
}
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const principal = (c) => c.n.trad || c.n.stock || c.n.sis;
function lev(a, b) { if (Math.abs(a.length - b.length) > 3) return 9; let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; } return p[b.length]; }
const critico = (k) => (k.match(/anhidrido|acido|hipo|per(?!i)|meta|orto|tetra|tri|penta|hexa|hepta|mono|di(?=ox|hi|cl|br|yo|fl|su|se|te|ni|fo|bo|ca|ar|an|al|pl|co|so|po|ma|va|or|cr|cs|li|ru|fr|ac)|oso(?=$|de)|ico(?=$|de)|ito(?=$|de|a|t|di)|ato(?=$|de|a|t|di)|uro(?=de)/g) || []).join("|") + "#" + ((/(iii|ii|iv|vii|vi|v|i)$/.exec(k) || [""])[0]);
const NOMBRE_N = { sis: "sistemática", stock: "de stock", trad: "tradicional" };
function corrigeN(c, txt, pide) {
  const k = clave(txt); if (!k) return mal(["blanco"], "Sin contestar.");
  for (const f in c.forms) if (c.forms[f].includes(k)) {
    if (!pide || f === pide || (pide === "sis" && c.n.sis && clave(c.n.sis) === k)) return ok(2);
    if (c.forms[pide].includes(k)) return ok(2);
    return mal(["nomen"], `Ese nombre es correcto, pero en nomenclatura ${NOMBRE_N[f]}. Te lo pedían en la ${NOMBRE_N[pide]}.`);
  }
  const f0 = pide && c.forms[pide] ? [...c.forms[pide]] : Object.values(c.forms).flat(), m = c.m;
  // valencia de más en un metal que solo tiene una
  if (m && (m.vals || []).length === 1) for (const x of f0) if (k === x + ROM[m.v].toLowerCase()) return ok(1, `${May(m.n)} solo tiene una valencia: no hace falta ponerla.`);
  const us = porN.get(k), u = us && us[0]; if (u) return mal(aSuf(c, compara(c, u), k.startsWith("anhidrido")), `Eso sería ${sub(u.f)}.`, u);
  const cola = m && m.vals && m.vals.length > 1 ? ROM[m.v].toLowerCase() : "";
  if (cola) for (const x of [...(c.forms.stock || []), ...(c.forms.trad || [])]) if (x.endsWith(cola)) { const b = x.slice(0, -cola.length);
    if (k === b) return mal(["valencia"], `Falta la valencia: ${m.n} tiene varias (${m.vals.map(v => ROM[v]).join(", ")}).`);
    if (k.startsWith(b) && /^(i{1,3}|iv|vi{0,2})$/.test(k.slice(b.length))) return mal(["valencia"], `La valencia de ${m.n} aquí no es esa: cuenta las cargas.`); }
  for (const x of f0) { const d = lev(k, x); if (d <= (x.length > 14 ? 2 : 1) && critico(k) === critico(x)) return ok(1, "Está bien, pero mira cómo se escribe."); }
  const q = (re) => (s) => s.replace(re, ""), prueba = (re) => { const z = q(re); return Object.values(c.forms).flat().some(x => z(x) === z(k)); };
  if (c.n.sis && prueba(/mono|mon(?=ox)|di|tri|tetra|tetr(?=ox)|penta|pent(?=ox)|hexa|hex(?=ox)|hepta|hept(?=ox)/g)) return mal(["prefijo"], "Cuenta los átomos otra vez: el prefijo de cantidad no coincide.");
  if (prueba(/meta|orto/g)) return mal(["metaorto"], /meta|orto/.test(k) ? "Meta y orto cambiados: mira cuántos hidrógenos tiene el ácido." : "Falta decir si es meta- u orto-.");
  if (prueba(/di(?=orto|meta|sulf|selen|telur|carb|silic|crom)|orto|meta/g)) return mal(["di"], "Revisa el di-: mira el subíndice del átomo central.");
  if (prueba(/(di|tri)?acido(?=de)|(di|tri)?hidrogeno(?!$)/g)) return mal(["hacidos"], "Revisa los hidrógenos que quedan en el anión: ácido, diácido o triácido.");
  if (c.ac || c.t === "anh") if (prueba(/hipo|per|oso|ico|ito|ato|ur(?=oso|ico)|or(?=oso|ico)|acido|anhidrido/g)) return mal(["sufijo"], "La terminación no corresponde a la valencia del átomo central.");
  if (cola && Object.values(c.forms).flat().some(x => lev(x.replace(/(i{1,3}|iv|vi{0,2})$/, ""), k.replace(/(i{1,3}|iv|vi{0,2})$/, "")) <= 2)) return mal(["valencia"], "La valencia no es esa: cuenta las cargas.");
  if (m && !k.includes(sinT(m.n).replace(/[^a-z]/g, "")) && !c.m.nm) return mal(["simbolo"], `${c.m.s === "NH4" ? "NH₄" : c.m.s} es ${m.n}.`);
  if (c.ac && /uro/.test(k)) return mal(["tipo"], "Lleva oxígeno: es -ito o -ato, no -uro.");
  if (c.ac) return mal(["sufijo"], "El nombre del grupo no sale: saca la valencia del átomo central.");
  return mal(["otro"], "No coincide con ninguna de las nomenclaturas.");
}
// Etiquetas: qué errores entrena cada compuesto
function etiquetas(c) {
  if (c.et) return c.et; const e = [];
  if (c.m && (c.m.vals || []).length > 1) e.push("valencia"); if (c.x && c.x.g > 1 || c.t === "per") e.push("simplificar"); if (c.f.includes("(")) e.push("parentesis"); if (c.x && c.x.na !== c.x.nb) e.push("cruce", "prefijo");
  if (c.ac || c.t === "anh") e.push("sufijo"); if (c.ac) { if (c.ac.hid) e.push("metaorto"); if (c.ac.di) e.push("di"); if (c.m) e.push("anion"); } if (c.q) e.push("hacidos"); if (c.t === "salvol" || c.t === "hidvol" || c.t === "halu") e.push("orden"); if (["per", "anh", "halu", "hidvol"].includes(c.t)) e.push("tipo");
  return c.et = e;
}
// Compuestos parecidos (para las opciones): cambian una sola cosa
const VEC = {};
function parecidos(c, dir, n = 3, az = Math.random) {
  const pool = VEC[c.t] || (VEC[c.t] = [...porT[c.t], ...(c.t === "salac" ? porT.oxisal : c.t === "oxisal" ? porT.salac : c.t === "acido" ? porT.diac : c.t === "diac" ? porT.acido : c.t === "per" ? porT.oxmet : c.t === "oxmet" ? porT.per : c.t === "hidvol" || c.t === "halu" ? [...porT.hidvol, ...porT.halu] : [])]);
  const p = []; for (const u of pool) { if (u === c || principal(u) === principal(c)) continue; let d = 0; const m = c.m || {}, w = u.m || {};
    if (m.s !== w.s) d += 3; else if (m.v !== w.v) d += 1; if (c.ac && u.ac) { if (c.ac.s !== u.ac.s) d += 3; else { if (c.ac.v !== u.ac.v) d++; if (c.ac.hid !== u.ac.hid) d++; if (c.ac.di !== u.ac.di) d++; } if ((c.q || 0) !== (u.q || 0)) d++; } else if (c.a && u.a && c.a.f !== u.a.f) d += 2; if (c.nm && c.nm !== u.nm) d += 1; p.push([d + az(), u]); }
  return p.sort((x, y) => x[0] - y[0]).slice(0, n).map(x => x[1]);
}
// ---------- cómo se hace (con el método del cuaderno) ----------
const sub = (f) => String(f).replace(/\d+/g, "<sub>$&</sub>");
const carga = (v, s) => `<sup>${v > 1 ? v : ""}${s}</sup>`;
const ion = (f, v, s) => `<span class="ion ${s === "+" ? "mas" : "men"}">${/[A-Z].*[A-Z]/.test(f) ? "(" + sub(f) + ")" : sub(f)}${carga(v, s)}</span>`;
const fm = (f) => `<b class="fm">${sub(f)}</b>`;
const escalera = (s, v) => `<span class="esc">${Object.keys(TERM[s]).map(x => `<i class="${+x === v ? "on" : ""}">${x}<small>${TERM[s][x][0] ? TERM[s][x][0] + "…" : "…"}${TERM[s][x][1]}</small></i>`).join("")}</span>`;
function pasosAcido(ac) {
  const o = [], w = ac.w > 1 ? ac.w + " H<sub>2</sub>O" : "H<sub>2</sub>O";
  o.push([`<b>${ac.s}</b> con «${ac.pre ? ac.pre + "…" : "…"}${ac.ter}» → valencia <b>${ac.v}</b>`, escalera(ac.s, ac.v)]);
  o.push([ac.hid ? `Anhídrido + <b>${ac.w}</b> de agua porque es <b>${ac.hid}</b>` : "Anhídrido + agua", `${fm(ac.ox)} + ${w} → ${ac.sumaF ? `${fm(ac.sumaF)} <em>÷2</em> → ${fm(ac.base)}` : fm(ac.base)}`]);
  if (ac.di) o.push(["<b>di</b> → dos moléculas del ácido menos una de agua", `2 · ${fm(ac.base)} − H<sub>2</sub>O → ${fm(ac.f)}`]);
  return o;
}
const cruceV = (c) => { const { m, a, x } = c; return `${ion(m.s, m.v, "+")} ${ion(a.f, a.v, "−")} → ${x.g > 1 ? `<span class="tach">${sub(x.crudo)}</span> <em>÷${x.g}</em> → ` : ""}${fm(c.f)}`; };
function pasosNF(c, pide) {
  const { m, a, ac } = c;
  if (pide === "sis" && c.x) return [["En la sistemática los prefijos son los subíndices: mono 1, di 2, tri 3, tetra 4, penta 5, hexa 6, hepta 7. Sin prefijo es 1", `<b>${c.n.sis}</b> → ${fm(c.f)}`], ["Comprueba que las cargas cuadran", `${ion(m.s, m.v, "+")} × ${c.x.na} y ${ion(a.f, a.v, "−")} × ${c.x.nb} → +${m.v * c.x.na} y −${a.v * c.x.nb}`]];
  if (c.t === "hidvol") return [["Es uno de los 7 hidruros volátiles: se aprende de memoria", `${c.n.trad} = ${fm(c.f)}`]];
  if (c.t === "halu") return [[`«…hídrico» o «…uro de hidrógeno»: no lleva oxígeno. ${NOM[c.nm][0]} usa su valencia negativa`, `${ion("H", 1, "+")} ${ion(c.nm, NOM[c.nm][2], "−")} → ${fm(c.f)}`]];
  if (c.t === "acido" || c.t === "diac") return pasosAcido(ac);
  if (c.t === "per") return [["Peróxido = ion peroxo, que no se simplifica nunca", ion("O2", 2, "−")], [`${May(m.n)} con valencia ${m.v}: ${m.v === 1 ? "hacen falta dos" : "basta con uno"}`, `${ion(m.s, m.v, "+")} ${ion("O2", 2, "−")} → ${fm(c.f)}`]];
  if (ac) { const o = pasosAcido(ac); o[0][0] = `«${ac.ter === "ico" ? "…ato" : "…ito"}» viene de «…${ac.ter}». ` + o[0][0]; o.push([c.q ? `«${ACI[c.q]}»: se quedan ${c.q} H y se van <b>${a.v}</b>, que es la carga` : `Se quitan los <b>${ac.H}</b> H: esa es la carga`, `${fm(ac.f)} → ${ion(a.f, a.v, "−")}`]); o.push([c.x.g > 1 ? "Se cruzan las cargas y se simplifica" : "Se cruzan las cargas", cruceV(c)]); return o; }
  const o = []; if (c.t === "anh" && c.n.trad && pide !== "stock") o.push([`${m.s} con «${TERM[m.s][m.v][0] ? TERM[m.s][m.v][0] + "…" : "…"}${TERM[m.s][m.v][1]}» → valencia <b>${m.v}</b>`, escalera(m.s, m.v)]); else o.push([`${May(m.n)}: valencia <b>${m.v}</b>${m.vals.length > 1 ? ` (te la dice el nombre: ${ROM[m.v]})` : " (solo tiene esa)"}`, `${ion(m.s, m.v, "+")} ${ion(a.f, a.v, "−")}`]);
  o.push([c.x.g > 1 ? "Se cruzan las valencias y se simplifica" : "Se cruzan las valencias", cruceV(c)]); return o;
}
function pasosFN(c) {
  const { m, a, ac, x } = c, fin = Object.keys(c.n).map(k => `<b>${c.n[k]}</b>`).join(" · ");
  if (c.t === "hidvol" || c.t === "halu") return [[c.t === "hidvol" ? "Hidrógeno con un no metal menos electronegativo: nombre especial" : "Hidrógeno con un no metal más electronegativo y sin oxígeno: …hídrico", fin]];
  const val = (z) => z.di ? `(2·${z.O} − ${z.H}) / 2 = <b>${z.v}</b>` : `2·${z.O} − ${z.H} = <b>${z.v}</b>`;
  const nom = (z) => (z.hid ? `${z.di ? "4 H y un 2 en el centro → diorto. " : z.H === 1 ? "1 H → meta. " : "3 H → orto. "}` : z.di ? "Un 2 en el centro que no se simplifica → di. " : "");
  if (ac && !m) return [["Valencia del átomo central = (2 × oxígenos) − hidrógenos", `${val(ac)} ${escalera(ac.s, ac.v)}`], [nom(ac) + "Se pone el nombre", fin]];
  if (c.t === "per") return [[`${m.n} tiene valencia ${m.v}, así que O<sub>2</sub> es el ion peroxo (si fuera óxido sería ${sub(m.v === 1 ? m.s + "2O" : m.s + "O")})`, `${ion(m.s, m.v, "+")} ${ion("O2", 2, "−")}`], ["Se pone el nombre", fin]];
  const o = [];
  if (ac) { o.push([`Se separa el ${m.poli ? "amonio" : "metal"} del grupo y se le devuelven los H que faltan`, `${ion(a.f, a.v, "−")} + ${a.v} H → ${fm(ac.f)}`]); o.push(["Valencia del átomo central", `${val(ac)} ${escalera(ac.s, ac.v)}`]); o.push([`${nom(ac)}Ácido …${ac.ter} → sal …${ac.ter === "ico" ? "ato" : "ito"}${c.q ? `. Le quedan ${c.q} H → «${ACI[c.q]}»` : ""}`, `<b>${May(ac.sal)}${c.q ? " " + ACI[c.q] : ""}</b>`]); }
  if (m.vals.length > 1) o.push([`Valencia de ${m.s}: cargas − repartidas`, `${x.nb} × ${a.v} = ${x.nb * a.v}${x.na > 1 ? `, entre ${x.na} = ` : " → "}<b>${m.v} (${ROM[m.v]})</b>`]); else if (!ac) o.push([`${May(m.n)} solo tiene una valencia: no se pone`, `${ion(m.s, m.v, "+")} ${ion(a.f, a.v, "−")}`]);
  o.push(["Se pone el nombre", fin]); return o;
}
const VALS = {}; for (const s in MET) VALS[s] = { n: MET[s][0], p: MET[s][1], g: 0, r: MET[s][2], met: 1 }; for (const s in NOM) VALS[s] = { n: NOM[s][0], p: NOM[s][1], g: NOM[s][2], r: NOM[s][4], met: 0 }; VALS.H = { n: "hidrógeno", p: [1], g: 1, r: 1, met: 0 }; VALS.O = { n: "oxígeno", p: [], g: 2, r: 1, met: 0 };
G.FQ = { L, TIPOS, porT, porF, porN, ERR, ROM, VALS, NOMBRE_N, principal, corrigeF, corrigeN, etiquetas, parecidos, pasosNF, pasosFN, sub, clave, limpiaF, ion, TERM, AC };
if (typeof module !== "undefined") module.exports = G.FQ;
})(typeof window !== "undefined" ? window : globalThis);
