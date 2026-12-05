#!/usr/bin/env node
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),lab={settings:{language:"ru"}},ctx=vm.createContext({window:{LAB:lab}});
for(const file of ["library_texts.js","locales.js","locale-ark-museum.js","locale-diary-ark.js"])
 vm.runInContext(fs.readFileSync(path.join(root,"js",file),"utf8"),ctx,{filename:file});
const selected=lab.LIB.items.filter(q=>["ks_037","ks_040","ks_041"].includes(q.id));
assert.equal(selected.length,3);
assert.equal(selected.reduce((sum,q)=>sum+q.pages.length,0),21);
const snapshot=JSON.stringify(selected);
for(const language of ["en","uk","zh","ru"]){
 lab.settings.language=language;
 for(const q of selected){
  for(const raw of [q.t,q.a,...q.pages]){
   assert.ok(lab.i18n.hasExact(raw),q.id+": missing complete translation");
   const shown=lab.i18n.text(raw);
   if(language==="ru")assert.equal(shown,raw);else assert.notEqual(shown,raw);
   if(language==="en")assert.doesNotMatch(shown,/[А-Яа-яЁё]/);
   if(language==="zh")assert.match(shown,/[\u3400-\u9fff]/);
  }
 }
 const sonya=selected.find(q=>q.id==="ks_040");
 assert.match(lab.i18n.text(sonya.pages[6]),({ru:/втором уровне.*зелёной полосе/,en:/Level Two.*green stripe/,uk:/другому рівні.*зеленої смуги/,zh:/二级.*绿色的线/})[language]);
}
assert.equal(JSON.stringify(selected),snapshot);
console.log("OK: three diaries, 21 complete entries, preserved navigation hints and raw data");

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
  await p.addInitScript(()=>localStorage.setItem("lab_settings",JSON.stringify({language:"en",languageChosen:1,turnBased:1})));
  await p.goto("http://127.0.0.1:"+server.address().port+"/index.html");
  await p.waitForFunction(()=>window.LAB_READY===true);await p.keyboard.press("Space");
  const r=await p.evaluate(()=>{
   const g=LAB.game,u=LAB.ui;
   g.newGame();LAB.Speech.hush();
   const q=LAB.library.byId("ks_040"), father=LAB.library.byId("ks_041");
   const obj={id:"loc-diary-desk",room:0,x:g.G.x,y:g.G.y};
   g.objState(obj).lib_diary=[q.id,father.id];
   const loc=s=>LAB.i18n.text(s), locale=language=>{LAB.settings.language=language;LAB.i18n.apply();};
   function activate(pred){
    const w=u.top();
    w.i=w.items.findIndex(it=>pred(it,typeof it.label==="function"?it.label():it.label));
    if(w.i<0)throw Error("item not found: "+w.items.map(it=>it.label).join(" / "));
    u.activate();
   }
   const byId=id=>activate(it=>it.id===id);
   const open=doc=>{
    u.closeAll();LAB.library.act(obj,{},"lib",{lib:"diary"});
    activate((it,label)=>label.includes(loc(doc.t)));
   };
   const record=doc=>g.G.noteList.find(n=>n.src&&n.src.lib===doc.id);
   const title=()=>document.getElementById("winTitle").textContent;
   const chunks=()=>u.top().items.map(it=>it.label).join(" ");
   open(q);
   const enPreview=u.top().items.find(it=>it.id==="diary-entry-0").label;
   byId("diary-entry-0");
   const enPage={title:title(),body:chunks()};
   const partialBefore=!!record(q);
   u.closeAll();
   if(!g.saveSlot(1)||!g.loadSlot(1))throw Error("save reload failed");
   const carried=!!g.objState(obj)["pg_"+q.id][0];
   locale("uk");open(q);byId("diary-entry-2");
   const ukPage={title:title(),body:chunks()};
   for(const index of [1,3,4,5]){open(q);byId("diary-entry-"+index);}
   const partialAfter=!!record(q);
   locale("zh");open(q);
   const zhPreview=u.top().items.find(it=>it.id==="diary-entry-6").label;
   byId("diary-entry-6");const zhPage={title:title(),body:chunks()};
   const raw=JSON.stringify(g.noteFull(record(q))),rawId=JSON.stringify(record(q).src);
   const n0=g.G.stats.notes;
   open(q);byId("diary-entry-6");const repeatDidNotAward=g.G.stats.notes===n0;
   open(father);byId("diary-read-all");const fatherFull=chunks();
   if(!record(father))throw Error("read all did not archive diary");
   u.closeAll();
   if(!g.saveSlot(1)||!g.loadSlot(1))throw Error("archive reload failed");
   const after=JSON.stringify(g.noteFull(record(q))),afterId=JSON.stringify(record(q).src);
   const archived=[];
   for(const language of ["zh","en","uk","ru"]){
    locale(language);u.closeAll();u.inventory();
    activate((it,t)=>t.startsWith("Архив документов"));byId("archive-all");
    activate((it,t)=>t.includes(q.t)||t.includes(loc(q.t)));
    archived.push({language,title:title(),body:chunks(),expectedTitle:loc(q.t),expected:q.pages.map(loc)});
   }
   return {enPreview,enPage,partialBefore,partialAfter,carried,ukPage,zhPreview,zhPage,repeatDidNotAward,fatherFull,raw,rawId,after,afterId,archived};
  });
  assert.match(r.enPreview,/Entry 1: Monday/);
  assert.match(r.enPage.title,/Sonya’s Notebook.*entry 1/);
  assert.match(r.enPage.body,/Quark slept on my desk/);
  assert.match(r.ukPage.body,/лісова|лісової школи/);
  assert.match(r.zhPreview,/第 7 条：星期二/);
  assert.match(r.zhPage.body,/沿绿色的线走/);
  assert.match(r.zhPage.body,/存入文档档案/);
  assert.equal(r.partialBefore,false);assert.equal(r.partialAfter,false);
  assert.equal(r.carried,true);assert.equal(r.repeatDidNotAward,true);
  assert.match(r.fatherFull,/我女儿索尼娅/);
  assert.equal(r.raw,r.after);assert.equal(r.rawId,r.afterId);
  for(const a of r.archived){
   assert.ok(a.title.includes(a.expectedTitle),a.title);
   const norm=s=>s.replace(/\s/g,"");
   const normalized=norm(a.body);
   let offset=0;
   for(const page of a.expected){
    const found=normalized.indexOf(norm(page),offset);
    assert.ok(found>=offset,"entry not found in sequence in "+a.language+": "+page.slice(0,60));
    offset=found+norm(page).length;
   }
  }
  assert.deepEqual(errors,[]);
  console.log("OK Chromium: entries, progress through save and locale change, read all, archive reread, no duplicate reward");
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
