import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { ROOT, structure } from './site-paths.mjs';
import { deliveryFiles, PREFIX, TOKEN, formatPage, publicPath } from './internal-link-contract.mjs';
import { buildPage } from '../techos/lib/page.mjs';
import { buildTree } from '../techos/lib/model.mjs';
const runtime=fs.readFileSync(ROOT+'/src/compartido/internal-links.js','utf8');
const context={window:{}, URL};
vm.runInNewContext(runtime,context);
const api=context.window.ILATEK_LINKS;
for(const base of ['example.com','https://example.com','https://example.com/','http://example.com///']) {
  assert.equal(api.normalize(base),'https://example.com');
  assert.equal(api.join(base,'/cotizacion'),'https://example.com/cotizacion');
  assert.equal(api.replace(PREFIX+'/servicios?x=1#detalle',TOKEN,base),'https://example.com/servicios?x=1#detalle');
}
for(const invalid of ['javascript:alert(1)','data:text/html,test','https://user:pass@example.com','https://example.com?query=1','{{custom_values.website_url}}','https://https://example.com','//evil.com',''])
  assert.equal(api.normalize(invalid),'',`Invalid base accepted: ${invalid}`);
assert.equal(api.join('https://example.com/base/','/base/servicios'),'https://example.com/base/servicios');
assert.equal(api.replace('tel:123','{{custom_values.business__phone}}','456'),'tel:123');
let anchorCount=0,blocks=0;
const files=deliveryFiles();
function audit(html,label) {
  for(const m of html.matchAll(/<a\b[^>]*?\bhref=(["'])(.*?)\1/gi)) {
    anchorCount++;
    assert.ok(!/^(?:\{\{custom_values\.website_url\}\}|https?:\/\/(?:www\.)?ilatekpr\.com(?:\/|$)|\/(?!\/)|#[^#])/.test(m[2]),`${label}: nonstandard href ${m[2]}`);
    if(m[2].includes(TOKEN)) assert.ok(m[2].startsWith(PREFIX+'/'),`${label}: missing HTTPS/path ${m[2]}`);
  }
  const linkUrls=[...html.matchAll(/\b(?:href|src)\s*=\s*["']([^"']*)["']/gi)].map(m=>m[1]);
  assert.ok(linkUrls.every(u=>!u.includes('https://https://')),`${label}: duplicate protocol in href/src`);
  assert.ok(!html.includes("var url=website.replace"),`${label}: old dynamic carousel URL`);
  for(const s of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if(!s[2].trim() || /\bsrc=/.test(s[1])) continue;
    /application\/ld\+json/.test(s[1])?JSON.parse(s[2]):new vm.Script(s[2],{filename:label});blocks++;
  }
}
for(const file of files){
  const html=fs.readFileSync(ROOT+'/'+file,'utf8'); audit(html,file);
  assert.equal(formatPage(html,publicPath(file),{headOnly:/HEAD-TEMPLATE|head-seo|head-original|performance-head/.test(file)}),html,`Not idempotent: ${file}`);
}
for(const page of buildTree()) audit(buildPage(page),'generated/'+page.slug);
// El menú "Acerca de Nosotros" apunta a la landing /conocenos: el destino tiene
// que existir y ninguna copia puede conservar la ruta antigua (/limpieza), que
// no corresponde a ninguna página del sitio.
const homeFile='home/es/landing-pages/ghl-home-multiservicios.html';
assert.ok(fs.existsSync(ROOT+'/conocenos/es/landing-pages/conocenos.html'),'/conocenos: la landing del menú no existe');
assert.equal((fs.readFileSync(ROOT+'/'+homeFile,'utf8').match(/id="ilatek-conocenos"/g)||[]).length,1,`${homeFile}: exactly one #ilatek-conocenos section`);
let aboutMenuPages=0;
for(const file of files){
  const html=fs.readFileSync(ROOT+'/'+file,'utf8');
  assert.ok(!html.includes('/limpieza/#ilatek-conocenos'),`${file}: "Acerca de Nosotros" still targets a page that does not exist`);
  // En una copia EN el destino correcto es la sección equivalente del Home inglés.
  const isEnglish = html.includes('ILATEK:EN-COPY');
  if(!html.includes('Acerca de Nosotros')&&!html.includes('About Us')) continue;
  // Mientras no exista el Home inglés, una copia EN enlaza al Home español:
  // /en/#... sería un 404. Al crear el Home EN la regla se endurece sola.
  const enHome=fs.existsSync(ROOT+'/home/en/landing-pages/home.en.html');
  // El nav es una sola fuente: todas las copias comparten `/#ilatek-conocenos`.
  // En una copia EN el runtime lo reescribe a la sección del Home inglés
  // (`/en/home#ilatek-conocenos`), así que el destino efectivo es el correcto.
  const aboutPath = '/conocenos';
  if(isEnglish && enHome){
    assert.ok(html.includes("path === '/' ? '/en/home' : '/en' + path"),`${file}: el runtime EN no traduce el Home a /en/home`);
  }
  assert.equal((html.match(new RegExp('data-ilatek-path="'+aboutPath.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'"','g'))||[]).length,2,`${file}: both About links must target ${aboutPath}`);
  aboutMenuPages++;
}
assert.ok(aboutMenuPages>=50,`About menu present on too few pages: ${aboutMenuPages}`);
console.log(JSON.stringify({files:files.length,pages:structure.pages.length,anchorsAndGeneratedAnchors:anchorCount,
  parsedScriptBlocks:blocks,generatedRoofPages:buildTree().length,aboutMenuPages,urlNormalization:'passed',idempotence:'passed'},null,2));
