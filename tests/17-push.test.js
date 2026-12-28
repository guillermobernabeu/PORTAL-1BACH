// Notificaciones push: el Worker de verdad (con Google, Firestore y FCM simulados) y el perfil del portal.
const assert = require("assert"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const { U, base } = require("./harness");
const b64 = (x) => Buffer.from(typeof x === "string" ? x : JSON.stringify(x)).toString("base64url");
const aFS = (o) => ({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "boolean" ? { booleanValue: v } : typeof v === "number" ? { integerValue: String(v) } : { stringValue: v }])) });

const HUELLA = crypto.createHash("sha256").update("admin@example.com").digest("hex");
async function conWorker(docs, fn) {
  // la lista de administradores se cambia por una de prueba
  const src = fs.readFileSync(path.join(__dirname, "../cloudflare/worker.js"), "utf8").replace(/ADMIN_HS = "[0-9a-f]{64}"/, `ADMIN_HS = "${HUELLA}"`);
  assert.ok(src.includes(HUELLA));
  const worker = (await import("data:text/javascript;base64," + Buffer.from(src + "\n//" + Math.random()).toString("base64"))).default;
  const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  const env = { FIREBASE_SA: JSON.stringify({ client_email: "sa@example.com", private_key: privateKey.export({ type: "pkcs8", format: "pem" }) }) };
  const enviados = [], real = globalThis.fetch;
  const json = (d, status = 200) => new Response(JSON.stringify(d), { status });
  globalThis.fetch = async (url, o = {}) => {
    url = String(url);
    if (url.includes("/jwk/")) return json({ keys: [{ ...publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256" }] });
    if (url.includes("oauth2.googleapis.com")) return json({ access_token: "t" });
    if (url.includes("messages:send")) { const m = JSON.parse(o.body).message; if (m.token === "tok-malo") return json({ error: { message: "Permiso denegado" } }, 403); enviados.push(m); return json({}); }
    const ruta = decodeURIComponent(url.split("/documents/")[1].split("?")[0]);
    // como el Firestore de verdad: un nombre de campo con guiones o puntos va entre comillas invertidas
    for (const k of new URL(url).searchParams.getAll("updateMask.fieldPaths")) if (!/^([a-zA-Z_]\w*|`(?:[^`\\]|\\.)+`)(\.([a-zA-Z_]\w*|`(?:[^`\\]|\\.)+`))*$/.test(k)) return json({ error: { code: 400, message: `Invalid property path "${k}".` } }, 400);
    if (o.method === "PATCH") { const c = JSON.parse(o.body).fields; docs[ruta] = { ...docs[ruta], ...Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v.integerValue ? Number(v.integerValue) : v.stringValue ?? v.booleanValue])) }; return json({}); }
    if (ruta.includes("/")) return docs[ruta] ? json(aFS(docs[ruta])) : json({}, 404);
    return json({ documents: Object.keys(docs).filter(k => k.startsWith(ruta + "/")).map(k => ({ name: k, ...aFS(docs[k]) })) });
  };
  const pedir = async (uid, cuerpo, datos = {}) => {
    const cab = b64({ alg: "RS256", kid: "k1" }), dat = b64({ aud: "portal-1bach-6c1eb", iss: "https://securetoken.google.com/portal-1bach-6c1eb", exp: Math.floor(Date.now() / 1000) + 600, sub: uid, ...datos });
    const firma = crypto.sign("RSA-SHA256", Buffer.from(cab + "." + dat), privateKey).toString("base64url");
    const r = await worker.fetch(new Request("https://w/push", { method: "POST", headers: { Origin: "https://guillermobernabeu.github.io", Authorization: `Bearer ${cab}.${dat}.${firma}` }, body: JSON.stringify(cuerpo) }), env);
    return { estado: r.status, ...(await r.json()) };
  };
  try { await fn(pedir, enviados, docs); } finally { globalThis.fetch = real; }
}
const ALUMNOS = () => ({
  "privado/adm": { email: "admin@example.com" }, "usuarios/adm": { nombre: "Admin", pushToken: "tok-adm", push: true },
  "privado/gon": { email: "gon@example.com" }, "usuarios/gon": { nombre: "Gonzalo", pushToken: "tok-gon", push: true },
});
// navegador con el service worker simulado (el arnés los bloquea)
const paginaPush = async (A, ctx, datos) => {
  await ctx.addInitScript(() => { navigator.serviceWorker.register = async () => ({}); Object.defineProperty(Notification, "permission", { get: () => "granted" }); Notification.requestPermission = async () => "granted"; });
  return A.pagina(ctx, { usuario: U.gon, datos });
};
const conPush = (extra) => { const d = base(); d.clase = { config: { vapid: "Bclave" } }; Object.assign(d.usuarios.u2, extra); return d; };
const yo = async (A, p) => (await A.datos(p)).usuarios.u2;

module.exports = {
  "solicitud: avisa solo al administrador, con el nombre de quien pide": () => conWorker({ ...ALUMNOS(), "accesos/nue": { estado: "pendiente" } }, async (pedir, env) => {
    const r = await pedir("nue", { tipo: "solicitud", a: ["gon"], extra: "otro texto" }, { name: "Nuria Nueva" });
    assert.equal(r.enviados, 1); assert.deepEqual(env.map(m => m.token), ["tok-adm"]);
    assert.ok(/^Nuria Nueva quiere entrar/.test(env[0].data.body)); assert.equal(env[0].data.url, "#solicitudes"); assert.equal(env[0].webpush.headers.Urgency, "high");
  }),
  "solicitud: nada si no hay solicitud pendiente, y 3 avisos al día como mucho": () => conWorker({ ...ALUMNOS(), "accesos/ok": { estado: "aceptado" }, "accesos/nue": { estado: "pendiente" } }, async (pedir, env) => {
    assert.equal((await pedir("nadie", { tipo: "solicitud" })).enviados, 0); assert.equal((await pedir("ok", { tipo: "solicitud" })).enviados, 0); assert.equal(env.length, 0);
    for (let i = 0; i < 5; i++) await pedir("nue", { tipo: "solicitud" }, { name: "Nuria" });
    assert.equal(env.length, 3);
  }),
  "prueba: cada uno se la envía solo a sí mismo": () => conWorker(ALUMNOS(), async (pedir, env) => {
    assert.equal((await pedir("gon", { tipo: "prueba", a: ["adm"] })).enviados, 1); assert.deepEqual(env.map(m => m.token), ["tok-gon"]);
  }),
  "prueba: si Google la rechaza, se dice el motivo": () => conWorker({ "usuarios/mal": { nombre: "Mal", pushToken: "tok-malo", push: true } }, async (pedir) => {
    const r = await pedir("mal", { tipo: "prueba" }); assert.equal(r.enviados, 0); assert.ok(/Permiso denegado/.test(r.error));
  }),
  "sin acceso aceptado no se avisa a nadie, y los avisos de chat solo llegan a quien tiene chat": () => conWorker({ ...ALUMNOS(), "usuarios/sin": { nombre: "Sin", pushToken: "tok-sin", push: true }, "accesos/sin": { estado: "aceptado", chat: false }, "accesos/pen": { estado: "pendiente" }, "usuarios/fue": { pushToken: "tok-fue" }, "accesos/fue": { estado: "denegado", chat: true } }, async (pedir, env) => {
    for (const id of ["pen", "fue", "nadie"]) assert.equal((await pedir(id, { tipo: "adelanto", a: ["gon"] })).estado, 403, id);
    assert.equal((await pedir("sin", { tipo: "mencion", a: ["gon"] })).estado, 403); assert.equal(env.length, 0);
    assert.equal((await pedir("gon", { tipo: "privado", a: ["sin", "fue"] })).enviados, 0); assert.equal(env.length, 0);
    assert.equal((await pedir("gon", { tipo: "mencion", a: ["sin", "adm"] })).enviados, 1); assert.deepEqual(env.map(m => m.token), ["tok-adm"]);
    assert.equal((await pedir("gon", { tipo: "adelanto", a: ["sin", "fue"] })).enviados, 1);
    assert.equal((await pedir("gon", { tipo: "aviso", a: ["sin"] }, { email: "admin@example.com" })).estado, 403, "correo sin verificar");
  }),
  "perfil: activar y enviarse una prueba": async (A, ctx) => {
    const p = await paginaPush(A, ctx, conPush({ push: false })); await A.abrir(p, "#perfil");
    await p.click("[data-pushon]"); await p.waitForTimeout(600);
    assert.equal((await yo(A, p)).pushToken, "fcm-token-prueba");
    A.worker.peticiones.length = 0; await p.click("[data-pushprueba]", { timeout: 4000 }); await p.waitForTimeout(400);
    assert.deepEqual(A.worker.peticiones.filter(x => x.url.endsWith("/push")).map(x => x.cuerpo), [{ tipo: "prueba" }]);
  },
  "abrir el portal en el ordenador no le quita los avisos al móvil; pulsar «Activar aquí», sí": async (A, ctx) => {
    const p = await paginaPush(A, ctx, conPush({ push: true, pushToken: "token-movil" })); await A.abrir(p, "#perfil");
    assert.equal((await yo(A, p)).pushToken, "token-movil");
    assert.ok(/Activar notificaciones aquí.*otro dispositivo/.test(await A.texto(p, ".push-c")));
    await p.click("[data-pushon]"); await p.waitForTimeout(600);
    assert.equal((await yo(A, p)).pushToken, "fcm-token-prueba"); assert.ok(/Notificaciones activadas/.test(await A.texto(p, ".push-c")));
  },
  "un aviso caducado se renueva solo; si la persona lo desactivó, no": async (A, ctx) => {
    let p = await paginaPush(A, ctx, conPush({ push: false, pushToken: "caducado" })); await A.abrir(p, "#perfil");
    let u = await yo(A, p); assert.equal(u.pushToken, "fcm-token-prueba"); assert.equal(u.push, true);
    await p.close();   // si no, su copia de los datos pisa la de la página siguiente
    p = await A.pagina(ctx, { usuario: U.gon, datos: conPush({ push: false }) }); await A.abrir(p, "#perfil");
    assert.ok(!(await yo(A, p)).pushToken);
  },
};
