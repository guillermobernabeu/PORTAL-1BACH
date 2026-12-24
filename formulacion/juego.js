// Juego de formulación inorgánica · Bernabéu
const { L, TIPOS, porT, porF, ERR, ROM, VALS, principal, corrigeF, corrigeN, etiquetas, parecidos, pasosNF, pasosFN, sub, ion, TERM, AC } = window.FQ;
const $ = (s) => document.querySelector(s), H = (s) => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const azar = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const KEY = "form_v1", META = 6, PVAL = 12, DIRS = ["nf", "fn"], TOTAL = TIPOS.length * 2 * META + PVAL;
const DN = { nf: "Nombre → fórmula", fn: "Fórmula → nombre" }, NT = Object.fromEntries(TIPOS.map(t => [t.id, t]));

// ---------- guardado (se copia a la nube) ----------
const CONF = { resp: "esc", nom: "libre", dir: "mix", orden: "mez", tipos: TIPOS.map(t => t.id), exN: 20, exQue: "clase", exT: 0, tec: null };
function cargar() { let o = {}; try { o = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {} const S = { n: o.n || {}, i: o.i || {}, e: o.e || {}, el: o.el || {}, gr: o.gr || {}, h: o.h || [], ex: o.ex || [], v: o.v || {}, c: { ...CONF, ...(o.c || {}) } };
  S.c.tipos = (S.c.tipos || []).filter(t => NT[t]); if (!S.c.tipos.length) S.c.tipos = [...CONF.tipos]; return S; }
let S = cargar();
function guardar() { const ks = Object.keys(S.i); if (ks.length > 600) ks.filter(k => !S.i[k][1]).sort((a, b) => S.i[a][3] - S.i[b][3]).slice(0, ks.length - 500).forEach(k => delete S.i[k]); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
const cel = (t, d) => S.n[t + "." + d] || (S.n[t + "." + d] = { p: 0, m: 0, d: 1, r: 0, a: 0, f: 0 });
const ver = (t, d) => S.n[t + "." + d] || { p: 0, m: 0, d: 1, r: 0, a: 0, f: 0 };
const valDom = () => Object.keys(VALS).filter(s => (S.v[s] || {}).m >= 2).length;
const nOk = () => Math.round(TIPOS.reduce((s, t) => s + DIRS.reduce((x, d) => x + Math.min(META, ver(t.id, d).m), 0), 0) + PVAL * valDom() / Object.keys(VALS).length);
const nTipos = () => TIPOS.filter(t => DIRS.every(d => ver(t.id, d).p >= META)).length;
const nEmpez = () => TIPOS.filter(t => DIRS.some(d => ver(t.id, d).a + ver(t.id, d).f)).length;
const puntos = () => Math.round(nOk() / TOTAL * 100);
const avisa = () => window.dispatchEvent(new Event("form-cambio"));

// ---------- algoritmo ----------
// Cada fallo sube el peso de su tipo de compuesto, del error concreto, del elemento y del grupo. Lo que más pesa, sale más.
const flojo = (x) => x ? (x[1] + .5) / (x[0] + x[1] + 1) : .35;               // [aciertos, fallos] recientes
const pesoErr = (e) => { const m = Math.max(1.5, ...Object.values(S.e).map(x => x.w)); return S.e[e] ? S.e[e].w / m : 0; };
function pesoCasilla(t, d) { const c = ver(t, d), n = c.a + c.f; return n === 0 ? .8 : (.25 + 2.5 * (c.f + .4) / (n + .8)) * (c.p >= META ? .45 : 1); }
function candidatos(cfg, t, d) {
  let P = t ? porT[t] : cfg.tipos.flatMap(x => porT[x]);
  if (cfg.foco) { const [k, v] = cfg.foco.split(":"); if (k === "err") P = P.filter(c => etiquetas(c).includes(v)); if (k === "el") P = P.filter(c => (c.m && c.m.s === v) || c.nm === v || (c.ac && c.ac.s === v)); }
  return P;
}
function puntua(c, d, nivel, rec) {
  const it = S.i[c.id + "." + d]; let s = Math.random() * 1.6;
  if (rec.has(c.id)) s -= 50;
  if (c.dif > nivel) s -= 6 * (c.dif - nivel); else if (c.dif === nivel) s += .8;
  if (c.cuad) s += 1.1;
  if (it) { s += it[1] > 0 && it[2] < 2 ? 3 + Math.min(2, it[1]) : -1.5 * Math.min(2, it[2]); }
  for (const e of etiquetas(c)) s += 1.4 * pesoErr(e);
  if (c.m && S.el[c.m.s]) s += 1.5 * (flojo(S.el[c.m.s]) - .3);
  if (c.ac && S.gr[c.ac.sal]) s += 1.5 * (flojo(S.gr[c.ac.sal]) - .3);
  return s;
}
function mejor(P, d, nivel, rec) { let b = null, bs = -1e9; const n = P.length, k = Math.min(n, 90), paso = n / k; for (let i = 0; i < k; i++) { const c = P[Math.floor(i * paso + Math.random() * paso)] || P[i]; const s = puntua(c, d, nivel, rec); if (s > bs) { bs = s; b = c; } }
  for (const c of P) if (c.cuad || (S.i[c.id + "." + d] || [])[1]) { const s = puntua(c, d, nivel, rec); if (s > bs) { bs = s; b = c; } } return b; }
function sortea(ps) { let t = ps.reduce((s, x) => s + x[1], 0) * Math.random(); for (const x of ps) if ((t -= x[1]) <= 0) return x[0]; return ps[ps.length - 1][0]; }
const DIR_ERR = { simplificar: ["nf"], parentesis: ["nf"], cruce: ["nf"], orden: ["nf"], prefijo: ["fn"] };
function siguiente(R) {
  const rec = new Set(R.rec.slice(-12)), dirs = R.cfg.dir === "mix" ? DIRS : [R.cfg.dir];
  const v = R.cola.findIndex(x => x.cuando <= R.n); if (v >= 0) { const x = R.cola.splice(v, 1)[0]; return hazPreg(R, porF.get(x.id), x.d, x.pide, true); }
  if (R.cfg.foco === "falladas") { const x = R.falladas.shift(); return x ? hazPreg(R, porF.get(x.id), x.d) : null; }
  let t, d;
  if (R.cfg.foco) {
    const e = R.cfg.foco.split(":"), ds = (e[0] === "err" && DIR_ERR[e[1]]) || dirs; d = ds[Math.floor(Math.random() * ds.length)];
    const P = candidatos(R.cfg); return hazPreg(R, mejor(P, d, R.n < 4 ? 1 : R.n < 8 ? 2 : 3, rec), d, e[1] === "prefijo" ? "sis" : undefined);
  }
  if (R.cfg.orden === "ord") { t = R.cfg.tipos[Math.min(R.cfg.tipos.length - 1, Math.floor(R.nuevas / 3))]; d = dirs[R.nuevas % dirs.length]; }
  else [t, d] = sortea(R.cfg.tipos.flatMap(t => dirs.map(d => [[t, d], pesoCasilla(t, d)])));
  R.nuevas++;
  return hazPreg(R, mejor(porT[t], d, ver(t, d).d, rec), d);
}
function hazPreg(R, c, d, pide, rep) {
  const ks = Object.keys(c.n);
  if (!pide) { if (S.c.nom !== "libre" && S.c.nom !== "pide" && c.n[S.c.nom]) pide = S.c.nom; else if (d === "nf" || S.c.nom === "pide") pide = sortea(ks.map(k => [k, k === "sis" ? (ks.length > 1 ? .7 : 1) : 1.3])); }
  R.rec.push(c.id); return { c, d, pide: pide || null, rep, enun: d === "nf" ? c.n[pide] : c.f };
}
function apunta(q, r, medio) {
  const { c, d } = q, x = cel(c.t, d), it = S.i[c.id + "." + d] || [0, 0, 0, 0], bien = r.v > 0, t = Date.now(), repe = S.h.slice(-6).some(h => h[0] === c.id && h[1] === d && h[2]);
  if (bien) { it[0]++; it[2]++; x.a++; x.r++; if (!repe) x.p = Math.min(META, x.p + (medio ? .5 : 1)); x.m = Math.max(x.m, x.p); if (x.r >= 3 && x.d < 3) { x.d++; x.r = 0; } }
  else { it[1]++; it[2] = 0; x.f++; x.k = x.r === 0 ? (x.k || 0) + 1 : 1; x.r = 0; x.p = Math.max(0, x.p - 1.5); if (x.k >= 2 && x.d > 1) { x.d--; x.k = 0; } }
  it[3] = t; S.i[c.id + "." + d] = it; if (x.a + x.f > 40) { x.a *= .75; x.f *= .75; }
  for (const k in S.e) S.e[k].w *= .97;
  if (!bien) r.err.forEach((e, i) => { const y = S.e[e] || (S.e[e] = { n: 0, w: 0 }); y.n++; y.w += i ? .6 : 1; y.u = { id: c.id, d, p: r.pide || q.pide || "", x: String(r.txt || "").slice(0, 60) }; });
  const suma = (o, k) => { const y = o[k] || (o[k] = [0, 0]); y[bien ? 0 : 1]++; if (y[0] + y[1] > 20) { y[0] *= .7; y[1] *= .7; } };
  if (c.m && c.m.s !== "NH4") { if (bien || r.err.some(e => ["valencia", "simbolo", "cruce"].includes(e))) suma(S.el, c.m.s); }
  if (c.ac) { if (bien || r.err.some(e => ["sufijo", "metaorto", "di", "hacidos", "anion"].includes(e))) suma(S.gr, c.ac.sal); }
  S.h.push([c.id, d, bien ? 1 : 0, bien ? "" : r.err[0], t]); if (S.h.length > 150) S.h = S.h.slice(-150);
  guardar(); avisa();
}

// ---------- estado de pantalla ----------
let tab = "camino", nivel = null, R = null, EX = null, V = null, tecla = null;
const chip = (k, v, t) => `<button type="button" class="chip" data-c="${k}" data-v="${v}" aria-pressed="${String(S.c[k]) === String(v)}">${t}</button>`;
const pct = (a, f) => Math.round(a / Math.max(.01, a + f) * 100);
const anillo = (p, t) => `<span class="an" style="--p:${Math.round(p / META * 100)}" title="${t}"><b>${p >= META ? "✓" : Math.round(p / META * 100) + "%"}</b></span>`;
function render() {
  document.querySelectorAll("#tabs button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tab === tab)));
  $("#dominio").innerHTML = `<div class="t"><b>${nTipos()}</b> de ${TIPOS.length} tipos dominados · ${valDom()} de ${Object.keys(VALS).length} valencias</div><div class="pts-v"><b>${puntos()}</b><span>puntos</span></div><div class="bar"><i style="width:${nOk() / TOTAL * 100}%"></i></div>`;
  $("#dominio").hidden = !!(R || V || EX);
  $("#main").innerHTML = tab === "camino" ? (V ? htmlVal() : R ? htmlJuego() : nivel ? htmlNivel() : htmlCamino()) : tab === "practica" ? (R ? htmlJuego() : htmlPractica()) : tab === "examen" ? (EX ? htmlHoja() : htmlExamen()) : R ? htmlJuego() : htmlFallos();
  const i = $("#fRes input"); if (i && !i.readOnly && !(tecOn() && R && R.q.d === "nf")) i.focus({ preventScroll: true });
}
const arriba = () => scrollTo({ top: 0 });

// ---------- camino ----------
const GRU = { 1: ["① Compuestos binarios", "Dos elementos"], 2: ["② Compuestos ternarios", "Tres elementos"], 3: ["③ Cuaternarios y amonio", "Lo más difícil"] };
function sigNivel() { return TIPOS.find(t => DIRS.some(d => ver(t.id, d).p < META)); }
function htmlCamino() {
  const sg = sigNivel(), vd = valDom(), nv = Object.keys(VALS).length;
  return `<p class="nota">Ve en orden: cada escalón usa el anterior. En cada uno, primero lo montas con piezas, luego de nombre a fórmula y luego al revés.</p>
  <button type="button" class="card niv v0" data-val><span class="nn">0</span><span class="ntx"><b>Valencias</b><small>Sin esto no sale nada: tabla periódica interactiva</small></span><span class="an" style="--p:${Math.round(vd / nv * 100)}"><b>${vd === nv ? "✓" : vd}</b></span></button>
  ${[1, 2, 3].map(g => `<h3 class="gr">${GRU[g][0]} <small>${GRU[g][1]}</small></h3>${TIPOS.map((t, i) => t.g !== g ? "" : `<button type="button" class="card niv ${sg === t ? "sig" : ""}" data-niv="${t.id}"><span class="nn">${i + 1}</span><span class="ntx"><b>${t.n}</b><small class="fx">${sub(t.ej)}</small>${sg === t ? '<em>Te toca este</em>' : ""}</span><span class="dos">${anillo(ver(t.id, "nf").p, DN.nf)}${anillo(ver(t.id, "fn").p, DN.fn)}<small>N→F</small><small>F→N</small></span></button>`).join("")}`).join("")}
  <h3 class="gr">④ Todo mezclado <small>Como cae en el examen</small></h3><div class="acts" style="margin-top:0"><button type="button" class="btn" data-mezcla>🔀 Mezcla de todo</button><button type="button" class="btn sec" data-tab="examen">📝 Hacer un examen</button></div>`;
}
const REGLA = {
  hidmet: ["Metal + hidrógeno. Aquí el H tiene valencia −1.", "MH<sub>n</sub>", "El subíndice del H es la valencia del metal."],
  hidvol: ["Hidrógeno con los no metales menos electronegativos que él. Solo hay 7 y tienen nombre especial.", "BH<sub>3</sub> CH<sub>4</sub> SiH<sub>4</sub> NH<sub>3</sub> PH<sub>3</sub> AsH<sub>3</sub> SbH<sub>3</sub>", "Borano, metano, silano, amoniaco, fosfina, arsina y estibina."],
  halu: ["Hidrógeno (+1) con F, Cl, Br, I (−1) y S, Se, Te (−2). El H va a la izquierda.", "HX · H<sub>2</sub>X", "«…uro de hidrógeno» o «ácido …hídrico»."],
  oxmet: ["Metal + oxígeno (−2). Se cruzan las valencias y se simplifica si se puede.", "M<sub>2</sub>O<sub>n</sub>", "Con valencia 2, 4 o 6 siempre se simplifica."],
  anh: ["No metal (valencia positiva) + oxígeno. En la tradicional se llaman anhídridos y la terminación dice la valencia.", "X<sub>2</sub>O<sub>m</sub>", "CO, NO y NO<sub>2</sub> no son anhídridos: solo sistemática y Stock."],
  per: ["Metal con valencia 1 o 2 + ion peroxo (O<sub>2</sub>)²⁻.", "M<sub>2</sub>O<sub>2</sub> · MO<sub>2</sub>", "El O<sub>2</sub> no se simplifica nunca."],
  salneu: ["Metal + no metal, que usa su valencia negativa. «…uro de metal».", "M<sub>m</sub>X<sub>n</sub>", "−1: F, Cl, Br, I · −2: S, Se, Te · −3: B, N, P, As, Sb · −4: C, Si."],
  salvol: ["Dos no metales. El más electronegativo (más arriba y a la derecha) va a la derecha y usa la valencia negativa.", "X<sub>m</sub>Y<sub>n</sub>", "Se nombra primero el de la derecha: «…uro de…»."],
  hidrox: ["Metal + grupo hidróxido (OH)⁻.", "M(OH)<sub>n</sub>", "Con valencia 1 se quita el paréntesis: NaOH."],
  acido: ["Anhídrido + agua. En B, P, As y Sb: meta es + 1 H<sub>2</sub>O y orto es + 3 H<sub>2</sub>O.", "H<sub>a</sub>XO<sub>b</sub>", "Para nombrar: valencia de X = 2b − a."],
  diac: ["Dos moléculas del ácido menos una de agua. El ácido tiene que tener 2 hidrógenos o más.", "2·ácido − H<sub>2</sub>O", "Valencia de X = (2b − a) / 2. El «di» nunca va con meta."],
  oxisal: ["Se quitan todos los hidrógenos del ácido y se ponen metales. Los H quitados son la carga del grupo.", "…oso → …ito · …ico → …ato", "Hipo- y per- se mantienen: hipocloroso → hipoclorito."],
  salac: ["Se quitan solo algunos hidrógenos del ácido. Los que quedan se dicen en medio del nombre.", "ácido · diácido · triácido", "La carga son los H que se han ido, no los que quedan."],
  amonio: ["El ion amonio (NH<sub>4</sub>)⁺ hace de metal con valencia 1.", "(NH<sub>4</sub>)<sup>+</sup>", "Lleva paréntesis si hay más de uno: (NH<sub>4</sub>)<sub>2</sub>S."],
};
const EJ2 = { hidmet: "FeH3", hidvol: "NH3", halu: "H2S", oxmet: "PbO2", anh: "Cl2O5", per: "CaO2", salneu: "Fe3N2", salvol: "P3N5", hidrox: "Fe(OH)3", acido: "H3PO3", diac: "H4P2O7", oxisal: "Pb(CO3)2", salac: "Zn(HCO3)2", amonio: "(NH4)2SO4" };
const pasosHTML = (P) => `<ol class="pasos">${P.map(([t, v]) => `<li><p>${t}</p>${v ? `<div class="pv">${v}</div>` : ""}</li>`).join("")}</ol>`;
function htmlNivel() {
  const t = NT[nivel], r = REGLA[t.id], c = porF.get(EJ2[t.id]), monta = !["hidvol", "halu"].includes(t.id);
  return `<button type="button" class="lnk" data-atras>← Todos los escalones</button><div class="card"><span class="tag">Escalón ${TIPOS.indexOf(t) + 1}</span><h2 class="nt">${t.n}</h2><p class="regla">${r[0]}</p><div class="form-g">${r[1]}</div><p class="ojo">${r[2]}</p>
  <div class="acts">${monta ? `<button type="button" class="btn" data-ir="mon">🧱 Montarlo con piezas</button>` : ""}<button type="button" class="btn ${monta ? "sec" : ""}" data-ir="nf">Nombre → fórmula</button><button type="button" class="btn sec" data-ir="fn">Fórmula → nombre</button><button type="button" class="btn sec" data-ir="mix">🔀 Los dos</button></div></div>
  <div class="dosc"><div class="card"><h3>De nombre a fórmula</h3><p class="ejt">${H(principal(c))}</p>${pasosHTML(pasosNF(c))}</div><div class="card"><h3>De fórmula a nombre</h3><p class="ejt">${sub(c.f)}</p>${pasosHTML(pasosFN(c))}</div></div>`;
}

// ---------- valencias (tabla periódica) ----------
const POS = { H: [1, 1], Li: [2, 1], Be: [2, 2], Na: [3, 1], Mg: [3, 2], K: [4, 1], Ca: [4, 2], Ti: [4, 3], V: [4, 4], Cr: [4, 5], Mn: [4, 6], Fe: [4, 7], Co: [4, 8], Ni: [4, 9], Cu: [4, 10], Zn: [4, 11], Ge: [4, 13], As: [4, 14], Se: [4, 15], Br: [4, 16], B: [2, 12], C: [2, 13], N: [2, 14], O: [2, 15], F: [2, 16], Al: [3, 12], Si: [3, 13], P: [3, 14], S: [3, 15], Cl: [3, 16], Rb: [5, 1], Sr: [5, 2], Pd: [5, 9], Ag: [5, 10], Cd: [5, 11], Sn: [5, 13], Sb: [5, 14], Te: [5, 15], I: [5, 16], Cs: [6, 1], Ba: [6, 2], Pt: [6, 9], Au: [6, 10], Hg: [6, 11], Pb: [6, 13], Bi: [6, 14], Fr: [7, 1], Ra: [7, 2] };
const txtVal = (s) => { const e = VALS[s], a = e.p.map(v => "+" + v); if (e.g) a.unshift("−" + e.g); return a.join(", "); };
function nuevaVal() { const ks = Object.keys(VALS), ult = V ? V.rec : [], p = ks.filter(s => !ult.slice(-5).includes(s)).map(s => { const x = S.v[s] || {}; return [s, (x.r >= 2 ? .15 : 1) * (1 + 2 * (x.f || 0)) / VALS[s].r]; }); const s = sortea(p); V = { s, sel: new Set(), r: null, rec: [...ult, s].slice(-12), bien: V ? V.bien : 0, n: V ? V.n : 0 }; }
function htmlVal() {
  const e = VALS[V.s], r = V.r, est = (s) => { const x = S.v[s]; return !x ? "" : x.r >= 2 ? "d" : x.r > 0 ? "m" : "k"; };
  const bot = (v) => { const pon = V.sel.has(v), val = v < 0 ? e.g === -v : e.p.includes(v), cl = r ? (val ? "ok" : pon ? "ko" : "") : ""; return `<button type="button" class="vb ${cl}" data-vb="${v}" aria-pressed="${pon}" ${r ? "disabled" : ""}>${v > 0 ? "+" + v : "−" + -v}</button>`; };
  return `<button type="button" class="lnk" data-atras>← Todos los escalones</button><div class="card"><div class="ronda-t"><span class="tag">Valencias</span><span style="margin-left:auto">✅ ${V.bien} / ${V.n}</span></div>
  <div class="tp" aria-hidden="true">${Object.keys(POS).map(s => `<i class="${VALS[s].met ? "me" : "no"} ${est(s)} ${s === V.s ? "aq" : ""}" style="grid-row:${POS[s][0]};grid-column:${POS[s][1]}">${s}</i>`).join("")}</div>
  <p class="ask">Marca todas las valencias de</p><p class="prompt"><b class="fm">${V.s}</b> <small>${e.n}</small></p>
  ${e.met ? "" : `<div class="vfila"><span>Negativa</span>${[-1, -2, -3, -4].map(bot).join("")}</div>`}<div class="vfila"><span>${e.met ? "Positivas" : "Positivas"}</span>${[1, 2, 3, 4, 5, 6, 7].map(bot).join("")}</div>
  ${r ? `<div class="fb ${r === 2 ? "ok" : "ko"}">${r === 2 ? "✅ <b>Correcto.</b>" : "❌ <b>No.</b>"} ${V.s} (${e.n}): <b>${txtVal(V.s)}</b></div><div class="acts"><button type="button" class="btn" data-vsig>Siguiente →</button></div>` : `<div class="acts"><button type="button" class="btn" data-vok>Comprobar</button></div>`}
  <p class="nota" style="margin:12px 0 0">Dos aciertos seguidos y el elemento queda en verde en la tabla. Lo que fallas sale más veces.</p></div>`;
}

// ---------- practicar ----------
function htmlPractica() {
  const tt = S.c.tipos, falladas = pendientes().length;
  return `<div class="card"><div class="filt"><span class="lb">Dirección</span>${chip("dir", "mix", "🔀 Los dos")}${chip("dir", "nf", "Nombre → fórmula")}${chip("dir", "fn", "Fórmula → nombre")}</div>
  <div class="filt"><span class="lb">Orden</span>${chip("orden", "mez", "🔀 Mezclados")}${chip("orden", "ord", "1·2·3 En orden")}</div>
  <div class="filt"><span class="lb">Responder</span>${chip("resp", "esc", "✍️ Escribir")}${chip("resp", "opc", "🔘 Con opciones")}${chip("resp", "mon", "🧱 Montar")}</div>
  <div class="filt"><span class="lb">Al nombrar</span>${chip("nom", "libre", "La que quieras")}${chip("nom", "pide", "Que me pida una")}${chip("nom", "sis", "Sistemática")}${chip("nom", "stock", "Stock")}${chip("nom", "trad", "Tradicional")}</div>
  <div class="filt tip"><span class="lb">Qué entra</span><button type="button" class="chip" data-todos>${tt.length === TIPOS.length ? "Quitar todos" : "Poner todos"}</button>${TIPOS.map(t => `<button type="button" class="chip" data-tipo="${t.id}" aria-pressed="${tt.includes(t.id)}">${t.n.replace(/ \(.*/, "")}</button>`).join("")}</div>
  <div class="acts"><button type="button" class="btn" data-empieza>Empezar</button>${falladas ? `<button type="button" class="btn sec" data-foco="falladas">🔁 Repetir solo las falladas (${falladas})</button>` : ""}</div></div>
  <p class="nota">${S.c.orden === "ord" ? "En orden: 3 compuestos de cada tipo, del más fácil al más difícil." : "Mezclados: el juego elige según lo que peor llevas. Lo que fallas vuelve a los pocos ejercicios."} Al acertar 3 seguidos sube la dificultad de ese tipo. Con opciones cuenta la mitad.</p>`;
}
const pendientes = () => Object.keys(S.i).filter(k => S.i[k][1] > 0 && S.i[k][2] < 1 && porF.has(k.replace(/\.(nf|fn)$/, ""))).sort((a, b) => S.i[b][3] - S.i[a][3]).map(k => ({ id: k.slice(0, -3), d: k.slice(-2) }));
function ronda(cfg, meta) {
  R = { cfg: { tipos: S.c.tipos, dir: S.c.dir, orden: S.c.orden, foco: null, resp: S.c.resp, ...cfg }, n: 0, nuevas: 0, bien: 0, rec: S.h.slice(-4).map(h => h[0]), cola: [], fallos: [], p0: puntos(), desde: tab };
  if (R.cfg.foco) R.cfg.tipos = CONF.tipos;
  if (R.cfg.foco === "falladas") { R.falladas = pendientes().slice(0, 15); meta = R.falladas.length; }
  R.meta = meta || (R.cfg.orden === "ord" ? R.cfg.tipos.length * 3 : 12); nuevaPreg();
}
function nuevaPreg() {
  R.r = null; R.q = R.n >= R.meta && !R.cola.length ? null : siguiente(R); if (!R.q && R.cola.length) { R.cola[0].cuando = 0; R.q = siguiente(R); }
  const q = R.q; if (!q) return; R.op = null; R.mo = null; let m = R.cfg.resp; if (m === "mon" && (q.d === "fn" || ["hidvol", "halu"].includes(q.c.t))) m = "esc"; q.modo = m;
  if (m === "opc") R.op = azar([q.c, ...parecidos(q.c, q.d)]);
  if (m === "mon") R.mo = iniMonta(q.c);
}
const tecOn = () => S.c.tec == null ? matchMedia("(pointer:coarse)").matches : S.c.tec;
const FILAS = [["Metales", "Li Na K Rb Cs Fr Be Mg Ca Sr Ba Ra Ti V Cr Mn Fe Co Ni Pd Pt Cu Ag Au Zn Cd Hg Al Ge Sn Pb Bi"], ["No metales", "H B C N O F Si P S Cl As Se Br Sb Te I"]];
const teclado = () => `<div class="tec" aria-label="Teclado químico"><div class="tf nums">${["1", "2", "3", "4", "5", "6", "7"].map(x => `<button type="button" data-t="${x}"><sub>${x}</sub></button>`).join("")}<button type="button" data-t="(">(</button><button type="button" data-t=")">)</button><button type="button" data-t="←" class="bo" aria-label="Borrar">⌫</button></div>${FILAS.map(([n, s], i) => `<div class="tf ${i ? "no" : "me"}">${s.split(" ").map(x => `<button type="button" data-t="${x}">${x}</button>`).join("")}</div>`).join("")}</div>`;
function htmlEnun(q) { return q.d === "nf" ? `<p class="ask">Escribe la fórmula de${q.pide === "sis" ? " (nombre en <b>sistemática</b>)" : ""}</p><p class="prompt">${H(q.enun)}</p>` : `<p class="ask">Nombra${q.pide && Object.keys(q.c.n).length > 1 ? ` en nomenclatura <b>${window.FQ.NOMBRE_N[q.pide]}</b>` : Object.keys(q.c.n).length > 1 ? " (vale cualquier nomenclatura)" : ""}</p><p class="prompt fm">${sub(q.c.f)}</p>`; }
function htmlJuego() {
  if (!R.q) return htmlFin();
  const q = R.q, r = R.r, c = q.c; let cuerpo;
  if (q.modo === "opc") cuerpo = `<div class="opts">${R.op.map((o, k) => `<button type="button" data-op="${k}" class="${r ? (o === c ? "ok" : r.el === k ? "ko" : "") : ""}" ${r ? "disabled" : ""}>${q.d === "nf" ? sub(o.f) : H(q.pide && o.n[q.pide] || principal(o))}</button>`).join("")}</div>`;
  else if (q.modo === "mon") cuerpo = htmlMonta(q, r);
  else { const tk = q.d === "nf" && tecOn(); cuerpo = `<form class="inp" id="fRes" autocomplete="off"><input name="r" class="${r ? (r.v ? "ok" : "ko") : ""}" ${tk ? 'inputmode="none"' : ""} placeholder="${q.d === "nf" ? "Fe2(SO4)3" : "Escribe el nombre…"}" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Tu respuesta" ${r ? "readonly" : ""} value="${r ? H(r.txt) : ""}"><button class="btn" ${r ? "disabled" : ""}>Comprobar</button></form>
    ${q.d === "nf" ? `<div class="prev" id="prev" aria-hidden="true">${r ? sub(H(r.txt)) : ""}</div>` : ""}${!r ? `<div class="acts" style="margin-top:4px">${q.d === "nf" ? `<button type="button" class="lnk" data-tec>⌨️ ${tk ? "Quitar" : "Poner"} teclado químico</button>` : ""}<button type="button" class="lnk" data-nose>No lo sé</button></div>${tk ? teclado() : ""}` : ""}`; }
  let fb = "";
  if (r) {
    const otros = Object.keys(c.n).map(k => c.n[k]).concat(c.otros || []);
    if (r.v) fb = `<div class="fb ${r.v === 2 ? "ok" : "casi"}">${r.v === 2 ? "✅ <b>Correcto.</b>" : `🟡 <b>Bien.</b> ${H(r.nota)}`} <span class="sol"><b class="fm">${sub(c.f)}</b> ${H(otros.join(" · "))}</span></div>`;
    else fb = `<div class="fb ko">❌ <b>${H(ERR[r.err[0]][0])}.</b> ${r.msg}<span class="sol">Era <b class="${q.d === "nf" ? "fm" : ""}">${q.d === "nf" ? sub(c.f) : H(q.pide ? c.n[q.pide] : otros.join(" · "))}</b></span></div>`;
    fb += `<details class="como" ${r.v ? "" : "open"}><summary>Cómo se hace</summary>${pasosHTML(q.d === "nf" ? pasosNF(c, q.pide) : pasosFN(c))}</details>
    <div class="acts"><button type="button" class="btn" data-sig>${R.n >= R.meta && !R.cola.length ? "Ver resultado" : "Siguiente →"}</button>${!r.v && q.modo === "esc" && r.txt ? `<button type="button" class="btn sec" data-errata>Ha sido una errata: cuenta como bien</button>` : ""}</div>`;
  }
  const t = Math.min(100, R.n / R.meta * 100);
  return `<div class="card juego"><div class="ronda-t"><button type="button" class="lnk" data-salir>✕ Salir</button><div class="rb"><i style="width:${t}%"></i></div><span>${Math.min(R.n + (r ? 0 : 1), R.meta)}/${R.meta} · ✅ ${R.bien}</span></div>
  <span class="tag">${H(NT[c.t].n)}</span>${q.rep ? ' <span class="tag rep">🔁 La fallaste antes</span>' : ""}<span class="difs" title="Dificultad">${"●".repeat(c.dif)}${"○".repeat(3 - c.dif)}</span>${htmlEnun(q)}${cuerpo}${fb}</div>`;
}
function responder(r, medio) {
  const q = R.q; r.pide = q.pide; R.r = r; R.n++; R.antes = JSON.stringify({ n: S.n, e: S.e, el: S.el, gr: S.gr, i: S.i, h: S.h }); R.medio = medio;
  apunta(q, r, medio); if (r.v) R.bien++; else { R.fallos.push({ q, r }); R.cola.push({ id: q.c.id, d: q.d, pide: q.pide, cuando: R.n + 3 }); if (q.rep) R.cola.pop(); else if (R.cfg.foco !== "falladas") R.meta++; else R.meta++; }
  render(); const f = $(".fb"); if (f && f.getBoundingClientRect().bottom > innerHeight) f.scrollIntoView({ block: "center" });
}
function htmlFin() {
  const p = R.bien / R.n, por = {}; R.fallos.forEach(f => f.r.err.slice(0, 1).forEach(e => (por[e] = por[e] || []).push(f)));
  const L2 = Object.entries(por).sort((a, b) => b[1].length - a[1].length), g = puntos() - R.p0;
  return `<div class="card fin"><h2>${p === 1 ? "¡Perfecto! 🎉" : p >= .7 ? "¡Muy bien! 💪" : "Vamos poco a poco 📚"}</h2><p class="big">${R.bien} / ${R.n}</p>${g > 0 ? `<p class="mas">+${g} punto${g > 1 ? "s" : ""} para el ranking</p>` : ""}
  ${L2.length ? `<h3>En qué has fallado</h3><ul class="erl">${L2.map(([e, v]) => `<li><b>${ERR[e][0]}</b> <span class="nx">×${v.length}</span><small>${ERR[e][1]}</small></li>`).join("")}</ul>` : "<p>Ni un fallo en esta ronda.</p>"}
  <div class="acts">${L2.length && L2[0][0] !== "blanco" && L2[0][0] !== "otro" ? `<button type="button" class="btn" data-foco="err:${L2[0][0]}">Practicar «${ERR[L2[0][0]][0].replace(/ \(.*/, "")}»</button>` : ""}<button type="button" class="btn ${L2.length ? "sec" : ""}" data-otra>Otra ronda</button><button type="button" class="btn sec" data-salir>Terminar</button></div></div>`;
}

// ---------- montar con piezas ----------
function iniMonta(c) {
  if (c.ac && !c.m) return { ac: 1, v: null, w: null, di: 0 };
  const g = c.ac ? azar([...new Set([c.a.f, ...parecidos(c, "nf", 12).filter(u => u.ac && u.a).map(u => u.a.f)])].slice(0, 4)) : null;
  return { v: c.m.vals.length === 1 ? c.m.v : null, g: g ? null : c.a.f, op: g, a: 1, b: 1 };
}
const cargaG = (f) => { const c = L.find(x => x.a && x.a.f === f && x.t !== "per") || L.find(x => x.a && x.a.f === f); return c.a; };
function montaF(c, m) {
  if (m.ac) { if (!m.v) return ""; const w = m.w || 1, s = c.ac.s, par = m.v % 2 === 0; let h = par && w === 1 ? 2 : par ? 2 * w : w, o = par ? m.v / 2 + w : (m.v + w) / 2, x = 1; if (m.di) { h = 2 * h - 2; o = 2 * o - 1; x = 2; } return (h ? "H" + (h > 1 ? h : "") : "") + s + (x > 1 ? x : "") + "O" + (o > 1 ? o : ""); }
  if (!m.g) return ""; const gr = (f, n, p) => n === 1 ? f : p ? `(${f})${n}` : f + n; const a = cargaG(m.g);
  return c.t === "per" ? gr(c.m.s, m.a, 0) + (m.b === 1 ? "O2" : "O" + 2 * m.b) : gr(c.m.s, m.a, c.m.poli) + gr(m.g, m.b, a.poli);
}
function htmlMonta(q, r) {
  const c = q.c, m = R.mo, dis = r ? "disabled" : "", f = montaF(c, m), op = (k, v, t, on) => `<button type="button" class="vb" data-m="${k}" data-mv="${v}" aria-pressed="${on}" ${dis}>${t}</button>`; let h;
  if (m.ac) {
    const T = TERM[c.ac.s], v = m.v, ox = v ? (v % 2 ? c.ac.s + "2O" + (v > 1 ? v : "") : c.ac.s + "O" + (v / 2 > 1 ? v / 2 : "")) : "";
    h = `<div class="mp"><b>1. Valencia de ${c.ac.s}</b><div class="vfila">${Object.keys(VALS[c.ac.s] ? Object.fromEntries((VALS[c.ac.s].p || []).map(x => [x, 1])) : T).map(x => op("v", x, "+" + x, v === +x)).join("")}</div></div>
    <div class="mp"><b>2. ¿Cuánta agua?</b><div class="vfila">${op("w", 1, "+ 1 H<sub>2</sub>O", m.w === 1)}${op("w", 3, "+ 3 H<sub>2</sub>O", m.w === 3)}</div></div>
    <div class="mp"><b>3. ¿Es un diácido?</b><div class="vfila">${op("di", 0, "No", !m.di)}${op("di", 1, "Sí: ×2 − H<sub>2</sub>O", !!m.di)}</div></div>
    <div class="mres">${v ? `<b class="fm">${sub(ox)}</b> + ${m.w === 3 ? "3 " : ""}H<sub>2</sub>O${m.di ? " <em>(×2 − H<sub>2</sub>O)</em>" : ""} → <b class="fm g">${sub(f)}</b>` : "Elige la valencia"}</div>`;
    if (!r) h += `<div class="acts"><button type="button" class="btn" data-mok ${v && m.w ? "" : "disabled"}>Comprobar</button></div>`;
  } else {
    const a = m.g && cargaG(m.g), pos = (m.v || 0) * m.a, neg = a ? a.v * m.b : 0, bl = (n, v, t, cl) => `<div class="bls ${cl}">${v ? Array.from({ length: n }, () => `<span style="flex:${v}"><i>${sub(t)}<sup>${v > 1 ? v : ""}${cl === "mas" ? "+" : "−"}</sup></i></span>`).join("") : ""}</div>`;
    const paso = (k, n) => `<span class="stp"><button type="button" data-st="${k}" data-d="-1" ${dis} aria-label="Quitar">−</button><b>${n}</b><button type="button" data-st="${k}" data-d="1" ${dis} aria-label="Añadir">+</button></span>`, W = Math.max(pos, neg, 1);
    h = `${c.m.vals.length > 1 ? `<div class="mp"><b>Valencia de ${c.m.s}</b><div class="vfila">${c.m.vals.map(x => op("v", x, "+" + x, m.v === x)).join("")}</div></div>` : ""}${m.op ? `<div class="mp"><b>Grupo que toca</b><div class="vfila">${m.op.map(x => op("g", x, ion(x, cargaG(x).v, "−"), m.g === x)).join("")}</div></div>` : ""}
    ${m.v && a ? `<div class="mp"><b>Pon piezas hasta que las dos filas midan lo mismo</b><div class="bal"><div class="fil"><div style="width:${pos / W * 100}%">${bl(m.a, m.v, c.m.s, "mas")}</div></div>${paso("a", m.a)}<div class="fil"><div style="width:${neg / W * 100}%">${bl(m.b, a.v, m.g, "men")}</div></div>${paso("b", m.b)}</div><p class="cg ${pos === neg ? "eq" : ""}">Cargas: +${pos} y −${neg} ${pos === neg ? "· equilibrado ✓" : "· no cuadran"}</p></div>` : ""}<div class="mres">${m.v && a ? `<b class="fm g">${sub(f)}</b>` : "Elige las piezas"}</div>`;
    if (!r) h += `<div class="acts"><button type="button" class="btn" data-mok ${m.v && a ? "" : "disabled"}>Comprobar</button></div>`;
  }
  return h;
}

// ---------- examen ----------
const PESO_EX = { hidmet: 1, hidvol: .6, halu: .8, oxmet: 1, anh: 1.4, per: 1.2, salneu: 1.6, salvol: 1, hidrox: 1, acido: 3, diac: 1.4, oxisal: 4.5, salac: 3, amonio: 1.6 };
let relojEx = null;
function htmlExamen() {
  const h = S.ex.slice(-12);
  return `<div class="card"><h2 class="nt">Examen de prueba</h2><p class="regla">Una hoja como la de clase: la mitad para formular y la otra mitad para nombrar, todo mezclado y sin pistas. Se corrige al entregar.</p>
  <div class="filt"><span class="lb">Compuestos</span>${chip("exN", 10, "10")}${chip("exN", 20, "20")}${chip("exN", 30, "30")}</div>
  <div class="filt"><span class="lb">Qué cae</span>${chip("exQue", "clase", "Todo, como en clase")}${chip("exQue", "flojo", "Lo que peor llevo")}${chip("exQue", "tipos", `Mis tipos (${S.c.tipos.length})`)}</div>
  <div class="filt"><span class="lb">Tiempo</span>${chip("exT", 0, "Sin límite")}${chip("exT", 60, "1 min por compuesto")}${chip("exT", 40, "40 s por compuesto")}</div>
  <div class="acts"><button type="button" class="btn" data-exini>Empezar el examen</button></div></div>
  ${h.length ? `<div class="card"><h3>Tus notas</h3><div class="notas">${h.map(x => `<span title="${new Date(x.t).toLocaleDateString("es-ES")} · ${x.n} compuestos"><i class="${x.nota >= 5 ? "" : "sus"}" style="height:${Math.max(4, x.nota * 10)}%"></i><b>${String(x.nota).replace(".", ",")}</b></span>`).join("")}</div></div>` : ""}`;
}
function hazExamen() {
  const N = +S.c.exN, tipos = S.c.exQue === "tipos" ? S.c.tipos : CONF.tipos, falso = { rec: [] }, qs = [], rec = new Set(), grs = new Set(), quota = {};
  for (const d of DIRS) for (let i = 0; i < N / 2; i++) {
    const t = sortea(tipos.map(t => [t, (S.c.exQue === "flojo" ? pesoCasilla(t, d) * 2 : PESO_EX[t]) / (1 + 2.2 * (quota[t] || 0) / PESO_EX[t])])); quota[t] = (quota[t] || 0) + 1;
    let c = null; for (let k = 0; k < 6; k++) { const x = S.c.exQue === "flojo" ? mejor(porT[t], d, 3, rec) : mejor(porT[t], d, [1, 2, 2, 3][Math.floor(Math.random() * 4)], rec); c = x; if (!x.ac || !grs.has(x.ac.sal)) break; rec.add(x.id); }
    rec.add(c.id); if (c.ac) grs.add(c.ac.sal); const ks = Object.keys(c.n), p = d === "nf" ? (c.n.trad && Math.random() < .7 ? "trad" : c.n.stock && Math.random() < .75 ? "stock" : ks[Math.floor(Math.random() * ks.length)]) : null;
    qs.push({ c, d, pide: p, enun: d === "nf" ? c.n[p] : c.f, txt: "" });
  }
  EX = { qs, fin: 0, t0: Date.now(), lim: +S.c.exT * N * 1000 }; clearInterval(relojEx); relojEx = setInterval(tic, 1000);
}
function tic() { if (!EX || EX.fin) return clearInterval(relojEx); const e = $("#reloj"); const t = EX.lim ? EX.lim - (Date.now() - EX.t0) : Date.now() - EX.t0; if (e) { e.textContent = mmss(t); e.classList.toggle("poco", !!EX.lim && t < 60000); } if (EX.lim && t <= 0) entregar(); }
const mmss = (t) => { t = Math.max(0, Math.round(t / 1000)); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); };
function entregar() {
  leeHoja(); clearInterval(relojEx); EX.dur = Date.now() - EX.t0; let p = 0;
  EX.qs.forEach(q => { q.r = q.d === "nf" ? corrigeF(q.c, q.txt, q.pide) : corrigeN(q.c, q.txt); q.r.txt = q.txt; if (q.r.v) p++; apunta(q, q.r); });
  EX.fin = 1; EX.bien = p; EX.nota = Math.round(p / EX.qs.length * 100) / 10; S.ex.push({ t: Date.now(), n: EX.qs.length, nota: EX.nota }); S.ex = S.ex.slice(-30); guardar(); avisa(); render(); arriba();
}
const leeHoja = () => document.querySelectorAll("[data-ex]").forEach(i => { EX.qs[+i.dataset.ex].txt = i.value; });
function htmlHoja() {
  const f = EX.fin, mit = EX.qs.length / 2, fila = (q, i) => { const r = q.r; return `<li><div class="hq ${q.d === "fn" ? "fm" : ""}">${q.d === "nf" ? H(q.enun) + (q.pide === "sis" ? " <small>(sistemática)</small>" : "") : sub(q.c.f)}</div>${f ? `<div class="hr ${r.v ? "ok" : "ko"}"><span class="mia">${q.txt ? (q.d === "nf" ? sub(H(q.txt)) : H(q.txt)) : "—"}</span>${r.v ? '<b class="rj">✓</b>' : `<b class="rj">✗ ${q.d === "nf" ? sub(q.c.f) : H(principal(q.c))}</b><small>${H(ERR[r.err[0]][0].replace(/ \(.*/, ""))}. ${r.msg}</small>`}${r.v ? "" : `<details class="como"><summary>Cómo se hace</summary>${pasosHTML(q.d === "nf" ? pasosNF(q.c, q.pide) : pasosFN(q.c))}</details>`}</div>` : `<div class="hi"><input data-ex="${i}" value="${H(q.txt)}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Respuesta ${i + 1}">${q.d === "nf" ? `<span class="hp fm" data-hp="${i}">${sub(H(q.txt))}</span>` : ""}</div>`}</li>`; };
  const por = {}; if (f) EX.qs.forEach(q => { if (!q.r.v) por[q.r.err[0]] = (por[q.r.err[0]] || 0) + 1; }); const pe = Object.entries(por).sort((a, b) => b[1] - a[1]);
  const mitad = (d) => { const x = EX.qs.filter(q => q.d === d); return x.filter(q => q.r.v).length + " de " + x.length; };
  return `<div class="hoja"><div class="hcab"><div><b>Química · Formulación inorgánica</b><small>1.º Bachillerato</small></div>${f ? `<span class="nota-r">${String(EX.nota).replace(".", ",")}</span>` : `<span id="reloj">${mmss(EX.lim || 0)}</span>`}</div>
  ${f ? `<div class="res"><p><b>Formular:</b> ${mitad("nf")} · <b>Nombrar:</b> ${mitad("fn")} · Tiempo: ${mmss(EX.dur)}</p>${pe.length ? `<p><b>Tus errores:</b> ${pe.map(([e, n]) => `${H(ERR[e][0].replace(/ \(.*/, ""))} (${n})`).join(", ")}.</p>` : "<p>Sin un solo error. Así, al examen de verdad.</p>"}<div class="acts">${pe.length ? `<button type="button" class="btn" data-foco="falladas">🔁 Practicar las falladas</button>` : ""}<button type="button" class="btn sec" data-exini>Otro examen</button><button type="button" class="btn sec" data-exsal>Salir</button></div></div>` : ""}
  <h3>1. Escribe la fórmula</h3><ol class="hl">${EX.qs.slice(0, mit).map((q, i) => fila(q, i)).join("")}</ol><h3>2. Nombra los compuestos</h3><ol class="hl" start="${mit + 1}">${EX.qs.slice(mit).map((q, i) => fila(q, i + mit)).join("")}</ol>
  ${f ? "" : `<div class="acts"><button type="button" class="btn" data-entrega>Entregar</button><button type="button" class="btn sec" data-exsal>Dejarlo</button></div><p class="nota" id="faltan" hidden></p>`}</div>`;
}

// ---------- mis fallos ----------
function htmlFallos() {
  const n = S.h.length; if (n < 5) return `<div class="card fin"><h2>Aún no hay datos</h2><p>Contesta unos cuantos compuestos y aquí verás qué tipo llevas peor, qué error repites y con qué elementos te lías.</p><div class="acts"><button type="button" class="btn" data-mezcla>Empezar con una mezcla</button></div></div>`;
  const ac = S.h.slice(-50), bien = ac.filter(x => x[2]).length, errs = Object.entries(S.e).filter(([k, x]) => x.w > .15).sort((a, b) => b[1].w - a[1].w), mx = errs.length ? errs[0][1].w : 1;
  const D = DIRS.map(d => { const x = ac.filter(h => h[1] === d); return [d, x.length, x.filter(h => h[2]).length / Math.max(1, x.length)]; });
  const cs = TIPOS.flatMap(t => DIRS.map(d => [t, d, ver(t.id, d)])).filter(([, , x]) => x.a + x.f >= 2).map(([t, d, x]) => [t, d, x.f / (x.a + x.f)]).sort((a, b) => b[2] - a[2]), peor = cs[0] && cs[0][2] > 0 ? cs[0] : null;
  const fra = []; if (errs[0]) fra.push(`Tu error más repetido es <b>${ERR[errs[0][0]][0].toLowerCase()}</b>.`); if (peor) fra.push(`Donde más fallas es en <b>${peor[0].n.toLowerCase()}</b>, de ${DN[peor[1]].toLowerCase()}.`);
  if (D[0][1] >= 5 && D[1][1] >= 5 && Math.abs(D[0][2] - D[1][2]) > .12) fra.push(`Llevas peor <b>${D[0][2] < D[1][2] ? "formular" : "nombrar"}</b> (${Math.round(Math.min(D[0][2], D[1][2]) * 100)} %) que ${D[0][2] < D[1][2] ? "nombrar" : "formular"} (${Math.round(Math.max(D[0][2], D[1][2]) * 100)} %).`);
  const flo = (o) => Object.entries(o).filter(([, x]) => x[1] >= .6).map(([k, x]) => [k, x[1] / (x[0] + x[1]), x[1]]).sort((a, b) => b[1] * Math.min(3, b[2]) - a[1] * Math.min(3, a[2])).slice(0, 8);
  const ej = (e) => { const u = S.e[e].u, c = u && porF.get(u.id); if (!c) return ""; return `<small class="eje">Lo último: ${u.d === "nf" ? H(c.n[u.p] || principal(c)) : sub(c.f)} → pusiste <s>${u.x ? (u.d === "nf" ? sub(H(u.x)) : H(u.x)) : "nada"}</s>, era <b>${u.d === "nf" ? sub(c.f) : H(c.n[u.p] || principal(c))}</b></small>`; };
  const col = (x) => { const m = x.a + x.f; if (!m) return "nada"; const p = x.a / m; return p >= .85 ? "c4" : p >= .65 ? "c3" : p >= .4 ? "c2" : "c1"; }, pen = pendientes(), els = flo(S.el), grs = flo(S.gr);
  return `<div class="card diag"><h2 class="nt">Qué te está fallando</h2><p class="regla">${fra.join(" ") || "De momento no fallas casi nada. Sube el nivel con la mezcla o el examen."}</p><p class="nota" style="margin:0">Últimas ${ac.length} respuestas: ${bien} bien (${Math.round(bien / ac.length * 100)} %).</p>
  <div class="acts"><button type="button" class="btn" data-mezcla>Practicar lo que peor llevo</button>${pen.length ? `<button type="button" class="btn sec" data-foco="falladas">🔁 Repetir las falladas (${pen.length})</button>` : ""}</div></div>
  ${errs.length ? `<div class="card"><h3>Tus errores, de más a menos</h3><ul class="erb">${errs.slice(0, 7).map(([e, x]) => `<li><div class="ec"><b>${ERR[e][0]}</b><span class="nx">${x.n} ${x.n === 1 ? "vez" : "veces"}</span></div><div class="bar"><i style="width:${Math.max(6, x.w / mx * 100)}%"></i></div><small>${ERR[e][1]}</small>${ej(e)}${["blanco", "otro", "nomen"].includes(e) ? "" : `<button type="button" class="lnk" data-foco="err:${e}">Practicar solo esto →</button>`}</li>`).join("")}</ul></div>` : ""}
  <div class="card"><h3>Por tipo de compuesto</h3><table class="map"><thead><tr><th></th><th>Nombre → fórmula</th><th>Fórmula → nombre</th></tr></thead><tbody>${TIPOS.map(t => `<tr><th>${t.n.replace(/ \(.*/, "")}</th>${DIRS.map(d => { const x = ver(t.id, d); return `<td><button type="button" class="${col(x)}" data-solo="${t.id}.${d}">${x.a + x.f ? pct(x.a, x.f) + " %" : "—"}</button></td>`; }).join("")}</tr>`).join("")}</tbody></table><p class="nota" style="margin:8px 0 0">Toca una casilla para practicar justo eso.</p></div>
  ${els.length || grs.length ? `<div class="card"><h3>Con qué te lías</h3>${els.length ? `<div class="filt"><span class="lb">Elementos</span>${els.map(([s]) => `<button type="button" class="chip" data-foco="el:${s}"><b>${s}</b> ${VALS[s] ? txtVal(s) : ""}</button>`).join("")}</div>` : ""}${grs.length ? `<div class="filt"><span class="lb">Grupos</span>${grs.map(([s]) => { const a = AC.find(x => x.sal === s); return `<span class="chip fijo">${s} ${ion(a.cent, a.H, "−")}</span>`; }).join("")}</div>` : ""}</div>` : ""}
  ${pen.length ? `<div class="card"><h3>Falladas que tienes pendientes</h3><ul class="pend">${pen.slice(0, 14).map(x => { const c = porF.get(x.id); return `<li><b class="fm">${sub(c.f)}</b> <span>${H(principal(c))}</span></li>`; }).join("")}</ul></div>` : ""}`;
}

// ---------- eventos ----------
const salir = () => { const d = R && R.desde; R = null; V = null; if (d) tab = d; render(); arriba(); };
document.addEventListener("click", (e) => {
  const t = e.target.closest("button"); if (!t || t.disabled) return; const D = t.dataset, h = (a) => t.hasAttribute(a);
  if (t.id === "go") { $("#start").hidden = true; $("#app").hidden = false; render(); return; }
  if (D.tab) { if (EX && !EX.fin && tab === "examen") leeHoja(); if (EX && EX.fin && D.tab !== "examen") EX = null; tab = D.tab; R = null; V = null; nivel = null; render(); arriba(); return; }
  if (D.c) { S.c[D.c] = /^\d+$/.test(D.v) ? +D.v : D.v; guardar(); render(); return; }
  if (D.tipo) { const i = S.c.tipos.indexOf(D.tipo); if (i >= 0) S.c.tipos.splice(i, 1); else S.c.tipos = TIPOS.map(x => x.id).filter(x => x === D.tipo || S.c.tipos.includes(x)); guardar(); render(); return; }
  if (h("data-todos")) { S.c.tipos = S.c.tipos.length === TIPOS.length ? [] : TIPOS.map(x => x.id); guardar(); render(); return; }
  if (h("data-empieza")) { if (!S.c.tipos.length) { t.textContent = "Elige al menos un tipo"; return; } ronda({}); render(); arriba(); return; }
  if (h("data-val")) { nuevaVal(); render(); arriba(); return; }
  if (D.niv) { nivel = D.niv; render(); arriba(); return; }
  if (h("data-atras")) { nivel = null; V = null; render(); arriba(); return; }
  if (D.ir) { ronda({ tipos: [nivel], orden: "mez", dir: D.ir === "mon" ? "nf" : D.ir, resp: D.ir === "mon" ? "mon" : S.c.resp === "opc" ? "opc" : "esc" }, 8); render(); arriba(); return; }
  if (h("data-mezcla")) { ronda({ tipos: CONF.tipos, orden: "mez", dir: "mix", resp: S.c.resp === "opc" ? "opc" : "esc" }, 15); render(); arriba(); return; }
  if (D.foco) { if (EX && EX.fin) EX = null; if (tab === "examen") tab = "fallos"; ronda({ foco: D.foco, dir: "mix", resp: S.c.resp === "opc" ? "opc" : "esc" }); render(); arriba(); return; }
  if (D.solo) { const [a, b] = D.solo.split("."); ronda({ tipos: [a], dir: b, orden: "mez", resp: "esc" }, 8); render(); arriba(); return; }
  if (h("data-salir")) return salir();
  if (h("data-otra")) { const c = R.cfg, d = R.desde, m = c.foco || c.orden === "ord" ? 0 : c.tipos.length === 1 ? 8 : 12; ronda(c.foco === "falladas" && !pendientes().length ? { foco: null } : c, m); R.desde = d; render(); arriba(); return; }
  if (h("data-sig")) { nuevaPreg(); render(); arriba(); return; }
  if (h("data-errata")) { Object.assign(S, JSON.parse(R.antes)); R.fallos.pop(); const k = R.cola.findIndex(x => x.id === R.q.c.id && x.d === R.q.d); if (k >= 0) { R.cola.splice(k, 1); R.meta--; } const r = { v: 1, err: [], nota: "Lo cuento como errata.", txt: R.r.txt }; apunta(R.q, r, true); R.bien++; R.r = r; render(); return; }
  if (h("data-nose")) { responder({ v: 0, err: ["blanco"], msg: "Míralo paso a paso; volverá a salir.", txt: "" }); return; }
  if (h("data-tec")) { const i = $("#fRes input"), v = i.value; S.c.tec = !tecOn(); guardar(); render(); const j = $("#fRes input"); j.value = v; $("#prev").innerHTML = sub(H(v)); return; }
  if (D.t) { const i = $("#fRes input"); i.value = D.t === "←" ? i.value.replace(/([A-Z][a-z]?|.)$/, "") : i.value + D.t; $("#prev").innerHTML = sub(H(i.value)); return; }
  if (D.op) { const k = +D.op, o = R.op[k], q = R.q, r = o === q.c ? { v: 2, err: [] } : q.d === "nf" ? corrigeF(q.c, o.f, q.pide) : corrigeN(q.c, q.pide && o.n[q.pide] || principal(o)); r.el = k; r.txt = q.d === "nf" ? o.f : principal(o); responder(r, true); return; }
  if (D.m) { R.mo[D.m] = D.m === "g" ? D.mv : +D.mv; render(); return; }
  if (D.st) { R.mo[D.st] = Math.min(12, Math.max(1, R.mo[D.st] + +D.d)); render(); return; }
  if (h("data-mok")) { const c = R.q.c, m = R.mo, f = montaF(c, m); let r = corrigeF(c, f, R.q.pide); if (!r.v && !m.ac && m.v === c.m.v && m.g === c.a.f && m.v * m.a !== c.a.v * m.b) r = { v: 0, err: ["cruce"], msg: "Las piezas son esas, pero las cargas no suman lo mismo." }; r.txt = f; responder(r, true); return; }
  if (D.vb) { const v = +D.vb; if (V.sel.has(v)) V.sel.delete(v); else V.sel.add(v); render(); return; }
  if (h("data-vok")) { const x = VALS[V.s], b = [...x.p, ...(x.g ? [-x.g] : [])], ok = b.length === V.sel.size && b.every(v => V.sel.has(v)), y = S.v[V.s] || (S.v[V.s] = { r: 0, m: 0, f: 0 }); if (ok) { y.r++; y.m = Math.max(y.m, y.r); y.f = Math.max(0, y.f - .5); V.bien++; } else { y.r = 0; y.f = Math.min(4, y.f + 1); } V.n++; V.r = ok ? 2 : 1; guardar(); avisa(); render(); return; }
  if (h("data-vsig")) { nuevaVal(); render(); return; }
  if (h("data-exini")) { if (S.c.exQue === "tipos" && !S.c.tipos.length) S.c.tipos = [...CONF.tipos]; hazExamen(); render(); arriba(); return; }
  if (h("data-exsal")) { EX = null; clearInterval(relojEx); render(); arriba(); return; }
  if (h("data-entrega")) { leeHoja(); const v = EX.qs.filter(q => !q.txt.trim()).length, f = $("#faltan"); if (v && f.hidden) { f.hidden = false; f.textContent = `Te quedan ${v} sin contestar. Pulsa «Entregar» otra vez si quieres entregarlo así.`; return; } entregar(); return; }
});
document.addEventListener("submit", (e) => { if (e.target.id !== "fRes") return; e.preventDefault(); if (!R || R.r) return; const x = e.target.r.value; if (!x.trim()) return; const q = R.q, r = q.d === "nf" ? corrigeF(q.c, x, q.pide) : corrigeN(q.c, x, q.pide); r.txt = x; responder(r); });
document.addEventListener("input", (e) => { if (e.target.closest("#fRes") && $("#prev")) $("#prev").innerHTML = sub(H(e.target.value)); if (e.target.dataset.ex) { const p = document.querySelector(`[data-hp="${e.target.dataset.ex}"]`); if (p) p.innerHTML = sub(H(e.target.value)); } });
document.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  if (e.target.dataset && e.target.dataset.ex) { e.preventDefault(); const n = document.querySelector(`[data-ex="${+e.target.dataset.ex + 1}"]`); if (n) n.focus(); return; }
  if (e.target.closest && e.target.closest("button,summary,a")) return;
  const b = document.querySelector("[data-sig],[data-vsig]"); if (b) { e.preventDefault(); b.click(); }
});
if (/^#(practica|examen|fallos|camino)$/.test(location.hash)) { tab = location.hash.slice(1); $("#start").hidden = true; $("#app").hidden = false; render(); }
document.addEventListener("click", function (e) { const a = e.target.closest && e.target.closest("a.vback1"); if (!a) return; try { if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) { e.preventDefault(); history.back(); } } catch (x) {} });
