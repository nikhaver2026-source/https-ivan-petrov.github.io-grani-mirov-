#!/usr/bin/env node
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),lab={settings:{language:"ru"}};
const ctx=vm.createContext({window:{LAB:lab},LAB:lab});
for(const f of ["data.js","texts.js","locales.js","locale-residents.js","resident-voices.js"]){
 vm.runInContext(fs.readFileSync(path.join(root,"js",f),"utf8"),ctx,{filename:f});
}
const stories=[...Object.keys(lab.PROFS).flatMap(k=>lab.STORIES[k]),...["helper","meddroid","archivist"].flatMap(k=>lab.ROBOT_LINES[k])];
assert.equal(stories.length,39);
const source=[...stories,...lab.LIFE,...lab.VIEW], original=JSON.stringify(source);
assert.equal(source.length,55);
for(const lang of ["en","uk","zh","ru"]){
 lab.settings.language=lang;
 for(const raw of source){
  const spoken=lab.residentLocale.line(raw);
  if(lang==="ru")assert.equal(spoken,raw);else assert.notEqual(spoken,raw);
  if(lang==="zh")assert.match(spoken,/[\u3400-\u9fff]/);
  if(lang==="en")assert.doesNotMatch(spoken,/[А-Яа-яЁё]/);
 }
 for(const name of Object.values(lab.NAMES).flat()){
  const n=lab.residentLocale.name(name);
  assert.ok(n, name);
  if(lang==="en")assert.match(n,/^[A-Za-z]+$/);
  if(lang==="zh")assert.match(n,/^[\u3400-\u9fff]+$/);
  if(lang==="uk")assert.doesNotMatch(n,/[ыэёъ]/i);
  if(lang==="ru")assert.equal(n,name);
 }
 for(const [k,p] of Object.entries(lab.PROFS)){
  assert.ok(lab.i18n.hasExact(k));
  if(p.f)assert.ok(lab.i18n.hasExact(p.f));
 }
 assert.match(lab.residentLocale.label("Опись образцов. Вами найдено: {count}.",{count:17}),/17/);
 assert.equal(lab.residentLocale.line("Неизвестная реплика"),"Неизвестная реплика");
}
assert.equal(JSON.stringify(source),original);
assert.equal(lab.residentVoice({prof:"Инженер",female:false},
 lab.STORIES["Инженер"][0].replace("[строил|строила]","строил")).file,"residents/eng-m-1.wav");
console.log("OK: 39 resident/robot lines, 16 bio fragments, names, title forms and Russian recording keys");

if(process.env.CHROMIUM_PATH)(async function browserTest(){
 const {chromium}=require("playwright"),http=require("node:http");
 const mime={".js":"application/javascript; charset=utf-8",".html":"text/html; charset=utf-8"};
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
  const result=await p.evaluate(()=>{
   const g=LAB.game;g.newGame();LAB.Speech.hush();
   const sounds=[], originalSay=LAB.Speech.say;
   LAB.Speech.say=function(t,o){
    const line=LAB.i18n.text(t);
    sounds.push({line,locale:LAB.i18n.speechCode(line),clip:o&&o.resident&&o.resident.file});
    return originalSay.call(this,t,o);
   };
   const n={id:"loc-npc",key:"1-1-locale",n:"Елена Соколова",first:"Елена",last:"Соколова",female:true,
    prof:"Инженер",robot:false,tier:1,room:0,life:0,view:0};
   function open(x){
    LAB.ui.closeAll();
    x.x=g.G.x+1;x.y=g.G.y;g.CUR.fl.npcs=[x];
    g.CUR.focus={type:"npc",ref:x};g.CUR.lastBump=Date.now();
    g.interact();
    return LAB.ui.top();
   }
   function activate(label){
    const w=LAB.ui.top();
    w.i=w.items.findIndex(x=>x.label===label||LAB.i18n.text(x.label)===label);
    if(w.i<0)throw new Error(label+" not found: "+w.items.map(x=>x.label).join(" / "));
    sounds.length=0;LAB.ui.activate();
    return sounds.slice();
   }
   function turnTo(language){LAB.settings.language=language;LAB.i18n.apply();}
   open(n);const ru=activate("Поговорить");
   let offers=LAB.quests.offers(n);
   if(!offers.length||!LAB.quests.accept(n,offers[0]))throw new Error("could not accept quest");
   const quest=()=>g.G.quests.find(q=>q.giver===n.key);
   const raw=JSON.stringify(quest());
   turnTo("en");open(n);const en=activate("Talk");
   open(n);const ongoing=document.getElementById("win").textContent;
   turnTo("uk");open(n);const uk=activate("Поговорити");
   if(!g.saveSlot(1)||!g.loadSlot(1))throw new Error("save reload failed");
   delete n.talk;
   turnTo("zh");open(n);const zh=activate("交谈");
   open(n);const bio=activate("询问对方的往事");
   const robot={id:"loc-archive",key:"1-1-locale-archive",robot:true,type:"archivist",n:LAB.ROBOT_NPC.archivist.n,room:0};
   open(robot);const robotLine=activate("交谈");
   open(robot);const catalogue=activate("询问样本");
   return {ru,en,uk,zh,bio,robotLine,catalogue,ongoing,raw,loaded:JSON.stringify(quest()),mem:g.CUR.fs.npc[n.key].t};
  });
  const exact=(stream,re,locale)=>assert.ok(stream.some(x=>re.test(x.line)&&x.locale===locale),JSON.stringify(stream));
  exact(result.ru,/строила эти двери/,"ru");
  assert.ok(result.ru.some(x=>x.clip==="residents/eng-f-1.wav"));
  exact(result.en,/Yelena Sokolova: The floor’s magnetron/,"en");
  exact(result.uk,/Олена Соколова: Ліфт возить/,"uk");
  exact(result.zh,/叶莲娜·索科洛娃：这些门是我造的/,"zh");
  exact(result.bio,/在裂隙出现的那一夜/,"zh");
  exact(result.robotLine,/档案室已开放/,"zh");
  exact(result.catalogue,/样本目录。已找到样本：0 份/,"zh");
  assert.match(result.ongoing,/Job:|Turn in job:/);
  assert.equal(result.raw,result.loaded);
  assert.equal(result.mem,1);
  assert.deepEqual(errors,[]);
  console.log("OK Chromium: resident/robot menus, selected speech locale, original clip, stable dialogue cycle and active quest after reload");
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
