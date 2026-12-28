# Pruebas del portal 1 BACH

`sh tools/probar.sh` pasa todas las pruebas (`tests/*.test.js`) en un Chromium sin cabeza con un Firebase simulado (`tests/mock-firebase.js`), así que no tocan la base de datos real.

- `tests/harness.js`: servidor estático, navegador y utilidades (`A.pagina`, `A.abrir`, `A.texto`, `A.datos`…). El Worker de Cloudflare también se simula (`A.worker.respuesta`).
- `MIPANEL_CLAVE=...` (la clave del panel cifrado) prueba además Mi panel con datos; sin ella esa parte se omite.
- Librerías de jsdelivr (marked, DOMPurify, KaTeX): si existen en `tests/libs/node_modules` se usan; si no, el portal usa su texto plano de reserva.

Añadir una prueba: exporta funciones `async (A, ctx) => {...}` desde un archivo `tests/NN-nombre.test.js`.

## Reglas de Firestore

`firestore.rules` se prueba aparte, con el emulador de Firestore (hace falta Java). El portal no usa npm, así que se monta en una carpeta temporal:

```sh
mkdir -p /tmp/reglas && cp -r tests firestore.rules /tmp/reglas/ && cd /tmp/reglas
npm init -y && npm i firebase @firebase/rules-unit-testing && npm i --legacy-peer-deps firebase-tools@14   # la 14 funciona con Java 21; las últimas piden Java 25
npx firebase emulators:exec --only firestore --project demo-1bach "node tests/reglas/reglas.mjs"
```

El repositorio no publica las reglas: después de cambiarlas hay que pegarlas en Firebase → Firestore Database → Reglas → Publicar.
