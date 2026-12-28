// Acceso al portal: quien entra por primera vez pide permiso y espera a que el administrador lo acepte.
// La solicitud y los permisos viven en accesos/{uid}: { estado: pendiente|aceptado|denegado|expulsado, nombre, foto, correo, t, chat, ranking, premium, asigNo, motivo }.
// asigNo son las asignaturas quitadas. A la persona solo se le dice si es premium o estándar: lo demás que no tenga simplemente no le aparece.
// Aquí solo se decide qué se enseña. Lo que impide de verdad leer los chats o los documentos son las reglas de Firestore (firestore.rules).
const RAIZ = new URL("../", import.meta.url);
const H = (t) => String(t ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const TODO = { chat: true, ranking: true, premium: true, asigNo: [] }, NADA = { chat: false, ranking: false, premium: false, asigNo: [] };
// quien ya usaba el portal antes de las solicitudes sigue como estaba: chat y ranking sí, premium no
const DE_ANTES = { chat: true, ranking: true, premium: false, asigNo: [] };
const permisosDe = (d) => ({ chat: d.chat === true, ranking: d.ranking === true, premium: d.premium === true, asigNo: Array.isArray(d.asigNo) ? d.asigNo : [] });

const CSS = `#acceso1b{position:fixed;inset:0;z-index:2147482000;visibility:visible;overflow:auto;display:grid;place-items:center;padding:24px 18px;color:#fff;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;
 background:radial-gradient(120% 80% at 50% -10%,#2f4aa8 0,#18234f 45%,#0b1022 100%)}
#acceso1b *{box-sizing:border-box}#acceso1b:focus{outline:none}
#acceso1b .a-c{width:min(440px,100%);display:flex;flex-direction:column;align-items:center;gap:16px;text-align:center}
/* foto de fondo: en el móvil arriba, con el texto debajo; en pantallas anchas a la izquierda, con el texto al lado */
#acceso1b.ft{place-items:end center;background:#070b16;padding-top:min(74vw,38vh)}#acceso1b.ft .a-c{gap:14px}#acceso1b.ft li{padding:9px 0}
#acceso1b .a-bg,#acceso1b .a-fo{position:absolute;left:0;top:0;pointer-events:none;background:var(--foto) no-repeat}
#acceso1b .a-bg{display:none}
#acceso1b .a-fo{width:100%;height:128vw;background-size:100% auto;background-position:0 -22vw;-webkit-mask:linear-gradient(#000 42%,transparent 86%);mask:linear-gradient(#000 42%,transparent 86%)}
#acceso1b .a-c{position:relative}
#acceso1b.ft .a-c{text-shadow:0 1px 10px rgba(4,7,16,.9)}
#acceso1b.ft ol{background:rgba(9,14,30,.78)}#acceso1b.ft button,#acceso1b.ft .a-u{text-shadow:none}
@media (min-width:760px) and (orientation:landscape){
 #acceso1b.ft{place-items:center;padding:32px 6vw 32px calc(min(56.3vh,46vw) + 5vw)}
 #acceso1b .a-bg{display:block;position:fixed;inset:-60px;width:auto;height:auto;background-size:cover;background-position:50% 20%;filter:blur(34px) brightness(.42)}
 #acceso1b.ft .a-fo{position:fixed;width:min(56.3vh,46vw);height:100%;background-size:cover;background-position:60% 50%;-webkit-mask:linear-gradient(90deg,#000 78%,transparent);mask:linear-gradient(90deg,#000 78%,transparent)}
}
#acceso1b .a-m{font:800 15px/1 system-ui,sans-serif;letter-spacing:.14em;color:#b9c8ff}
#acceso1b .a-i{position:relative;width:60px;height:60px;display:grid;place-items:center;border-radius:50%;background:rgba(9,14,30,.85);font-size:25px;font-weight:800;text-shadow:none}
#acceso1b .a-i svg{position:absolute;inset:0;width:60px;height:60px}
#acceso1b.si .a-i{background:#35c46a;color:#06260f}#acceso1b.no .a-i{background:#ff6b5e;color:#330904}
#acceso1b h1{margin:0;font-size:clamp(25px,6.6vw,32px);line-height:1.15;letter-spacing:-.01em;text-wrap:balance}
#acceso1b p{margin:0;color:#dbe3ff;text-wrap:pretty}
#acceso1b ol{list-style:none;margin:4px 0;padding:6px 18px;width:100%;text-align:left;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.16);border-radius:18px}
#acceso1b li{display:flex;gap:12px;align-items:center;padding:11px 0;color:#b9c4ec}
#acceso1b li+li{border-top:1px solid rgba(255,255,255,.12)}
#acceso1b li>span:first-child{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:13px;font-weight:800;border:2px solid rgba(255,255,255,.35)}
#acceso1b li.ok,#acceso1b li.ya{color:#fff}#acceso1b li.ok>span:first-child{background:#35c46a;border-color:#35c46a;color:#06260f}
#acceso1b li.ya>span:first-child{border-color:#ffd75e;color:#ffd75e}#acceso1b li.ya{font-weight:700}
#acceso1b .a-u{font-weight:800;padding:11px 20px;border-radius:999px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.28);color:#fff}#acceso1b .a-u.pr{background:#ffd75e;border-color:#ffd75e;color:#2a1d00}
#acceso1b .a-mo{width:100%;padding:12px 16px;border-radius:14px;background:rgba(255,255,255,.1);color:#fff;white-space:pre-wrap;overflow-wrap:anywhere}#acceso1b .a-n:empty{display:none}
#acceso1b .a-n{font-size:14px;color:#b9c4ec}
#acceso1b button{font:700 15px system-ui,sans-serif;border-radius:999px;padding:12px 22px;min-height:44px;cursor:pointer;border:1.5px solid rgba(255,255,255,.45);background:transparent;color:#fff}
#acceso1b button.a-p{background:#fff;color:#14182b;border-color:#fff}
#acceso1b button:focus-visible{outline:3px solid #ffd75e;outline-offset:3px}
@media (prefers-reduced-motion:no-preference){#acceso1b.es .a-g{animation:a1bg 2.6s linear infinite;transform-origin:30px 30px}#acceso1b.si .a-i{animation:a1bp .45s ease}}
@keyframes a1bg{to{transform:rotate(360deg)}}@keyframes a1bp{0%{transform:scale(.8)}60%{transform:scale(1.08)}100%{transform:none}}`;

export function crearAcceso({ auth, db, fs, onAuthStateChanged, signOut, esCorreoAdmin, avisarSolicitud, avisar }) {
  const A = { estado: null, permisos: { ...NADA }, datos: null, premium: null };
  let quitar = null, vez = 0, esperando = [];
  const clave = (uid) => "acceso1b_" + uid;
  const recordado = (uid) => { try { return JSON.parse(localStorage.getItem(clave(uid)) || "null"); } catch (e) { return null; } };
  const recordar = (uid, p) => { try { p ? localStorage.setItem(clave(uid), JSON.stringify(p)) : localStorage.removeItem(clave(uid)); } catch (e) {} };
  A.puede = (k) => A.estado === "aceptado" && A.permisos[k] === true;
  A.puedeAsig = (id) => A.estado !== "aceptado" || !A.permisos.asigNo.includes(id);
  A.recordado = (uid) => !!recordado(uid);
  // se cumple cuando se sabe que esta persona está aceptada (si no lo está, no se cumple nunca)
  A.esperar = (u) => new Promise(ok => { if (A.estado === "aceptado" && A.uid === u.uid) ok(); else esperando.push([u.uid, ok]); });

  // ---------- pantalla completa: comprobando, en revisión, aceptado, no aceptado ----------
  function pantalla(tipo, extra = {}) {
    const u = auth.currentUser || {}, nom = String(u.displayName || "").trim(), corto = nom.split(/\s+/)[0] || "";
    let d = document.getElementById("acceso1b");
    if (!d) { d = document.createElement("div"); d.id = "acceso1b"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-live", "polite"); document.body.append(d); document.documentElement.style.overflow = "hidden"; }
    const fuera = tipo === "denegado" || tipo === "expulsado";
    d.className = tipo === "aceptado" ? "si" : fuera ? "no" : "es";
    const conFoto = tipo !== "comprobando"; d.classList.toggle("ft", conFoto); d.style.setProperty("--foto", `url("${new URL("shared/acceso-fondo.jpg", RAIZ).href}")`);
    const giro = '<svg viewBox="0 0 60 60" fill="none" stroke-width="4" stroke-linecap="round"><circle cx="30" cy="30" r="27" stroke="rgba(255,255,255,.18)"/><circle class="a-g" cx="30" cy="30" r="27" stroke="#ffd75e" stroke-dasharray="50 200"/></svg>';
    const cab = `${conFoto ? "" : '<div class="a-m">1 BACH</div>'}<div class="a-i" aria-hidden="true">${tipo === "aceptado" ? "✓" : fuera ? "✕" : giro + "⏳"}</div>`;
    const cuenta = u.email ? `<p class="a-n">Has entrado como ${H(u.email)}</p>` : "", salir = `<button type="button" data-asalir>Salir o usar otra cuenta</button>`;
    const p = A.permisos, motivo = String((A.datos || {}).motivo || "").trim().replace(/^Has sido expulsado de 1 BACH\.?$/, ""), paso = (c, n, t) => `<li class="${c}"><span aria-hidden="true">${n}</span><span>${t}</span></li>`;
    d.innerHTML = `<style>${CSS}</style>${conFoto ? '<div class="a-bg"></div><div class="a-fo"></div>' : ""}<div class="a-c">${cab}${
      tipo === "pendiente" ? `<h1>Estás siendo procesado</h1><p>El administrador está procesando tu solicitud. En cuanto la acepte, esta pantalla cambiará sola y podrás entrar.</p>
        <ol>${paso("ok", "✓", "Solicitud enviada")}${paso("ya", "2", "El administrador la está procesando")}${paso("", "3", "Entras en 1 BACH")}</ol>
        <p class="a-n">Puedes cerrar la página y volver más tarde: tu solicitud no se pierde.</p>${cuenta}${salir}`
      : tipo === "aceptado" ? `<h1>${corto ? "Has sido aceptado, " + H(corto) : "Has sido aceptado"}</h1><p>El administrador ha aceptado tu solicitud. Ahora puedes acceder al contenido del proyecto.</p>
        <p class="a-u${p.premium ? " pr" : ""}">${p.premium ? "★ Eres un usuario premium" : "Accedes como usuario estándar"}</p>
        <button type="button" class="a-p" data-aentrar>Entrar</button>`
      : tipo === "denegado" ? `<h1>Tu solicitud no se ha aceptado</h1><p>El administrador no te ha dado acceso a 1 BACH. Si crees que es un error, habla con él.</p>${cuenta}${salir}`
      : tipo === "expulsado" ? `<h1>Has sido expulsado</h1>${motivo ? `<p class="a-mo">${H(motivo)}</p>` : ""}<p>Ya no tienes acceso a 1 BACH. Puedes volver a pedirlo y el administrador lo revisará de nuevo.</p><button type="button" class="a-p" data-aotra>Volver a pedir acceso</button><p class="a-n" data-aerr role="alert"></p>${cuenta}${salir}`
      : `<h1>${extra.fallo ? "No se ha podido comprobar tu acceso" : "Comprobando tu acceso…"}</h1><p>${extra.fallo ? "Revisa la conexión y vuelve a intentarlo." : "Será solo un momento."}</p>${extra.fallo ? `<button type="button" class="a-p" data-aentrar>Reintentar</button>` : ""}${extra.salir ? salir : ""}`}</div>`;
    const e = d.querySelector("[data-aentrar]"), s = d.querySelector("[data-asalir]");
    if (e) e.onclick = () => location.reload();
    d.tabIndex = -1; d.focus({ preventScroll: true });
    const o = d.querySelector("[data-aotra]");
    if (o) o.onclick = async () => { o.disabled = true;
      try { await fs.updateDoc(fs.doc(db, "accesos", auth.currentUser.uid), { estado: "pendiente", t: Date.now() }); avisarSolicitud(); }
      catch (x) { o.disabled = false; const m = d.querySelector("[data-aerr]"); if (m) m.textContent = "No se ha podido enviar. Revisa la conexión y vuelve a intentarlo."; } };
    if (s) s.onclick = () => signOut(auth).catch(() => {}).then(() => location.replace(RAIZ.href));
  }
  function quitarPantalla() { const d = document.getElementById("acceso1b"); if (d) { d.remove(); document.documentElement.style.overflow = ""; } }

  // ---------- cambios de estado ----------
  function aplicar(uid, estado, permisos, datos) {
    const antes = A.estado, pa = A.permisos, enPantalla = !!document.getElementById("acceso1b");
    A.uid = uid; A.estado = estado; A.permisos = permisos; A.datos = datos || null;
    recordar(uid, estado === "aceptado" ? permisos : null);
    if (estado !== "aceptado") {
      // si ya estaba dentro, se recarga para que no quede nada cargado en la página
      if (antes === "aceptado") { location.reload(); return; }
      pantalla(estado); return;
    }
    if (antes && antes !== "aceptado") { pantalla("aceptado"); setTimeout(() => location.reload(), 6000); return; }
    if (antes === "aceptado" && (pa.chat !== permisos.chat || String(pa.asigNo) !== String(permisos.asigNo))) { location.reload(); return; }
    if (enPantalla) quitarPantalla();
    esperando = esperando.filter(([id, ok]) => { if (id === uid) ok(); return id !== uid; });
    if (antes === "aceptado" && !pa.premium && permisos.premium) avisar('<span class="ic">⭐</span><span><b>Eres un usuario premium.</b> Tienes acceso a todo tipo de documentos.</span>', "", 9000);
    if (antes === "aceptado" && pa.premium && !permisos.premium) avisar('<span class="ic">📘</span><span>Ahora accedes como <b>usuario estándar</b>.</span>', "", 7000);
    if (antes !== "aceptado" || JSON.stringify(pa) !== JSON.stringify(permisos)) document.dispatchEvent(new CustomEvent("acceso1b", { detail: { ...permisos } }));
    mirarPremium();
  }
  async function pedir(u) {
    await fs.setDoc(fs.doc(db, "accesos", u.uid), { estado: "pendiente", nombre: (u.displayName || "Sin nombre").slice(0, 80), foto: (u.photoURL || "").slice(0, 600), correo: u.email || "", t: Date.now() });
    avisarSolicitud();
  }
  onAuthStateChanged(auth, async (u) => {
    const n = ++vez; if (quitar) { quitar(); quitar = null; }
    A.estado = null; A.permisos = { ...NADA }; A.uid = null; esperando = []; quitarPantalla();
    if (!u) return;
    if (await esCorreoAdmin(u)) { if (n === vez) aplicar(u.uid, "aceptado", { ...TODO }); return; }
    if (n !== vez) return;
    // si ya estaba aceptado en este dispositivo se entra sin esperar; la respuesta de Firebase manda en cuanto llega
    const r = recordado(u.uid); if (r) aplicar(u.uid, "aceptado", permisosDe(r));
    const lento = setTimeout(() => { if (n === vez && !A.estado) pantalla("comprobando", { salir: true }); }, 1500);
    const fallo = () => { clearTimeout(lento); if (n === vez && !A.estado) pantalla("comprobando", { fallo: true, salir: true }); };
    let pidiendo = false;
    quitar = fs.onSnapshot(fs.doc(db, "accesos", u.uid), async (s) => {
      if (n !== vez) return;
      if (s.exists()) { clearTimeout(lento); const d = s.data() || {}, e = ["aceptado", "denegado", "expulsado"].includes(d.estado) ? d.estado : "pendiente"; aplicar(u.uid, e, e === "aceptado" ? permisosDe(d) : { ...NADA }, d); return; }
      if ((s.metadata && s.metadata.fromCache) || pidiendo) return;   // sin conexión no se sabe si hay solicitud
      pidiendo = true;
      try {
        const yo = await fs.getDoc(fs.doc(db, "usuarios", u.uid)); if (n !== vez) return;
        clearTimeout(lento);
        if (yo.exists()) aplicar(u.uid, "aceptado", { ...DE_ANTES }); else await pedir(u);
      } catch (e) { fallo(); }
      pidiendo = false;
    }, (e) => {
      if (n !== vez) return;
      // la propia solicitud siempre se puede leer con las reglas nuevas: si no se deja, es que aún no están puestas y todo sigue como antes
      if (e && e.code === "permission-denied") { clearTimeout(lento); aplicar(u.uid, "aceptado", { ...DE_ANTES }); } else fallo();
    });
  });
  // ---------- documentos premium ----------
  A.tarjetaPremium = (titulo) => `<div class="prem-i" aria-hidden="true">🔒</div><h2 id="premT">Documento premium</h2>${titulo ? `<p>${H(titulo)}</p>` : ""}<p><b>Solicita tu acceso al administrador</b> para poder abrirlo.</p>`;
  // quien sí puede abrirlo ve la página con un marco dorado alrededor
  const marco = (si) => { let m = document.getElementById("prem1bm"); if (!si) { if (m) m.remove(); return; } if (m) return;
    m = document.createElement("div"); m.id = "prem1bm"; m.setAttribute("aria-hidden", "true"); m.style.cssText = "position:fixed;inset:0;z-index:2147480000;pointer-events:none;border:4px solid #d9a21b;box-shadow:inset 0 0 0 1px #ffe08a"; document.body.append(m); };
  // páginas del portal abiertas con el enlace directo: si es premium sale el candado; si es de una asignatura quitada, se vuelve al inicio sin decir nada.
  // Se queda escuchando: si el administrador cambia un documento mientras está abierto, se cierra o se abre al momento.
  let base = null, cb = {}, quitarCb = null, cerrado = false;
  async function mirarPremium() {
    const ruta = location.pathname.slice(RAIZ.pathname.length).replace(/index\.html$/, "");
    if (!ruta) return;
    if (quitarCb) { comprobar(ruta, true); return; }
    quitarCb = fs.onSnapshot(fs.doc(db, "clase", "cambios"), s => { cb = (s.exists() && s.data().recursos) || {}; comprobar(ruta, true); }, () => comprobar(ruta, true));
    addEventListener("hashchange", () => comprobar(ruta, false));
  }
  async function comprobar(ruta, recargar) {
    try {
      base = base || await fetch(new URL("data/clase.json", RAIZ), { cache: "no-store" }).then(r => r.json());
      if (A.estado !== "aceptado") return;
      const L = [...(base.recursos || []).map(r => ({ ...r, ...(cb[r.id] || {}) })), ...Object.keys(cb).filter(id => cb[id] && cb[id].nuevo).map(id => cb[id])];
      // dentro de un documento la dirección puede llevar la página (#tema1-p3); sin nada, vale el que la página abre de entrada (data-doc)
      const h = location.hash.replace(/-p\d+$/, "") || (document.documentElement.dataset.doc ? "#" + document.documentElement.dataset.doc : "");
      const deAqui = L.filter(r => !r.borrado && r.url && [ruta, ruta + h].includes(String(r.url).replace(/index\.html/, "")));
      if (deAqui.length && deAqui.every(r => !A.puedeAsig(r.asig))) { location.replace(RAIZ.href); return; }
      const r = deAqui.find(r => r.premium), puesto = document.getElementById("prem1b");
      marco(r && A.permisos.premium);
      if (r && !A.permisos.premium) { cerrado = true; A.bloqueoPremium(r.titulo); }
      else if (cerrado) { cerrado = false; if (puesto) puesto.remove(); if (recargar && ruta === "apuntes/") location.reload(); }   // su contenido no se había podido cargar
    } catch (e) {}
  }
  A.bloqueoPremium = (titulo) => {
    if (document.getElementById("prem1b")) return;
    const d = document.createElement("div"); d.id = "prem1b"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-labelledby", "premT");
    d.innerHTML = `<style>#prem1b{position:fixed;inset:0;z-index:2147481000;display:grid;place-items:center;padding:20px;background:#0b1022;font:16px/1.5 system-ui,sans-serif}#prem1b>div{width:min(420px,100%);background:#fff;border:4px solid #d9a21b;box-shadow:0 0 0 1px #ffe08a,0 18px 60px rgba(217,162,27,.35);color:#14182b;border-radius:20px;padding:28px 24px;text-align:center}#prem1b .prem-i{font-size:44px;line-height:1}#prem1b h2{margin:12px 0 8px;font-size:23px;line-height:1.2}#prem1b p{margin:0 0 12px}#prem1b a{display:inline-block;margin-top:6px;font-weight:700;text-decoration:none;border-radius:999px;padding:12px 24px;background:#14182b;color:#fff}</style><div>${A.tarjetaPremium(titulo)}<a href="${H(RAIZ.href)}">Volver al inicio</a></div>`;
    document.body.append(d); d.querySelector("a").focus();
  };

  // ---------- administración ----------
  A.escuchar = (cb, ko) => fs.onSnapshot(fs.collection(db, "accesos"), s => { const o = {}; s.docs.forEach(d => { o[d.id] = d.data(); }); cb(o); }, ko || (() => {}));
  // el ranking y la expulsión se apuntan también en usuarios/{uid}, que es lo que leen los compañeros
  A.guardar = async (uid, d) => {
    await fs.setDoc(fs.doc(db, "accesos", uid), { ...d, resuelto: Date.now() }, { merge: true });
    const r = fs.doc(db, "usuarios", uid), ya = (await fs.getDoc(r)).exists(), dentro = d.estado === "aceptado", quien = { sinRanking: !dentro || d.ranking !== true, baneado: !dentro };
    // lo que manda es la ficha: se borran la expulsión y el bloqueo de antes, si los había
    await Promise.all(["baneos", "bloqueos"].map(c => fs.deleteDoc(fs.doc(db, c, uid))));
    if (ya) await fs.setDoc(r, quien, { merge: true });
    else if (dentro) await fs.setDoc(r, { nombreGoogle: d.nombre || "Sin nombre", fotoGoogle: d.foto || "", visto: Date.now(), ...quien });
  };
  // añade a una escritura en bloque el candado de un documento de compartidos/ y el de cada una de sus páginas (compartidos/{id}-pN)
  A.marcarPremium = async (b, id, v, asig, retirado) => {
    const r = fs.doc(db, "compartidos", id), s = await fs.getDoc(r); if (!s.exists()) return false;
    const c = { premium: !!v, ...(asig ? { asig } : {}), ...(retirado === undefined ? {} : { retirado }) }; b.set(r, c, { merge: true });
    for (let i = 0; i < (s.data().np || 0); i++) b.set(fs.doc(db, "compartidos", id + "-p" + i), c, { merge: true });
    return true;
  };
  window.acceso1b = window.acceso1b || A;
  return A;
}
