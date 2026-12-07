/* Un fallo que ya pasó (el interruptor del contador de visitas «no hacía nada»): leer el evento demasiado tarde.
   Al pulsar una casilla o elegir en un desplegable, React los devuelve a su valor de antes en cuanto termina el
   clic (luego los pone bien cuando cambian los datos). Si el valor se lee después, dentro de lo que guarda
   (env.enviar o write), se guarda el valor viejo y no cambia nada. Hay que leerlo antes:
     onChange={(e) => { const v = e.target.checked; env.enviar(() => guardar(v)); }}
   Ejecuta: npm test */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = fileURLToPath(new URL("../src", import.meta.url));
const archivos = (dir) => readdirSync(dir, { withFileTypes: true })
  .flatMap((d) => (d.isDirectory() ? archivos(join(dir, d.name)) : /\.(jsx?|mjs)$/.test(d.name) ? [join(dir, d.name)] : []));
const TARDE = /\b(enviar|write)\(\s*(?:async\s*)?\(\)\s*=>[^\n]*\be\.(target|currentTarget)\b/;

test("ningún guardado lee la casilla o el desplegable cuando ya es tarde (e.target dentro de enviar o write)", () => {
  const mal = [];
  for (const f of archivos(SRC)) {
    readFileSync(f, "utf8").split("\n").forEach((linea, i) => { if (TARDE.test(linea)) mal.push(f.slice(SRC.length - 3) + ":" + (i + 1)); });
  }
  assert.deepEqual(mal, [], "Lee el valor antes de llamar a enviar/write, como en el comentario de arriba");
});

test("la comprobación de arriba sí detecta el fallo", () => {
  assert.ok(TARDE.test(`onChange={(e) => env.enviar(() => cambiarPublico(e.target.checked))}`));
  assert.ok(TARDE.test(`onChange={(e) => env.enviar(() => cambiar("oportunidades", o.id, { estado: e.target.value }))}`));
  assert.ok(!TARDE.test(`onChange={(e) => { const v = e.target.checked; env.enviar(() => cambiar("proyectos", p.id, { acepta_donaciones: v })); }}`));
});
