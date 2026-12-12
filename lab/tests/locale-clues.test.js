#!/usr/bin/env node
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const labRoot=path.resolve(__dirname,".."),lab={settings:{language:"ru"}};
const ctx=vm.createContext({window:{LAB:lab},LAB:lab});
const html=fs.readFileSync(path.join(labRoot,"index.html"),"utf8");
const locales=Array.from(html.matchAll(/src="js\/(locale[^"]+\.js)"/g),m=>m[1]);
for(const f of ["data.js","texts.js","library_texts.js",...locales]){
 vm.runInContext(fs.readFileSync(path.join(labRoot,"js",f),"utf8"),ctx,{filename:f});
}
const sourceSnapshot=JSON.stringify([lab.NOTES_L,lab.RIDDLES_BASE]);
assert.equal(Object.values(lab.NOTES_L).flat().length,77);
assert.equal(lab.RIDDLES_BASE.length,16);
const expectedAnswers={ru:"тишина",en:"silence",uk:"тиша",zh:"寂静"};
const needle={en:/[A-Za-z]/,uk:/[А-Яа-яІіЄєЇїҐґ]/,zh:/[\u3400-\u9FFF]/};
const rawNote={t:"Без перевода",x:"Без перевода.",a:""};
for(const lang of Object.keys(expectedAnswers)){
 lab.settings.language=lang;
 for(const region of Object.values(lab.NOTES_L)){
  for(const record of region){
   const text=lab.i18n.text(record.x);
   if(lang==="ru")assert.equal(text,record.x);
   else {assert.notEqual(text,record.x);assert.match(text,needle[lang]);}
  }
 }
 assert.equal(lab.clueLocale.riddle(lab.RIDDLES_BASE[0]).a[0],expectedAnswers[lang]);
 for(const rd of lab.RIDDLES_BASE){
  const displayed=lab.clueLocale.riddle(rd);
  assert.equal(displayed.a.length,rd.a.length);
  assert.equal(new Set(displayed.a).size,rd.a.length,"answer wording must not collapse two choices");
  if(lang!=="ru"){
   assert.notEqual(displayed.q,rd.q);
   assert.match(displayed.q,needle[lang]);assert.match(displayed.hint,needle[lang]);
  } else assert.strictEqual(displayed,rd);
  for(const i of [0,1]){
   const src={note:"riddle",room:"Проходная"};
   const note=lab.clueLocale.display(src,i,rawNote,()=>rd);
   if(lang!=="ru"){
    assert.ok(note.x.includes(displayed.a[0]),"note answer must match the visible correct option");
    assert.doesNotMatch(note.x,/\{[a-z]+\}/);
   } else assert.strictEqual(note,rawNote);
  }
 }
 const deep={q:"Неизвестная загадка",a:["правильный","другой"],hint:"Подсказка"};
 assert.strictEqual(lab.clueLocale.riddle(deep),deep);
 assert.strictEqual(lab.clueLocale.display({note:"riddle"},0,rawNote,()=>deep),rawNote);
 for(const [kind,count] of Object.entries({code:4,safe:2,pcpin:3})){
  const results=new Set();
  for(let v=0;v<count;v++){
   const src={note:kind,room:"Проходная",code:"0281"};
   const note=lab.clueLocale.display(src,v,rawNote);
   if(lang!=="ru"){
    assert.match(note.x,/\b0 2 8 1\b/,"leading zero must be audible and preserved");
    assert.equal(src.code,"0281");
    assert.doesNotMatch(note.x,/\{[a-z]+\}/);
    results.add(note.x);
   } else assert.strictEqual(note,rawNote);
  }
  if(lang!=="ru")assert.equal(results.size,count);
 }
 // Keep the stored name intact while translating keys and repair messages.
 const rooms=Object.values(lab.ROOMS).map(r=>r.n).concat(["Лестничная клетка подъёма","Лестничная клетка спуска"]);
 for(const room of rooms){
  const label=lab.i18n.text(room);
  const terminal=lab.clueLocale.terminalCode(room,"0281");
  if(lang==="ru") assert.equal(label,room);
  else {
   assert.ok(lab.i18n.hasExact(room),lang+" "+room);
   assert.match(label,needle[lang]);
   assert.doesNotMatch(label,lang==="uk"?/[ыэёъ]/iu:/\p{Script=Cyrillic}/u);
   const person={fio:"Анна",first:"Анна",post:"врач",sign:"А.",f:true};
   for(const id of ["kd_034","kd_054","c_d14"]){
    const body=lab.localizedArchiveTemplates[id]({au:person,to:person,s3:person,rn:room});
    assert.ok(body.includes(label),lang+" "+id+" "+label);
   }
   const source={note:"code",room,code:"0281"};
   const note=lab.clueLocale.display(source,0,rawNote);
   assert.ok(note.x.includes(label),lang+" "+room+" "+note.x);
   assert.ok(note.x.includes("0 2 8 1"));
   assert.equal(source.room,room);
   assert.ok(terminal.includes("0 2 8 1"));
  }
  assert.ok(terminal.includes(label),room+" "+terminal);
  assert.ok(lab.clueLocale.terminalRepair(room).includes(label));
 }
 const choices=new Set();
 for(const dir of ["N","S","E","W"]){
  const local=lab.clueLocale.display({note:"secret",room:"Проходная",side:dir},0,rawNote);
  if(lang!=="ru"){
   assert.doesNotMatch(local.x,/\{[a-z]+\}/);
   choices.add(local.x);
  }
 }
 if(lang!=="ru")assert.equal(choices.size,4,"the wall cannot change or collapse with localization");
 assert.match(lab.clueLocale.terminalCode("Проходная","0281"),/\b0 2 8 1\b/);
}
assert.equal(JSON.stringify([lab.NOTES_L,lab.RIDDLES_BASE]),sourceSnapshot);
console.log("OK: 77 regional notes, 16 riddles, all generated variants, leading zero and unchanged source records");

if(process.env.CHROMIUM_PATH)(async function browser(){
 const {chromium}=require("playwright"),http=require("node:http");
 const server=http.createServer((req,res)=>{
  const p=path.resolve(labRoot,"."+new URL(req.url,"http://localhost").pathname);
  if(!p.startsWith(labRoot+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile())return res.writeHead(404).end();
  const types={".js":"application/javascript; charset=utf-8",".html":"text/html; charset=utf-8",".ogg":"audio/ogg"};
  res.writeHead(200,{"Content-Type":types[path.extname(p)]||"application/octet-stream"});fs.createReadStream(p).pipe(res);
 });
 let browser;
 try{
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--autoplay-policy=no-user-gesture-required"]});
  const p=await browser.newPage(),errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.addInitScript(()=>localStorage.setItem("lab_settings",JSON.stringify({language:"ru",languageChosen:1,turnBased:1})));
  await p.goto("http://127.0.0.1:"+server.address().port+"/index.html");
  await p.waitForFunction(()=>window.LAB_READY===true);await p.keyboard.press("Space");
  const result=await p.evaluate(()=>{
   const g=LAB.game;
   g.newGame();LAB.Speech.hush();
   const code={id:"locale-0281",kind:"note",note:"code",code:"0281",room:"Проходная"};
   const rd={id:"locale-riddle",kind:"note",note:"riddle",rid:0,room:"Проходная"};
   g.giveItem(code);g.giveItem(rd);
   const key=()=>g.G.noteList.find(n=>n.src&&n.src.id===code.id);
   const clue=()=>g.G.noteList.find(n=>n.src&&n.src.id===rd.id);
   const snapshot=JSON.stringify([g.noteFull(key()),g.noteFull(clue()),key().src,clue().src]);
   let seen=[];
   for(const language of ["en","uk","zh","ru"]){
    LAB.settings.language=language;LAB.i18n.apply();
    const loc=LAB.clueLocale.riddle(g.riddleFor(rd.rid,1));
    let correct=null, wrong=null;
    g.askRiddle(g.riddleFor(rd.rid,1),"Голосовой замок",v=>{if(wrong===null)wrong=v;else correct=v;});
    let menu=LAB.ui.top();
    menu.i=menu.items.findIndex(x=>x.label===loc.a[1]);LAB.ui.activate();
    g.askRiddle(g.riddleFor(rd.rid,1),"Голосовой замок",v=>{correct=v;});
    menu=LAB.ui.top();menu.i=menu.items.findIndex(x=>x.label===loc.a[0]);LAB.ui.activate();
    LAB.ui.closeAll();
    const n=g.archivedNoteForDisplay(key()), hint=g.archivedNoteForDisplay(clue());
    const terminal={id:"locale-terminal",src:{note:"term",c:"0281",cr:"Проходная"},L:1,F:1};
    seen.push({language,correct,wrong,code:n.x,term:g.archivedNoteForDisplay(terminal).x,hint:hint.x,answer:loc.a[0]});
   }
   g.saveSlot(1);g.loadSlot(1);
   return {seen, after:JSON.stringify([g.noteFull(key()),g.noteFull(clue()),key().src,clue().src]),snapshot};
  });
  assert.equal(result.after,result.snapshot);
  for(const x of result.seen){
   assert.equal(x.correct,true);assert.equal(x.wrong,false);
   if(x.language==="ru")assert.match(x.code,/0281/);
   else assert.match(x.code,/0 2 8 1/);
   assert.match(x.term,/0 2 8 1/);
   assert.ok(x.hint.includes(x.answer));
  }
  assert.deepEqual(errors,[]);
  console.log("OK Chromium: real archive and terminal clues, wrong/right lock choices after locale changes, unchanged save");
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
