// Mi panel: el proyecto 1 BACH completo de Guillermo, solo para el administrador.
// Los datos y las páginas están cifrados (AES-GCM) en el repositorio público: sin la clave no se pueden leer.
// Cada página tiene su propia clave; al publicar un documento solo se comparten las claves de sus páginas.
import { db, fs, auth } from "./fb.js?v=1798487240";

const BASE = new URL("../", import.meta.url).href;
const b64d = s => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
async function descifrar(clave, buf) {
  const k = await crypto.subtle.importKey("raw", typeof clave === "string" ? b64d(clave) : clave, "AES-GCM", false, ["decrypt"]);
  const u = new Uint8Array(buf); return crypto.subtle.decrypt({ name: "AES-GCM", iv: u.slice(0, 12) }, k, u.slice(12));
}
const H = (s) => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const MP = window.MP = { D: null, estado: "sin", error: "" };
const cacheImg = {};
async function urlPagina(p) {
  if (cacheImg[p]) return cacheImg[p];
  const m = MP.D.pag[p]; if (!m) return "";
  const r = await fetch(BASE + m.f); const plano = await descifrar(m.k, await r.arrayBuffer());
  return cacheImg[p] = URL.createObjectURL(new Blob([plano], { type: "image/jpeg" }));
}

async function cargar(clave) {
  MP.estado = "cargando"; window.render && render();
  try {
    const r = await fetch(BASE + "data/panel.bin?v=" + Date.now());
    if (!r.ok) throw new Error("No se encuentra el panel");
    MP.D = JSON.parse(new TextDecoder().decode(await descifrar(clave, await r.arrayBuffer())));
    MP.estado = "listo"; try { localStorage.setItem("mpClave", clave); } catch (e) {}
    const u = auth.currentUser; if (u) fs.setDoc(fs.doc(db, "adminpriv", "clave"), { k: clave, t: Date.now() }).catch(() => {});
  } catch (e) { MP.estado = "clave"; try { localStorage.removeItem("mpClave"); } catch (x) {}
    MP.error = /encontr|fetch|network/i.test(e.message || "") ? "No se ha podido descargar tu panel. Revisa la conexión." : "Esa clave no es correcta. Cópiala entera, sin espacios."; }
  window.render && render();
}
MP.iniciar = async () => {
  if (MP.estado !== "sin") return;
  let k = ""; try { k = localStorage.getItem("mpClave") || ""; } catch (e) {}
  if (!k) { try { const s = await fs.getDoc(fs.doc(db, "adminpriv", "clave")); if (s.exists()) k = s.data().k || ""; } catch (e) {} }
  if (k) cargar(k); else { MP.estado = "clave"; window.render && render(); }
};

// ---------- qué está publicado (lo que ve la clase) ----------
// Lo publicado es exactamente lo que hay en Clase para los demás, también lo que el administrador ha quitado solo de su lista.
const enClase = tipo => tipo === "recursos" ? [...(S.recursos || []), ...(S.ocultos || [])] : S[tipo] || [];
const retirados = tipo => ({ examenes: S.borradosEx, temas: S.borradosTem, recursos: S.borradosRec })[tipo] || [];
const pubDe = (tipo, id) => enClase(tipo).some(x => x.id === id);
// un material del panel puede estar en Clase con otro id: es el mismo si lleva al mismo sitio del portal
const urlN = u => String(u || "").replace(/^https:\/\/guillermobernabeu\.github\.io\/portal-1bach\//i, "").replace(/index\.html/, "");
const pubX = (tipo, x) => enClase(tipo).find(y => y.id === x.id || (tipo === "recursos" && x.url && urlN(y.url) === urlN(x.url)));
const TIPOS = { examenes: "examen", temas: "tema", recursos: "material" };

// botón de lo que no está en Clase: publicar, o devolverlo tal como estaba si se había retirado
function botonPub(tipo, x) {
  if (tipo === "recursos" && x.tipo === "chat") return `<span class="mp-priv" title="Los chats de Claude solo los puedes abrir tú">🔒 Chat privado</span>`;
  if (retirados(tipo).some(y => y.id === x.id)) return `<span class="mp-priv">Lo retiraste</span><button type="button" class="mp-b mp-b1" data-mpvolver="${tipo}:${H(x.id)}">↩ Volver a publicar</button>`;
  return `<button type="button" class="mp-b mp-b1" data-mppub="${tipo}:${H(x.id)}">📤 Publicar en la clase</button>`;
}
const paginasDe = x => (x.paginas || x.apuntes || []).filter(p => MP.D.pag[p]);

// ---------- vistas ----------
const nombreA = id => (typeof NOM !== "undefined" && NOM[id]) || id;
// como en el portal: un examen deja de ser "próximo" a las 14:00 de su día (el último, si dura varios días)
const ultimoDia = e => (Array.isArray(e.dias) && e.dias.length ? e.dias.slice().sort().pop() : e.fecha);
const pasado = e => { const d = parseF(ultimoDia(e)); if (!d) return false; d.setHours(14, 0, 0, 0); return Date.now() >= d.getTime(); };
const pendiente = e => !e.hecho && !!e.fecha && !pasado(e);
const fCorta = f => { const d = f && parseF(f); return d ? d.toLocaleDateString("es-ES", { day: "numeric", month: "short" }) : "sin fecha"; };
const verHojas = (tipo, x, t1, tn) => { const n = paginasDe(x).length; return n ? `<button type="button" class="mp-b" data-mpver="${tipo}:${H(x.id)}">📄 ${n === 1 ? "Ver 1 " + t1 : `Ver ${n} ${tn}`}</button>` : ""; };
const cuando = e => { const d = e.fecha ? dias(e.fecha) : null; return fCorta(e.fecha) + (pendiente(e) && d != null ? (d === 0 ? " · hoy" : d === 1 ? " · mañana" : ` · en ${d} días`) : e.fecha ? " · hecho" : ""); };
const fila = (cab, sub, nota, bot, cls = "", antes = "") => `<li class="mp-it${cls}">${antes}<div class="mp-t"><b>${H(cab)}</b><span>${sub}</span>${nota ? `<small>${H(nota)}</small>` : ""}</div><div class="mp-a">${bot}</div></li>`;
// lo que hay en tu panel
function filaExamen(e) {
  const p = pubX("examenes", e);
  return fila(e.titulo, `${H(nombreA(e.asig))} · ${cuando(e)}${e.nota ? ` · Nota: <b>${H(e.nota)}</b>` : ""}`, e.alcance, verHojas("examenes", e, "hoja", "hojas") + (p ? `<span class="mp-pub">👥 En Clase</span>` : botonPub("examenes", e)));
}
function filaRecurso(r) {
  return fila(r.titulo, `${H(r.cat || TIPOS.recursos)}${r.oculto ? " · oculto en tu panel" : ""}`, r.nota, (verHojas("recursos", r, "página", "páginas") || (r.url ? `<a class="mp-b" href="${H(r.url)}" target="_blank" rel="noopener">Abrir ↗</a>` : "")) + botonPub("recursos", r), r.oculto ? " mp-oc" : "");
}
const filaTema = t => fila(t.titulo, t.tri ? `${t.tri}.º trimestre` : "Tema", t.nota, verHojas("temas", t, "página de apuntes", "páginas de apuntes") + botonPub("temas", t));
// los apuntes de un tema cuyo título ya está en Clase, pero ellos no
const filaApuntes = t => fila("Apuntes: " + t.titulo, "En Clase solo está el título del tema", "", verHojas("temas", t, "página", "páginas") + `<button type="button" class="mp-b mp-b1" data-mppub="temas:${H(t.id)}">📤 Publicar los apuntes</button>`);
// lo que hay en Clase
const retirar1 = (tipo, x) => `<button type="button" class="mp-b" data-mpretirar="${tipo}:${H(x.id)}">Retirar</button>`;
const mio = (tipo, id) => MP.D && MP.D[tipo].find(x => x.id === id);
function filaClase(tipo, x) {
  if (tipo === "recursos") { const oculto = (S.ocultos || []).some(o => o.id === x.id);
    return fila(x.titulo, `${H(x.cat || TIPOS.recursos)} · ${esApp(x) ? "en «Practicar»" : "en «Apuntes»" + (x.tri ? `, ${x.tri}.º trimestre` : "")}${oculto ? " · lo quitaste solo de tu lista" : ""}`, "", `<button type="button" class="mp-b" data-app="${H(x.id)}">Abrir</button>` + retirar1(tipo, x), " con-s", estrella("rec:" + x.id, x.premium, x.titulo)); }
  if (tipo === "temas") return fila(x.titulo, `En «Temas»${x.tri ? `, ${x.tri}.º trimestre` : ""} · solo el título`, "", retirar1(tipo, x));
  const m = mio(tipo, x.id), h = m ? paginasDe(m).length : 0;
  return fila(x.titulo, `${cuando(x)} · en «Exámenes» y en el calendario`, h ? "Tus hojas y tu nota no están en Clase." : "", (h ? verHojas(tipo, m, "hoja", "hojas") : "") + retirar1(tipo, x));
}
const grupoL = (t, L) => L.length ? `<h3 class="mp-g">${t} <span>${L.length}</span></h3><ul class="mp-l">${L.join("")}</ul>` : "";
const porFecha = (x, y) => (y.fecha || "9").localeCompare(x.fecha || "9");
function publicadoHTML(a) {
  const de = t => enClase(t).filter(x => x.asig === a), r = de("recursos").sort(ordenRec), t = de("temas").sort((x, y) => (x.tri || 0) - (y.tri || 0) || (x.orden ?? 99) - (y.orden ?? 99)), e = de("examenes").sort(porFecha);
  return `<section class="sheet mp-si"><header><h2>👥 En Clase</h2><span class="note">Lo que ven tus compañeros en ${H(nombreA(a))}: ${r.length + t.length + e.length}</span></header>${grupoL("Documentos y apps", r.map(x => filaClase("recursos", x))) + grupoL("Temas", t.map(x => filaClase("temas", x))) + grupoL("Exámenes", e.map(x => filaClase("examenes", x))) || '<div class="empty">Todavía no hay nada publicado.</div>'}</section>`;
}
// lo tuyo que no está en Clase
const sinPub = a => { const f = t => MP.D[t].filter(x => x.asig === a && !pubX(t, x)); return { recursos: f("recursos"), temas: f("temas"), examenes: f("examenes").sort(porFecha), apuntes: MP.D.temas.filter(t => t.asig === a && pubDe("temas", t.id) && paginasDe(t).length && !pubDe("recursos", "ap-" + t.id)) }; };
function privadoHTML(a) {
  const n = sinPub(a), docs = n.recursos.filter(x => paginasDe(x).length), otros = n.recursos.filter(x => !paginasDe(x).length);
  return `<section class="sheet mp-no"><header><h2>🔒 Sin publicar</h2><span class="note">Solo lo ves tú: ${n.recursos.length + n.temas.length + n.examenes.length + n.apuntes.length}</span></header>${grupoL("Documentos", [...docs.map(filaRecurso), ...n.apuntes.map(filaApuntes)]) + grupoL("Temas", n.temas.map(filaTema)) + grupoL("Exámenes", n.examenes.map(filaExamen)) + grupoL("Enlaces y chats", otros.map(filaRecurso)) || '<div class="empty">No te queda nada por publicar.</div>'}</section>`;
}
function cabecera(titulo, extra) {
  return `<div class="vista"><button class="back" data-go="${extra ? "mipanel" : "resumen"}">← ${extra ? "Mi panel" : "Inicio"}</button>
  <section class="sheet mp-head"><header><h2>${titulo}</h2><span class="note">🔒 Privado: solo lo ves tú. Lo que publiques aparece en la pestaña Clase para todos.</span></header></section>`;
}
MP.html = (r) => {
  if (!S.esAdmin) return `<div class="sheet"><b>Esto es solo para el administrador.</b></div>`;
  const a = r.startsWith("mipanel-") ? r.slice(8) : "";
  // el calendario de la clase no está cifrado: se puede cambiar aunque no se haya puesto la clave
  const inicio = () => cabecera("🗂 Mi panel") + (window.calAdmin ? calAdmin.html() : "");
  if (MP.estado !== "listo") {
    if (MP.estado === "sin") MP.iniciar();
    return (a ? cabecera("🗂 " + H(nombreA(a)), true) + publicadoHTML(a) : inicio()) + (MP.estado === "clave" ? `<section class="sheet mp-clave"><header><h2>🔑 Tus documentos</h2></header>
    <p>Tus documentos están guardados cifrados para que nadie más pueda verlos. Para abrirlos, pega la clave que te dio Claude (solo hace falta una vez: después se recuerda en todos tus dispositivos). Lo demás de Mi panel funciona sin ella.</p>
    <form id="mpClaveF"><input name="k" autocomplete="off" spellcheck="false" placeholder="Clave del panel" aria-label="Clave del panel"><button class="btn-p" style="--cf:var(--accent)">Abrir</button></form>
    ${MP.error ? `<p class="mp-err">${H(MP.error)}</p>` : ""}</section>` : `<div class="sheet"><span class="muted">Abriendo tus documentos…</span></div>`) + `</div>`;
  }
  const D = MP.D;
  if (!a) {
    const prox = D.examenes.filter(pendiente).sort((x, y) => x.fecha.localeCompare(y.fecha));
    const TT = ["recursos", "temas", "examenes"];
    const tiles = ASIG.map(s => { const n = TT.reduce((k, t) => k + enClase(t).filter(x => x.asig === s.id).length, 0), m = Object.values(sinPub(s.id)).flat().length, pe = prox.find(e => e.asig === s.id);
      return `<a class="tile" data-a="${s.id}" href="#mipanel-${s.id}"><b>${H(s.n)}</b><span class="cuando">👥 ${n} en Clase · 🔒 ${m} sin publicar</span>${pe ? `<span class="cuando">Examen ${dias(pe.fecha) === 0 ? "hoy" : `en ${dias(pe.fecha)} días`}</span>` : ""}</a>`; }).join("");
    return inicio() + `<section class="sheet"><header><h2>Asignaturas</h2><span class="note">Toca una para ver qué está en Clase y qué no</span></header><div class="tiles mp-tiles">${tiles}</div></section>
      <section class="sheet"><header><h2>Próximos exámenes</h2></header><ul class="mp-l">${prox.map(filaExamen).join("") || '<li class="empty">No hay exámenes próximos.</li>'}</ul></section>
      <p class="note" style="text-align:center"><a href="https://claude.ai/artifact/Np3XpCt8KZ7UtnWXBBqbsE" target="_blank" rel="noopener">Abrir mi panel original en Claude ↗</a> (para practicar con Claude y añadir cosas nuevas)</p></div>`;
  }
  const fal = D.fallos.filter(f => f.asig === a);
  const voc = a === "ingles" ? (D.vocab.find(v => v.asig === "ingles" || v.id === "ingles") || {}).items : null;
  return cabecera("🗂 " + H(nombreA(a)), true) + publicadoHTML(a) + privadoHTML(a)
    + (fal.length ? `<section class="sheet"><header><h2>Tus fallos</h2><span class="note">Solo para ti</span></header><ul class="mp-fallos">${fal.map(f => `<li>${H(f.texto || f.t || f.fallo || JSON.stringify(f))}</li>`).join("")}</ul></section>` : "")
    + (Array.isArray(voc) ? `<section class="sheet"><header><h2>Vocabulario de tu panel</h2><span class="note">${voc.length} palabras</span></header><p class="note" style="margin:0">La lista de la clase está en la app <a href="vocabulary/">Vocabulary</a>.</p></section>` : "")
    + `</div>`;
};

// ---------- ver páginas cifradas ----------
async function ver(tipo, id) {
  const x = MP.D[tipo].find(y => y.id === id); if (!x) return;
  const P = paginasDe(x); toast("Abriendo " + P.length + (P.length === 1 ? " página…" : " páginas…"));
  try { const urls = await Promise.all(P.map(urlPagina)); abrirVisor(`${nombreA(x.asig)} · ${x.titulo}`, [x.cat, x.nota && tipo === "examenes" ? "Nota: " + x.nota : "", `${P.length} ${P.length === 1 ? "página" : "páginas"}`].filter(Boolean).join(" · "), urls); }
  catch (e) { toast("No se han podido abrir las páginas."); }
}

// ---------- publicar / retirar ----------
function formPub(tipo, x) {
  const desc = tipo === "examenes" ? x.alcance : x.nota, n = paginasDe(x).length;
  return `<h2>📤 Publicar en la clase</h2><p>Lo verán todos tus compañeros en el portal. Revisa el texto antes: quita notas o cosas personales.</p>
  <form id="mpPubF" data-t="${tipo}" data-id="${H(x.id)}" class="mp-form">
   <label class="rep-l">Título<input name="titulo" value="${H(x.titulo)}" maxlength="140" required></label>
   <label class="rep-l">${tipo === "examenes" ? "Qué entra" : "Descripción"}<textarea name="desc" rows="3" maxlength="600">${H(desc || "")}</textarea></label>
   ${tipo === "examenes" ? `<p class="note">Se publica la fecha y lo que entra. ${x.nota ? "<b>Tu nota no se publica.</b> " : ""}${n ? "Tus hojas del examen tampoco." : ""}</p>` : ""}
   ${tipo !== "examenes" && n ? `<p class="note">Se compartirán ${tipo === "temas" ? "también los apuntes del tema: " : "sus "}${n} ${n === 1 ? "página" : "páginas"} (solo con los que entran con cuenta).</p>` : ""}
   ${tipo === "recursos" && /claude\.ai/.test(x.url || "") ? `<p class="note">⚠️ Es un enlace de Claude: para que tus compañeros puedan abrirlo, compártelo también desde Claude.</p>` : ""}
   ${tipo === "recursos" || (tipo === "temas" && n) ? elegirPremium(esPremium(tipo === "temas" ? "ap-" + x.id : x.id)) : ""}
   <div class="adm-b"><button type="submit" class="btn-p" style="--cf:var(--accent)">Publicar</button><button type="button" class="btn-sec" data-admcerrar>Cancelar</button></div></form>`;
}
// al volver a publicar un documento sale marcado lo que era; si es la primera vez, hay que elegir
const esPremium = id => { const r = [...(S.recursos || []), ...(S.borradosRec || [])].find(r => r.id === id); return r ? !!r.premium : null; };
async function publicar(tipo, id, titulo, desc, premium) {
  const x = MP.D[tipo].find(y => y.id === id); if (!x) return;
  const t = Date.now(), base = { titulo, asig: x.asig, nuevo: true, borrado: false, pub: t };
  let campos;
  if (tipo === "examenes") campos = { ...base, fecha: x.fecha || "", dias: x.dias || [], alcance: desc, horas: x.horas || null, temas: (x.temas || []).filter(id => pubDe("temas", id)), hecho: !!x.hecho, nota: null };
  else if (tipo === "temas") { campos = { ...base, tri: x.tri || 1, orden: x.orden ?? 99, nota: desc, estado: "sin" };
    // los apuntes del tema se comparten como un material más de ese tema
    const P = paginasDe(x);
    if (P.length) { const rid = "ap-" + id;
      await fs.setDoc(fs.doc(db, "compartidos", rid), { titulo: "Apuntes: " + titulo, asig: x.asig, cat: "Apuntes", paginas: P.map(p => MP.D.pag[p]), premium, t });
      await window.guardarCambio("recursos", rid, { titulo: "Apuntes: " + titulo, asig: x.asig, nuevo: true, borrado: false, pub: t, tri: x.tri || 1, tema: id, tipo: "doc", cat: "Apuntes", nota: P.length + " páginas", url: "apuntes/#" + rid, premium }); } }
  else {
    const P = paginasDe(x);
    campos = { ...base, tri: x.tri ?? 1, tema: pubDe("temas", x.tema) ? x.tema : "", tipo: P.length ? "doc" : x.tipo, cat: x.cat || "", nota: desc, claude: !!x.claude, destacado: !!x.destacado, premium, url: P.length ? "apuntes/#" + id : (x.url || "") };
    if (P.length) await fs.setDoc(fs.doc(db, "compartidos", id), { titulo, asig: x.asig, cat: x.cat || "", paginas: P.map(p => MP.D.pag[p]), premium, t });
  }
  await window.guardarCambio(tipo, id, campos);
}
async function retirar(tipo, id) {
  const rec = i => enClase("recursos").find(x => x.id === i);
  if (tipo === "recursos") { await window.retirarRec(rec(id)); return; }
  const ap = tipo === "temas" && rec("ap-" + id);
  await window.guardarCambio(tipo, id, { borrado: true }); if (ap) await window.retirarRec(ap);
}

document.addEventListener("click", ev => {
  if (!ev.target.closest) return;
  const v = ev.target.closest("[data-mpver]"), p = ev.target.closest("[data-mppub]"), q = ev.target.closest("[data-mpretirar]"), w = ev.target.closest("[data-mpvolver]");
  if (!v && !p && !q && !w) return; ev.preventDefault();
  if (v) { const [t, id] = v.dataset.mpver.split(":"); ver(t, id); return; }
  if (p) { const [t, id] = p.dataset.mppub.split(":"), x = MP.D[t].find(y => y.id === id); if (x) admModal(formPub(t, x)); return; }
  if (w) { const [t, id] = w.dataset.mpvolver.split(":"), y = retirados(t).find(r => r.id === id), x = MP.D[t].find(r => r.id === id); w.disabled = true;
    (t === "recursos" ? window.recuperarRec(y) : window.guardarCambio(t, id, { borrado: false })).then(() => toast("Vuelve a estar en Clase."))
      .catch(e => { w.disabled = false; if (e.aviso) admModal(formPub(t, x)); else toast("No se ha podido (" + (e.code || "error") + ")."); }); return; }   // retirado antes de guardar sus páginas: se publica de nuevo
  if (q) { if (!q.dataset.c) { q.dataset.c = 1; q.textContent = "¿Seguro? Pulsa otra vez"; return; }
    const [t, id] = q.dataset.mpretirar.split(":"); retirar(t, id).then(() => toast("Retirado de la clase.")).catch(e => toast("No se ha podido (" + (e.code || "error") + ")."));
  }
});
document.addEventListener("submit", ev => {
  const f = ev.target;
  if (f.id === "mpClaveF") { ev.preventDefault(); const k = f.elements.k.value.trim(); if (k) cargar(k); return; }
  if (f.id === "mpPubF") { ev.preventDefault(); const b = f.querySelector("[type=submit]"); b.disabled = true;
    publicar(f.dataset.t, f.dataset.id, f.elements.titulo.value.trim(), f.elements.desc.value.trim(), f.elements.premium ? f.elements.premium.value === "1" : false)
      .then(() => { admCerrar(); toast("Publicado: ya lo ve toda la clase."); })
      .catch(e => { b.disabled = false; toast("No se ha podido publicar (" + (e.code || e.message || "error") + ")."); }); }
});
MP.iniciar();
