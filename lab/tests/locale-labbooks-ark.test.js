#!/usr/bin/env node
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),lab={settings:{language:"ru"}},ctx=vm.createContext({window:{LAB:lab}});
for(const f of ["library_texts.js","locales.js","locale-ark-museum.js","locale-diary-ark.js","locale-labbooks-ark.js"])
 vm.runInContext(fs.readFileSync(path.join(root,"js",f),"utf8"),ctx,{filename:f});
const entries=lab.LIB.items.filter(q=>/^ks_07[34578]$/.test(q.id)),snap=JSON.stringify(entries);
assert.equal(entries.length,5);
for(const lang of ["en","uk","zh","ru"]){
 lab.settings.language=lang;
 const checks={
  en:[/03:00.*four seconds/,/four and a half seconds/,/semitone lower/,/RU-4/,/Subject Seven/,/Option four/],
  uk:[/03:00.*чотири секунди/,/чотири з половиною секунди/,/пів тону нижче/,/РУ-4/,/номер сім/,/Четвертий варіант/],
  zh:[/三点整.*四秒/,/四秒半/,/低了半音/,/RU-4/,/七号受试者/,/方案四/],
  ru:[/ноль три ноль-ноль.*четыре секунды/i,/четыре с половиной секунды/,/полтона ниже/,/РУ-4/,/номер семь/,/Вариант четвёртый/]
 }[lang];
 const [range,robot,power,silence,echo]=entries;
 [power.x,power.x,power.x,robot.x,echo.x,echo.x].forEach((key,i)=>assert.match(lab.i18n.text(key),checks[i]));
 assert.match(lab.i18n.text(silence.x),checks[0]);
 for(const r of entries){
  for(const k of [r.t,r.a,r.x]){
   assert.ok(lab.i18n.hasExact(k));
   if(lang==="ru")assert.equal(lab.i18n.text(k),k);else assert.notEqual(lab.i18n.text(k),k);
  }
  assert.equal(lab.i18n.text(r.x).split("\n\n").length,r.x.split("\n\n").length);
 }
}
assert.equal(JSON.stringify(entries),snap);
console.log("OK: five complete logs, exact figures, voice options and intact source");

if(process.env.CHROMIUM_PATH)(async function(){
 const {chromium}=require("playwright"),http=require("node:http");
 const mime={".js":"application/javascript;charset=utf-8",".html":"text/html;charset=utf-8"};
 const server=http.createServer((req,res)=>{
  const file=path.resolve(root,"."+new URL(req.url,"http://localhost").pathname);
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
  res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"application/octet-stream"});fs.createReadStream(file).pipe(res);
 });
 let browser;
 try{
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--autoplay-policy=no-user-gesture-required"]});
  const p=await browser.newPage(),errors=[];p.on("pageerror",e=>errors.push(e.message));
  await p.addInitScript(()=>localStorage.setItem("lab_settings",JSON.stringify({language:"en",languageChosen:1,turnBased:1,autoRead:1})));
  await p.goto("http://127.0.0.1:"+server.address().port+"/index.html");
  await p.waitForFunction(()=>window.LAB_READY===true);await p.keyboard.press("Space");
  await p.evaluate(()=>{
   LAB.game.newGame();LAB.Speech.hush();window.LABBOOK_AUDIO=[];
   const original=LAB.Speech.espBuffer;
   LAB.Speech.espBuffer=function(text,robot){
    const buffer=original.call(this,text,robot);
    LABBOOK_AUDIO.push({text,language:LAB.i18n.speechCode(text),len:buffer&&buffer.length});
    return buffer;
   };
   const g=LAB.game,q=LAB.library.byId("ks_077");
   const desk={id:"loc-labbook-desk",room:0,x:g.G.x,y:g.G.y};
   g.objState(desk).lib_labbook=[q.id];LAB.library.act(desk,{},"lib",{lib:"labbook"});
   const menu=LAB.ui.top();
   if(!menu.items.some(x=>x.label.includes("Pages: 1, read: 0.")))throw Error("missing localized counter");
   menu.i=menu.items.findIndex(x=>x.label.includes("Anechoic Chamber Log"));
   if(menu.i<0)throw Error("missing localized title");
   LAB.Speech.hush(); // Skip the fixture menu announcement before reading the document.
   LAB.ui.activate();
  });
  await p.waitForFunction(()=>{
   const spoken=LABBOOK_AUDIO.filter(a=>a.len>500&&a.language==="en"&&!/[А-Яа-яЁё]/.test(a.text)).map(a=>a.text).join(" ");
   return /Anechoic Chamber Log.*Fedoseyeva/.test(spoken);
  },null,{timeout:22000});
  const r=await p.evaluate(()=>{
   const g=LAB.game,u=LAB.ui;
   const n=()=>g.G.noteList.find(x=>x.src&&x.src.lib==="ks_077");
   const before=JSON.stringify([n().src,g.noteFull(n())]);
   u.closeAll();if(!g.saveSlot(1)||!g.loadSlot(1))throw Error("save reload failed");
   const after=JSON.stringify([n().src,g.noteFull(n())]);
   LAB.settings.language="zh";LAB.i18n.apply();u.inventory();
   const take=test=>{
    const w=u.top();w.i=w.items.findIndex(test);
    if(w.i<0)throw Error("missing archive item");u.activate();
   };
   take(x=>x.label.startsWith("Архив документов"));take(x=>x.id==="archive-all");
   take(x=>x.label.includes("消声室日志")||x.label.includes("Журнал безэховой камеры"));
   return {before,after,title:document.getElementById("winTitle").textContent,read:u.top().items.map(x=>x.label).join(" ")};
  });
  assert.equal(r.before,r.after);
  assert.match(r.title,/消声室日志/);
  assert.match(r.read,/凌晨三点整/);
  assert.match(r.read,/消失了四秒/);
  assert.deepEqual(errors,[]);
  console.log("OK Chromium: translated page and count, real English eSpeak audio, Chinese archive and unchanged saves");
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
