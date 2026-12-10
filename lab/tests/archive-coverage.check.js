// Exact source keys and registered generators; use runtime tests for actual rendering.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const L={settings:{}},ctx=vm.createContext({window:{LAB:L},LAB:L});
function load(f){vm.runInContext(read(f),ctx,{filename:f});}
load('js/texts.js');load('js/library_texts.js');load('js/annex_texts.js');
for(const [,f] of read('index.html').matchAll(/src="(js\/locale[^"]+\.js)"/g))load(f);
const summary={};
const seen = new Set();
const records = [
 ...L.LIB.items.map(q => [q.kind, q]),
 ...L.ANNEX_T.books.map(q => ['annexBook', {...q, id: 'a_' + q.id}]),
];
for(const [category,q] of records){
 if(seen.has(q.id))continue;
 seen.add(q.id);
 const row=summary[category]??={total:0,templates:0,localizedTemplates:0,titleMissing:0,bodyMissing:0,incomplete:0,unchanged:0};
 row.total++;if(q.tpl)row.templates++;
 const generated=!!(q.tpl && L.localizedArchiveTemplates?.[q.id]);
 if(generated)row.localizedTemplates++;
 const parts=q.pages||[q.x];
 // Count records with a registered key that still returns the source in any target language.
 if([q.t,...parts].some(s=>L.i18n.hasExact(s)&&['en','uk','zh'].some(lang=>{
  L.settings.language=lang;return L.i18n.text(s)===s;
 })))row.unchanged++;
 const titleMissing=!L.i18n.hasExact(q.t);
 const bodyMissing=q.tpl ? !generated : !parts.length||parts.some(p=>!L.i18n.hasExact(p));
 if(titleMissing)row.titleMissing++;
 if(bodyMissing)row.bodyMissing++;
 if(titleMissing||bodyMissing)row.incomplete++;
}
console.table(summary);
