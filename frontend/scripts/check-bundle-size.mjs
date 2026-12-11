// Budget du JavaScript initial (docs/Documentation-frontend/04-architecture.md §7) :
// somme gzip des scripts chargés par index.html, échec au-delà de la limite. Les modules que
// index.html précharge (`<link rel="modulepreload">`) en font partie : le build les sépare quand
// un module chargé à la demande les partage, mais le navigateur les charge dès le démarrage.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const LIMIT_KB = 200;
const dist = new URL("../dist/", import.meta.url).pathname;
const html = readFileSync(join(dist, "index.html"), "utf8");
const scripts = [
  ...html.matchAll(
    /<(?:script[^>]+src|link[^>]+rel="modulepreload"[^>]+href)="\/(assets\/[^"]+\.js)"/g,
  ),
].map((m) => m[1]);
if (scripts.length === 0) {
  console.error("Aucun script trouvé dans dist/index.html : lancer d'abord npm run build.");
  process.exit(1);
}
const totalKb =
  scripts.reduce((sum, file) => sum + gzipSync(readFileSync(join(dist, file))).length, 0) / 1024;
const line = `JavaScript initial : ${totalKb.toFixed(1)} Ko gzip (limite ${LIMIT_KB} Ko)`;
if (totalKb > LIMIT_KB) {
  console.error(`${line} : budget dépassé.`);
  process.exit(1);
}
console.warn(line);
