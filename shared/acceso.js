// Acceso al portal: quien entra por primera vez pide permiso y espera a que el administrador lo acepte.
// La solicitud y los permisos viven en accesos/{uid}: { estado: pendiente|aceptado|denegado, nombre, foto, correo, t, chat, ranking, premium, pideChat }.
// Aquí solo se decide qué se enseña. Lo que impide de verdad leer los chats o los documentos son las reglas de Firestore (firestore.rules).
const RAIZ = new URL("../", import.meta.url);
const H = (t) => String(t ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const TODO = { chat: true, ranking: true, premium: true }, NADA = { chat: false, ranking: false, premium: false };
// quien ya usaba el portal antes de las solicitudes sigue como estaba: chat y ranking sí, premium no
const DE_ANTES = { chat: true, ranking: true, premium: false };
const permisosDe = (d) => ({ chat: d.chat === true, ranking: d.ranking === true, premium: d.premium === true });

const CSS = `#acceso1b{position:fixed;inset:0;z-index:2147482000;visibility:visible;overflow:auto;display:grid;place-items:center;padding:24px 18px;color:#fff;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;
 background:radial-gradient(120% 80% at 50% -10%,#2f4aa8 0,#18234f 45%,#0b1022 100%)}
#acceso1b *{box-sizing:border-box}
#acceso1b .a-c{width:min(440px,100%);display:flex;flex-direction:column;align-items:center;gap:16px;text-align:center}
#acceso1b .a-m{font:800 15px/1 system-ui,sans-serif;letter-spacing:.14em;color:#b9c8ff}
#acceso1b .a-f{position:relative;width:112px;height:112px;margin:6px 0 2px}
#acceso1b .a-f img,#acceso1b .a-f b{position:absolute;inset:9px;width:94px;height:94px;border-radius:50%;object-fit:cover;background:#3a4c93;display:grid;place-items:center;font-size:38px;font-weight:800}
#acceso1b .a-f svg{position:absolute;inset:0;width:112px;height:112px}
#acceso1b .a-f i{position:absolute;right:0;bottom:2px;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:18px;background:#ffd75e;border:3px solid #18234f}
#acceso1b.si .a-f i{background:#35c46a}#acceso1b.no .a-f i{background:#ff6b5e}
#acceso1b h1{margin:0;font-size:clamp(25px,6.6vw,32px);line-height:1.15;letter-spacing:-.01em;text-wrap:balance}
#acceso1b p{margin:0;color:#dbe3ff;text-wrap:pretty}
#acceso1b ol,#acceso1b ul{list-style:none;margin:4px 0;padding:6px 18px;width:100%;text-align:left;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.16);border-radius:18px}
#acceso1b li{display:flex;gap:12px;align-items:center;padding:11px 0;color:#b9c4ec}
#acceso1b li+li{border-top:1px solid rgba(255,255,255,.12)}
#acceso1b li>span:first-child{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:13px;font-weight:800;border:2px solid rgba(255,255,255,.35)}
#acceso1b li.ok,#acceso1b li.ya{color:#fff}#acceso1b li.ok>span:first-child{background:#35c46a;border-color:#35c46a;color:#06260f}
#acceso1b li.ya>span:first-child{border-color:#ffd75e;color:#ffd75e}#acceso1b li.ya{font-weight:700}
#acceso1b .a-n{font-size:14px;color:#b9c4ec}
#acceso1b button{font:700 15px system-ui,sans-serif;border-radius:999px;padding:12px 22px;min-height:44px;cursor:pointer;border:1.5px solid rgba(255,255,255,.45);background:transparent;color:#fff}
#acceso1b button.a-p{background:#fff;color:#14182b;border-color:#fff}
#acceso1b button:focus-visible{outline:3px solid #ffd75e;outline-offset:3px}
@media (prefers-reduced-motion:no-preference){#acceso1b.es .a-g{animation:a1bg 2.6s linear infinite;transform-origin:56px 56px}#acceso1b.si .a-f{animation:a1bp .45s ease}}
@keyframes a1bg{to{transform:rotate(360deg)}}@keyframes a1bp{0%{transform:scale(.8)}60%{transform:scale(1.08)}100%{transform:none}}`;

export function crearAcceso({ auth, db, fs, onAuthStateChanged, signOut, esCorreoAdmin, avisarSolicitud, avisar }) {
  const A = { estado: null, permisos: { ...NADA }, datos: null, premium: null };
  let quitar = null, vez = 0, esperando = [];
  const clave = (uid) => "acceso1b_" + uid;
  const recordado = (uid) => { try { return JSON.parse(localStorage.getItem(clave(uid)) || "null"); } catch (e) { return null; } };
  const recordar = (uid, p) => { try { p ? localStorage.setItem(clave(uid), JSON.stringify(p)) : localStorage.removeItem(clave(uid)); } catch (e) {} };
  A.puede = (k) => A.estado === "aceptado" && A.permisos[k] === true;
  A.recordado = (uid) => !!recordado(uid);
  // se cumple cuando se sabe que esta persona está aceptada (si no lo está, no se cumple nunca)
  A.esperar = (u) => new Promise(ok => { if (A.estado === "aceptado" && A.uid === u.uid) ok(); else esperando.push([u.uid, ok]); });

  // ---------- pantalla completa: comprobando, en revisión, aceptado, no aceptado ----------
  function pantalla(tipo, extra = {}) {
    const u = auth.currentUser || {}, nom = String(u.displayName || "").trim(), corto = nom.split(/\s+/)[0] || "";
    let d = document.getElementById("acceso1b");
    if (!d) { d = document.createElement("div"); d.id = "acceso1b"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-live", "polite"); document.body.append(d); document.documentElement.style.overflow = "hidden"; }
    d.className = tipo === "aceptado" ? "si" : tipo === "denegado" ? "no" : "es";
    const color = tipo === "aceptado" ? "#35c46a" : tipo === "denegado" ? "#ff6b5e" : "#ffd75e", ico = tipo === "aceptado" ? "✓" : tipo === "denegado" ? "✕" : "⏳";
    const foto = /^https:\/\//.test(u.photoURL || "") ? `<img src="${H(u.photoURL)}" alt="" referrerpolicy="no-referrer">` : `<b>${H((nom || "?").charAt(0).toUpperCase())}</b>`;
    const cab = `<div class="a-m">1 BACH</div><div class="a-f" aria-hidden="true">${foto}<svg viewBox="0 0 112 112" fill="none" stroke-width="5" stroke-linecap="round"><circle cx="56" cy="56" r="52" stroke="rgba(255,255,255,.16)"/><circle class="a-g" cx="56" cy="56" r="52" stroke="${color}" ${d.className === "es" ? 'stroke-dasharray="96 400"' : ""}/></svg><i>${ico}</i></div>`;
    const cuenta = u.email ? `<p class="a-n">Has entrado como ${H(u.email)}</p>` : "", salir = `<button type="button" data-asalir>Salir o usar otra cuenta</button>`;
    const p = A.permisos, paso = (c, n, t) => `<li class="${c}"><span aria-hidden="true">${n}</span><span>${t}</span></li>`;
    d.innerHTML = `<style>${CSS}</style><div class="a-c">${cab}${
      tipo === "pendiente" ? `<h1>Tu solicitud está en proceso de revisión</h1><p>${corto ? H(corto) + ", el" : "El"} administrador ya la tiene. En cuanto la acepte, esta pantalla cambiará sola y podrás entrar.</p>
        <ol>${paso("ok", "✓", "Solicitud enviada")}${paso("ya", "2", "El administrador la está revisando")}${paso("", "3", "Entras en 1 BACH")}</ol>
        <p class="a-n">Puedes cerrar la página y volver más tarde: tu solicitud no se pierde.</p>${cuenta}${salir}`
      : tipo === "aceptado" ? `<h1>${corto ? "¡Ya puedes entrar, " + H(corto) + "!" : "¡Ya puedes entrar!"}</h1><p>El administrador ha aceptado tu solicitud.</p>
        <ul>${paso("ok", "✓", "Todas las asignaturas")}${paso(p.chat ? "ok" : "", p.chat ? "✓" : "–", p.chat ? "Chat de la clase y mensajes" : "Chat: sin acceso por ahora")}${paso(p.ranking ? "ok" : "", p.ranking ? "✓" : "–", p.ranking ? "Participas en el ranking" : "Ranking: no participas por ahora")}${paso(p.premium ? "ok" : "", p.premium ? "✓" : "–", p.premium ? "Eres un usuario premium: tienes acceso a todo tipo de documentos" : "Documentos premium: sin acceso")}</ul>
        <button type="button" class="a-p" data-aentrar>Entrar</button>`
      : tipo === "denegado" ? `<h1>Tu solicitud no se ha aceptado</h1><p>El administrador no te ha dado acceso a 1 BACH. Si crees que es un error, habla con él.</p>${cuenta}${salir}`
      : `<h1>${extra.fallo ? "No se ha podido comprobar tu acceso" : "Comprobando tu acceso…"}</h1><p>${extra.fallo ? "Revisa la conexión y vuelve a intentarlo." : "Será solo un momento."}</p>${extra.fallo ? `<button type="button" class="a-p" data-aentrar>Reintentar</button>` : ""}${extra.salir ? salir : ""}`}</div>`;
    const e = d.querySelector("[data-aentrar]"), s = d.querySelector("[data-asalir]");
    if (e) { e.onclick = () => location.reload(); e.focus({ preventScroll: true }); }
    if (s) s.onclick = () => signOut(auth).catch(() => {}).then(() => location.replace(RAIZ.href));
  }
  function quitarPantalla() { const d = document.getElementById("acceso1b"); if (d) { d.remove(); document.documentElement.style.overflow = ""; } }

  // ---------- cambios de estado ----------
  function aplicar(uid, estado, permisos, datos) {
    const antes = A.estado, pa = A.permisos, enPantalla = !!document.getElementById("acceso1b");
    A.uid = uid; A.estado = estado; A.permisos = permisos; A.datos = datos || null;
    recordar(uid, estado === "aceptado" ? permisos : null);
    if (estado === "pendiente" || estado === "denegado") {
      // si ya estaba dentro, se recarga para que no quede nada cargado en la página
      if (antes === "aceptado") { location.reload(); return; }
      pantalla(estado); return;
    }
    if (antes === "pendiente" || antes === "denegado") { pantalla("aceptado"); setTimeout(() => location.reload(), 6000); return; }
    if (antes === "aceptado" && pa.chat !== permisos.chat) { location.reload(); return; }
    if (enPantalla) quitarPantalla();
    esperando = esperando.filter(([id, ok]) => { if (id === uid) ok(); return id !== uid; });
    if (antes === "aceptado" && !pa.premium && permisos.premium) avisar('<span class="ic">⭐</span><span><b>Eres un usuario premium.</b> Tienes acceso a todo tipo de documentos.</span>', "", 9000);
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
      if (s.exists()) { clearTimeout(lento); const d = s.data() || {}, e = d.estado === "aceptado" || d.estado === "denegado" ? d.estado : "pendiente"; aplicar(u.uid, e, e === "aceptado" ? permisosDe(d) : { ...NADA }, d); return; }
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
  // pedir el chat: queda apuntado en la ficha del administrador, que puede activarlo o no hacer nada
  A.pedirChat = () => fs.updateDoc(fs.doc(db, "accesos", auth.currentUser.uid), { pideChat: Date.now() });

  // ---------- documentos premium ----------
  A.tarjetaPremium = (titulo) => `<div class="prem-i" aria-hidden="true">🔒</div><h2 id="premT">No eres usuario premium</h2><p>${titulo ? `«${H(titulo)}» es un documento premium` : "Estos son documentos premium"} y no tienes acceso.</p><p>Para abrirlo tienes que hacerte premium: pídeselo al administrador.</p>`;
  // páginas del portal marcadas como premium y abiertas con el enlace directo
  async function mirarPremium() {
    const ruta = location.pathname.slice(RAIZ.pathname.length).replace(/index\.html$/, "");
    if (!ruta) return;
    if (A.permisos.premium) { document.getElementById("prem1b")?.remove(); return; }
    try {
      const [base, cb] = await Promise.all([fetch(new URL("data/clase.json", RAIZ), { cache: "no-store" }).then(r => r.json()), fs.getDoc(fs.doc(db, "clase", "cambios")).then(s => (s.exists() && s.data().recursos) || {}).catch(() => ({}))]);
      const L = [...(base.recursos || []).map(r => ({ ...r, ...(cb[r.id] || {}) })), ...Object.keys(cb).filter(id => cb[id] && cb[id].nuevo).map(id => cb[id])];
      const r = L.find(r => r.premium && !r.borrado && r.url && [ruta, ruta + location.hash].includes(String(r.url).replace(/index\.html/, "")));
      if (r && !A.permisos.premium) A.bloqueoPremium(r.titulo);
    } catch (e) {}
  }
  A.bloqueoPremium = (titulo) => {
    if (document.getElementById("prem1b")) return;
    const d = document.createElement("div"); d.id = "prem1b"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-labelledby", "premT");
    d.innerHTML = `<style>#prem1b{position:fixed;inset:0;z-index:2147481000;display:grid;place-items:center;padding:20px;background:#0b1022;font:16px/1.5 system-ui,sans-serif}#prem1b>div{width:min(420px,100%);background:#fff;color:#14182b;border-radius:20px;padding:28px 24px;text-align:center}#prem1b .prem-i{font-size:44px;line-height:1}#prem1b h2{margin:12px 0 8px;font-size:23px;line-height:1.2}#prem1b p{margin:0 0 12px}#prem1b a{display:inline-block;margin-top:6px;font-weight:700;text-decoration:none;border-radius:999px;padding:12px 24px;background:#14182b;color:#fff}</style><div>${A.tarjetaPremium(titulo)}<a href="${H(RAIZ.href)}">Volver al inicio</a></div>`;
    document.body.append(d); d.querySelector("a").focus();
  };

  // ---------- administración ----------
  A.escuchar = (cb, ko) => fs.onSnapshot(fs.collection(db, "accesos"), s => { const o = {}; s.docs.forEach(d => { o[d.id] = d.data(); }); cb(o); }, ko || (() => {}));
  // el ranking se quita también de usuarios/{uid}, que es lo que leen los compañeros
  A.guardar = async (uid, d) => {
    await fs.setDoc(fs.doc(db, "accesos", uid), { ...d, resuelto: Date.now() }, { merge: true });
    const r = fs.doc(db, "usuarios", uid), ya = (await fs.getDoc(r)).exists(), sinRanking = d.estado !== "aceptado" || d.ranking !== true;
    if (ya) await fs.setDoc(r, { sinRanking }, { merge: true });
    else if (d.estado === "aceptado") await fs.setDoc(r, { nombreGoogle: d.nombre || "Sin nombre", fotoGoogle: d.foto || "", visto: Date.now(), sinRanking });
  };
  A.marcarPremium = async (id, v) => { const r = fs.doc(db, "compartidos", id); if ((await fs.getDoc(r)).exists()) await fs.setDoc(r, { premium: !!v }, { merge: true }); };
  window.acceso1b = window.acceso1b || A;
  return A;
}
