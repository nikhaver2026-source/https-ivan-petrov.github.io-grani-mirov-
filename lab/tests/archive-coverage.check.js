// Exact source keys only. Generated forms, split translations and prose quality need separate review.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const L={settings:{}},ctx=vm.createContext({window:{LAB:L},LAB:L});
function load(f){vm.runInContext(read(f),ctx,{filename:f});}
load('js/texts.js');load('js/library_texts.js');
for(const [,f] of read('index.html').matchAll(/src="(js\/locale[^"]+\.js)"/g))load(f);
const summary={};
for(const q of L.LIB.items){
 const row=summary[q.kind]??={total:0,templates:0,titleMissing:0,bodyMissing:0};
 row.total++;if(q.tpl)row.templates++;
 const parts=q.pages||[q.x];
 if(!L.i18n.hasExact(q.t))row.titleMissing++;
 if(!parts.length||parts.some(p=>!L.i18n.hasExact(p)))row.bodyMissing++;
}
console.table(summary);
