#!/usr/bin/env node
"use strict";
const { readFileSync, existsSync }=require("node:fs"), path=require("node:path"), vm=require("node:vm"), assert=require("node:assert/strict");
const dir=path.resolve(__dirname,"../js");
const lab={settings:{language:"ru"}}, realm=vm.createContext({window:{LAB:lab}, LAB:lab});
function js(f){vm.runInContext(readFileSync(path.join(dir,f),"utf8"),realm,{filename:f});}
js("texts.js");
js("locales.js");
const files=["locale-start-legacy.js","locale-story-legacy.js","locale-staff-legacy.js","locale-survival-legacy.js","locale-character-legacy.js","locale-library-legacy.js","locale-puzzles-legacy.js","locale-guide-legacy.js"];
for(const f of files)if(existsSync(path.join(dir,f)))js(f);
const fmt=s=>lab.i18n.text(s);
const route="Всего 14 шагов: 1 шаг вперёд, затем 2 шага вправо, затем 11 шагов влево, и дальше.";
const before=JSON.stringify(lab.STORY);
for(const [i,k] of ["ru","en","uk","zh"].entries()){
 lab.settings.language=k;
 if(!i){assert.equal(fmt(route),route);continue;}
 const parts=[[/1 step forward.*2 steps right.*11 steps left/],[/1 крок уперед.*2 кроки праворуч.*11 кроків ліворуч/],[/向前1 步.*向右2 步.*向左11 步/]][i-1][0];
 assert.match(fmt(route),parts);
 assert.deepEqual(fmt(route).match(/\d+/g),["14","1","2","11"]);
 const long=Object.values(lab.STORY).map(x=>x.x);
 assert.equal(long.length,80);
 assert.ok(long.every(raw=>fmt(raw)!==raw),"main notes must all translate");
 assert.equal(lab.STAFF_NOTES.length,61);
 assert.ok(lab.STAFF_NOTES.every(raw=>fmt(raw.x)!==raw.x),"staff notes must all translate");
 assert.equal(fmt("Здоровье полное: 123 из 123.").match(/123/g).length,2);
 const scope='Журналы терминала. '+Object.values(lab.STORY)[0].x;
 assert.ok(fmt(scope).includes(fmt(Object.values(lab.STORY)[0].x)),"prefixed note preserved");
 assert.equal(lab.i18n.speechCode(fmt("Сохранить игру")),k);
 assert.equal(lab.i18n.speechCode("English"),"en");
 assert.equal(fmt("2026-12-05"),"2026-12-05");
}
assert.equal(JSON.stringify(lab.STORY),before);
console.log("OK exact story rows, localized runtime routes, numeric integrity, voices and unchanged save data");

if(process.env.CHROMIUM_PATH)(async function browser(){
 const {chromium}=require("playwright"), http=require("node:http");
 const root=path.dirname(dir), serve=http.createServer((req,res)=>{
  const p=path.resolve(root,"."+new URL(req.url,"http://localhost").pathname);
  if(!p.startsWith(root+path.sep)||!existsSync(p)||!require("node:fs").statSync(p).isFile())return res.writeHead(404).end();
  const types={".js":"application/javascript; charset=utf-8",".html":"text/html; charset=utf-8",".ogg":"audio/ogg"};
  res.writeHead(200,{"Content-Type":types[path.extname(p)]||"application/octet-stream"});require("node:fs").createReadStream(p).pipe(res);
 });
 let b;
 try{
  await new Promise(r=>serve.listen(0,"127.0.0.1",r));
  b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--autoplay-policy=no-user-gesture-required"]});
  const p=await b.newPage(),errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.goto("http://127.0.0.1:"+serve.address().port+"/index.html");await p.waitForFunction(()=>window.LAB_READY===true);
  await p.evaluate(()=>{
   window.FIRST_SPEECH=[];
   const speak=LAB.Speech.say;
   LAB.Speech.say=function(t,o){FIRST_SPEECH.push([t,LAB.i18n.speechCode(t)]);return speak.call(this,t,o);};
  });
  await p.keyboard.press("Space");await p.waitForFunction(()=>LAB.ui.screen()==="menu");
  const first=await p.evaluate(()=>{
   const title=document.getElementById("winTitle").textContent;
   const choices=LAB.ui.top().items.map(it=>it.label);
   const speech=FIRST_SPEECH.slice();
   function activate(test){
    const w=LAB.ui.top();
    w.i=w.items.findIndex(test);if(w.i<0)throw Error("Language or settings choice missing");
    LAB.ui.activate();
   }
   activate(it=>it.id==="en");
   const used=[LAB.settings.language];
   for(const lang of ["ru","uk","zh","en"]){
    LAB.ui.mainMenu(true);
    activate(it=>it.label==="Настройки");
    activate(it=>it.id==="language");
    activate(it=>it.id===lang);
    used.push(LAB.settings.language);
   }
   const stored=JSON.parse(localStorage.getItem("lab_settings"));
   LAB.settings.turnBased=1;LAB.settings.autoRead=1;
   return {title,choices,speech,used,stored:stored.language,chosen:stored.languageChosen};
  });
  assert.match(first.title,/Which language would you like to play in/);
  assert.deepEqual(first.choices.slice(0,4),["Русский","English","Українська","简体中文"]);
  assert.ok(first.speech.some(([text,lang])=>/Which language would you like to play in/.test(text)&&lang==="en"));
  assert.deepEqual(first.used,["en","ru","uk","zh","en"]);
  assert.equal(first.stored,"en");assert.equal(first.chosen,1);
  const expected=await p.evaluate(()=>{
   const g=LAB.game;
   g.newGame();LAB.Speech.hush();
   window.L10N_BUFFERS=[];
   const original=LAB.Speech.espBuffer;
   LAB.Speech.espBuffer=function(t,robot,locale){const snd=original.call(this,t,robot,locale);L10N_BUFFERS.push({text:t,locale:locale||LAB.i18n.speechCode(t),size:snd&&snd.length});return snd;};
   const n=LAB.STORY["1-1"];
   g.CUR.fl.items.push({id:"localized-story-pickup",kind:"note",note:"story",L:1,F:1,x:g.G.x,y:g.G.y});
   g.autoPickup();
   return {title:LAB.i18n.text(n.t),opening:LAB.i18n.text(n.x).split(/[.!?]/)[0],pending:g.G.noteList.length};
  });
  assert.ok(expected.pending>0);
  assert.ok((await p.locator("#winTitle").textContent()).includes(expected.title));
  await p.waitForFunction(text=>L10N_BUFFERS.some(x=>x.size>500&&x.locale==="en"&&x.text.includes(text)),expected.opening,{timeout:22000});
  const stable=await p.evaluate(()=>{
   const g=LAB.game,n=g.G.noteList.find(k=>k.src&&k.src.id==="localized-story-pickup");
   const first=JSON.stringify(g.noteFull(n));
   if(!g.saveSlot(1)||!g.loadSlot(1))throw Error("Could not reload save");
   const found=g.G.noteList.find(k=>k.src&&k.src.id==="localized-story-pickup");
   return [first,JSON.stringify(g.noteFull(found))];
  });
  assert.equal(stable[0],stable[1]);
  const opened=await p.evaluate(()=>{
   LAB.ui.inventory();
   const act=prefix=>{
    const w=LAB.ui.top();w.i=w.items.findIndex(it=>it.id===prefix||(typeof it.label==="function"?it.label():it.label).startsWith(prefix));
    if(w.i<0)throw Error(prefix+" not found");LAB.ui.activate();
   };
   act("Архив документов");act("archive-all");
   const w=LAB.ui.top(); w.i=w.items.findIndex(it=>(typeof it.label==="function"?it.label():it.label).includes(LAB.STORY["1-1"].t));
   if(w.i<0)throw Error("Archived note is missing");
   LAB.ui.activate();
   return document.getElementById("win").textContent;
  });
  assert.ok(opened.includes(expected.title)&&opened.includes(expected.opening));
  assert.deepEqual(errors,[]);
  console.log("OK actual Chromium pickup, English eSpeak audio, document archive and reload");
 } finally{if(b)await b.close();serve.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
