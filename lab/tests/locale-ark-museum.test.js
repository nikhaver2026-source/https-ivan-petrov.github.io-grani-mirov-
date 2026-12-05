#!/usr/bin/env node
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),lab={settings:{language:"ru"}},ctx=vm.createContext({window:{LAB:lab}});
for(const f of ["library_texts.js","texts.js","locales.js","locale-clues.js","locale-library-legacy.js","locale-ark-museum.js","locale-depth-museums.js"]){
 vm.runInContext(fs.readFileSync(path.join(root,"js",f),"utf8"),ctx,{filename:f});
}
const list=lab.LIB.items.filter(q=>q.kind==="exhibit"),src=JSON.stringify(list);
assert.equal(list.length,54);
assert.deepEqual(["ks","p","c","o","m","i"].map(group=>list.filter(q=>q.id.startsWith(group+"_")).length),[16,8,8,6,8,8]);
for(const lang of ["en","uk","zh","ru"]){
 lab.settings.language=lang;
 for(const q of list){
  assert.equal(q.tpl||q.hid,undefined);
  for(const key of [q.t,q.a,q.x]){
   const shown=lab.i18n.text(key);
   assert.ok(lab.i18n.hasExact(key),key);
   if(lang==="ru")assert.equal(shown,key);
   else{
    if(lang!=="uk"||!["Гармонь","Миска пса Бура"].includes(key))assert.notEqual(shown,key);
    if(lang==="en")assert.doesNotMatch(shown,/[А-Яа-яЁё]/);
    if(lang==="zh")assert.match(shown,/[\u3400-\u9fff]/);
   }
  }
 }
 const summary=lab.archiveLabel("Экспонатов: {total}, прочитано {read}.",{total:16,read:5});
 assert.match(summary,/16/);assert.match(summary,/5/);assert.doesNotMatch(summary,/\{/);
}
assert.equal(src,JSON.stringify(list));
console.log("OK: all 54 museum records across six collections, original records unchanged");

if(process.env.CHROMIUM_PATH)(async function browserTest(){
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
  await p.addInitScript(()=>localStorage.setItem("lab_settings",JSON.stringify({language:"ru",languageChosen:1,turnBased:1})));
  await p.goto("http://127.0.0.1:"+server.address().port+"/index.html");
  await p.waitForFunction(()=>window.LAB_READY===true);await p.keyboard.press("Space");
  const results=[];
  const cases=[
   ["ks_053",1,"第一口竖井的钻头"],["p_e01",11,"钻孔第一米的岩芯"],["c_e01",21,"聚落的第一盏灯"],
   ["o_e01",41,"走向凌晨三点的闹钟"],["m_e02",61,"独耳兔"],["i_e01",81,"第一株幼苗"]
  ];
  for(const setup of cases)results.push(await p.evaluate(([id,depth,chinese])=>{
   const g=LAB.game,u=LAB.ui;g.newGame();LAB.Speech.hush();
   const q=LAB.library.byId(id);
   if(depth>1)g.enterFloor(depth,1,"down",true);
   const obj={id:"museum-locale-case",x:g.G.x,y:g.G.y,room:0};
   const opts={lib:"exhibit"};
   g.objState(obj).lib_exhibit=[q.id]; // Representative vitrine through the real menu entry point.
   function activate(find){
    const w=u.top();
    w.i=w.items.findIndex(it=>find(it,typeof it.label==="function"?it.label():it.label));
    if(w.i<0)throw Error("item not found: "+w.items.map(it=>it.label).join(" / "));
    u.activate();
   }
   const label=s=>(it,t)=>t.startsWith(s);
   const note=()=>g.G.noteList.find(n=>n.src&&n.src.lib===q.id);
   const title=()=>document.getElementById("winTitle").textContent;
   const content=()=>u.top().items.map(it=>it.label).filter(x=>x!=="Закрыть"&&x!==LAB.i18n.text("Закрыть"));
   const locale=language=>{LAB.settings.language=language;LAB.i18n.apply();};
   locale("zh");
   LAB.library.act(obj,{},"lib",opts);
   const unseen=u.top().items.map(x=>x.label).join(" ");
   activate(label("展品："+chinese));
   const live={body:content(),title:title()};
   const raw=JSON.stringify(g.noteFull(note())),ref=JSON.stringify(note().src);
   u.closeAll();
   if(!g.saveSlot(1)||!g.loadSlot(1))throw Error("save reload failed");
   LAB.library.act(obj,{},"lib",opts);
   const seen=u.top().items.map(x=>x.label).join(" ");
   const archived=[];
   for(const language of ["en","uk","zh","ru"]){
    locale(language);u.closeAll();u.inventory();
    activate(label("Архив документов"));
    activate(label("По первой букве названия"));
    const expected=LAB.i18n.text(q.t), letter=expected.charAt(0).toUpperCase();
    activate((it,t)=>t.includes("«"+letter+"»")||t.includes("“"+letter+"”"));
    activate((it,t)=>t.includes(q.t)||t.includes(expected));
    archived.push({language,title:title(),body:content().join(" "),expected,text:LAB.i18n.text(q.x),source:LAB.i18n.text(q.a)});
   }
   return {chinese,unseen,seen,live,archived,rawAfter:JSON.stringify(g.noteFull(note())),refAfter:JSON.stringify(note().src),raw,ref};
  }, setup));
  for(const result of results){
  assert.match(result.unseen,/展品：1 件，已读 0 件/);
  assert.match(result.seen,/展品：1 件，已读 1 件/);
  assert.ok(result.live.title.includes(result.chinese),result.live.title);
  assert.ok(result.live.body.length>1,"Chinese sentences must allow navigation between chunks");
  for(const x of result.archived){
   assert.ok(x.title.includes(x.expected),x.title);
   assert.ok(x.body.includes(x.source),x.body);
   const norm=s=>s.replace(/\s+/g,"");
   assert.ok(norm(x.body).includes(norm(x.text)),x.body);
  }
  assert.equal(result.rawAfter,result.raw);assert.equal(result.refAfter,result.ref);
  }
  assert.deepEqual(errors,[]);
  console.log("OK Chromium: six depth collections via vitrine, Chinese paragraph navigation, localized initials, and archive reread after save/reload");
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
