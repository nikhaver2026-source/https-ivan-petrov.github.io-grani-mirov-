// Run directly with Node. Exercise the real library with deterministic game services.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = f => fs.readFileSync(require('node:path').join(__dirname,'..',f),'utf8');
let menu, shown, spoken, xp;
let era, level;
const fresh = () => ({L:level,F:1,notes:{},noteList:[],stats:{}});
const L = {settings:{}, agen:{eraOf:()=>era}, Rng:()=>({shuffle(){}}),
  game:{G:fresh(),objState:o=>o,placeName:()=>'',advanceTime(){},gainXP:n=>xp+=n},
  ui:{menu:(title,items,opt)=>{menu={title,items,opt}},note:(title,x)=>{shown={title,x}}},
  say:s=>{spoken=s}};
const ctx=require('node:vm').createContext({window:{LAB:L}});
function load(f){require('node:vm').runInContext(read(f),ctx,{filename:f});}
load('js/library_texts.js');
for(const [,f] of read('index.html').matchAll(/<script src="(js\/locale[^"]+\.js)"/g))
  if(/^js\/locale(s|-(ark-museum|library-legacy|labbooks-cradle|specimens-cradle))\.js$/.test(f))load(f);
load('js/library.js');
const languages=['ru','en','uk','zh'];
const open=ids=>L.library.act({lib_specimen:ids},null,'lib',{lib:'specimen'});
const flat=s=>s.replace(/\s+/g,' ');
era='C';level=37;
const ids=['rc_s01','rc_s02','rc_s03','rc_s04','rc_s05','rc_s06','rc_s07'];
for(const lang of languages){
 L.settings.language=lang;L.game.G=fresh();xp=0;
 open([]);menu.items[0].fn();assert.equal(spoken,menu.items[0].label);
 const labels=[spoken,menu.title];open(ids);
 for(const [i,id] of ids.entries()){
  const q=L.library.byId(id),tr=L.i18n.text,item=menu.items[i+1];
  for(const s of [q.t,q.a,q.x,...q.x.split('\n\n')]){
   assert.ok(L.i18n.hasExact(s),id);
   if(lang!=='ru')assert.notEqual(tr(s),s);
  }
  assert.equal(tr(q.x),q.x.split('\n\n').map(tr).join('\n\n'));
  assert.ok(item.label.includes(tr(q.t)),lang+' '+id);
  item.fn();assert.equal(shown.title,tr(q.t));assert.ok(shown.x.includes(tr(q.a)));
  assert.ok(flat(shown.x).endsWith(flat(tr(q.x))));
  const seen=menu.opt.rebuild()[i+1];assert.notEqual(seen.label,item.label);seen.fn();
  labels.push(item.label,seen.label,shown.title,shown.x);
  const clues={
   rc_s01:['первые две','first two','Перші дві','前两份'],
   rc_s02:['Искра','Spark','Іскра','火花'],
   rc_s03:['младшая, средняя, старшая','Youngest, middle, eldest','молодша, середня, старша','最小的，中间的，最大的'],
   rc_s05:['двенадцатой минуте','twelfth minute','дванадцятій хвилині','第十二分钟'],
   rc_s06:['«ля»','single note, A','ноті, ля','一个音，拉'],
   rc_s07:['на тон выше','a whole tone higher','на тон вище','升高一个全音']
  };
  if(clues[id])assert.ok(tr(q.x).includes(clues[id][languages.indexOf(lang)]),lang+' '+id);
  if(id==='rc_s04')assert.equal(tr(q.x).toLowerCase().split(['тридцать шесть и шесть','thirty-six point six','тридцять шість і шість','三十六点六'][languages.indexOf(lang)]).length,5);
 }
 menu.opt.rebuild()[0].fn();labels.push(spoken);assert.match(spoken,new RegExp(ids.length+'.*'+ids.length));
 for(const s of labels){
  assert.doesNotMatch(s,/undefined|\{\w+\}|\uFFFD/);
  if(lang==='en'||lang==='zh')assert.doesNotMatch(s,/\p{Script=Cyrillic}/u);
  if(lang==='uk')assert.doesNotMatch(s,/[ыэъё]/i);
  assert.equal(L.i18n.speechCode(s),lang);
 }
 assert.equal(xp,2*ids.length);assert.equal(L.game.G.noteList.length,ids.length);
 const save=JSON.stringify(L.game.G);L.game.G=JSON.parse(save);
 for(const next of languages){
  L.settings.language=next;
  for(const {src} of L.game.G.noteList){
   const q=L.library.byId(src.lib),raw=L.library.noteText(src),view=L.library.readingDisplay(src,raw)||raw;
   assert.equal(view.t,L.i18n.text(q.t));assert.equal(view.a,L.i18n.text(q.a));assert.equal(flat(view.x),flat(L.i18n.text(q.x)));
  }
 }
 assert.equal(JSON.stringify(L.game.G),save);console.log(lang,'specimens passed');
}
