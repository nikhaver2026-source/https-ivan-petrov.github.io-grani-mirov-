#!/usr/bin/env node
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),lab={settings:{language:"ru"}},ctx=vm.createContext({window:{LAB:lab}});
for(const file of ["library_texts.js","locales.js","locale-ark-museum.js","locale-diary-ark.js","locale-diary-foothills.js","locale-depth-museums.js","locale-diary-cradle.js","locale-diary-reflection.js","locale-diary-memory.js","locale-diary-wellspring.js"])
 vm.runInContext(fs.readFileSync(path.join(root,"js",file),"utf8"),ctx,{filename:file});
const selected=lab.LIB.items.filter(q=>q.kind==="diary"&&q.era==="K");
assert.equal(selected.length,8);
assert.equal(selected.reduce((sum,q)=>sum+q.pages.length,0),58);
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
 const guard=selected.find(q=>q.id==="ks_038"), cook=selected.find(q=>q.id==="ks_039");
 const checks={
  ru:[/сорок человек.*каждые полторы минуты/,/карту на второй уровень/,/сорок сухих пайков на тридцать суток.*смена В.*в Ядро/,/без двадцати полночь/],
  en:[/Forty people.*ninety seconds/,/keycard to Level Two/,/forty field rations, enough for thirty days.*Shift C.*the Core/,/twenty to midnight/],
  uk:[/сорок людей.*кожні півтори хвилини/,/Картку на другий рівень/,/сорок сухих пайків на тридцять діб.*зміна В.*до Ядра/,/за двадцять хвилин північ/],
  zh:[/四十个人.*一分半钟/,/第二级的门卡/,/四十份干粮.*三十天.*丙班.*核心区/,/二十三点四十分/]
 }[language];
 [guard.pages[1],guard.pages[6],cook.pages[1],cook.pages[3]].forEach((raw,i)=>assert.match(lab.i18n.text(raw),checks[i]));
 const sonya=selected.find(q=>q.id==="ks_040");
 const nurse=selected.find(q=>q.id==="ks_042"), cryo=selected.find(q=>q.id==="ks_043"), viv=selected.find(q=>q.id==="ks_044");
 const added={
  ru:[/Двадцатое февраля/,/Свет в конце смены/,/капсулу номер семь.*Перевести на первый уровень/,/для Гидры плоскую пластиковую карточку/],
  en:[/20 February/,/Light at the End of the Shift/,/Pod Seven.*Transfer to Level One/,/flat plastic card in Hydra’s feed bucket/],
  uk:[/Двадцяте лютого/,/Світло наприкінці зміни/,/капсулу номер сім.*Перевести на перший рівень/,/пластикову картку.*кормом для Гідри/],
  zh:[/二月二十日/,/下班前的灯火/,/七号舱.*转移至第一级/,/塑料卡塞进九头蛇的饲料桶/]
 }[language];
 [nurse.pages[2],nurse.pages[5],cryo.pages[2],viv.pages[5]].forEach((raw,i)=>assert.match(lab.i18n.text(raw),added[i]));
 assert.match(lab.i18n.text(sonya.pages[2]),added[0]);
 assert.match(lab.i18n.text(sonya.pages[5]),added[1]);
 assert.match(lab.i18n.text(sonya.pages[6]),({ru:/втором уровне.*зелёной полосе/,en:/Level Two.*green stripe/,uk:/другому рівні.*зеленої смуги/,zh:/二级.*绿色的线/})[language]);
}
assert.equal(JSON.stringify(selected),snapshot);
const foothills=lab.LIB.items.filter(q=>q.kind==="diary"&&q.id.startsWith("p_y"));
const source=JSON.stringify(foothills);
assert.deepEqual(Array.from(foothills,q=>q.pages.length),[8,7,7,7,6]);
const march={ru:"Двенадцатое марта, вторник",en:"12 March, Tuesday",uk:"Дванадцяте березня, вівторок",zh:"三月十二日，星期二"};
const september={ru:"Первое сентября",en:"1 September",uk:"Перше вересня",zh:"九月一日"};
for(const language of ["en","uk","zh","ru"]){
 lab.settings.language=language;
 for(const q of foothills){
  for(const raw of [q.t,q.a,...q.pages]){
   assert.ok(lab.i18n.hasExact(raw),q.id+": missing text");
   const shown=lab.i18n.text(raw);
   if(language==="ru")assert.equal(shown,raw);else assert.notEqual(shown,raw);
   if(language==="en")assert.doesNotMatch(shown,/[А-Яа-яЁё]/);
   if(language==="zh")assert.match(shown,/[\u3400-\u9fff]/);
  }
  assert.ok(q.pages.map(lab.i18n.text).some(x=>x.startsWith(march[language])));
  if(q.id==="p_y01"||q.id==="p_y03")assert.ok(q.pages.map(lab.i18n.text).some(x=>x.startsWith(september[language])));
 }
}
for(const language of ["en","uk","zh","ru"]){
 lab.settings.language=language;
 const byId=id=>foothills.find(q=>q.id===id);
 const hints={
  ru:[/Керн семьдесят семь/,/Сберегите для Гали/,/Вдох номер один/],
  en:[/Core sample seventy-seven/,/Keep this for Galya/,/Breath Number One/],
  uk:[/Керн сімдесят сім/,/Збережіть для Галі/,/Вдих номер один/],
  zh:[/七十七号岩芯/,/替加莉娅留着/,/第一声吸气/]
 }[language];
 [byId("p_y02").pages[5],byId("p_y04").pages[6],byId("p_y05").pages[1]].forEach((raw,i)=>assert.match(lab.i18n.text(raw),hints[i]));
}
assert.equal(JSON.stringify(foothills),source);
const cradle=lab.LIB.items.filter(q=>q.kind==="diary"&&q.era==="C");
const cradleSource=JSON.stringify(cradle);
assert.deepEqual(Array.from(cradle,q=>q.pages.length),[6,6,7,6,6]);
for(const language of ["en","uk","zh","ru"]){
 lab.settings.language=language;
 for(const q of cradle){
  for(const raw of [q.t,q.a,...q.pages]){
   assert.ok(lab.i18n.hasExact(raw),q.id+": missing text");
   const translated=lab.i18n.text(raw);
   if(language==="ru")assert.equal(translated,raw);else assert.notEqual(translated,raw);
  }
 }
 const time={
  ru:[/Сон пятнадцатый/,/три коротких и один долгий/,/десять дней/],
  en:[/Fifteenth sleep/,/three short and one long/,/ten days/],
  uk:[/П’ятнадцятий сон/,/три короткі й одне довге/,/десять днів/],
  zh:[/第十五次入梦/,/三短一长/,/十天/]
 }[language];
 const [cook,bumblebee,dasha,listeners,clock]=cradle;
 assert.match(lab.i18n.text(cook.pages[3]),time[0]);assert.match(lab.i18n.text(dasha.pages[6]),time[0]);
 assert.match(lab.i18n.text(listeners.pages[4]),time[1]);assert.match(lab.i18n.text(clock.pages[5]),time[2]);
 const inscription=lab.LIB.items.find(q=>q.id==="c_e08");
 const name={en:"Alyona Stupina",uk:"Альона Ступіна",zh:"阿廖娜·斯图皮娜",ru:"Алёна Ступина"}[language];
 assert.equal(lab.i18n.text(cook.a),name);
 assert.ok(lab.i18n.text(inscription.x).includes(name));
}
assert.equal(JSON.stringify(cradle),cradleSource);
const reflection=lab.LIB.items.filter(q=>q.kind==="diary"&&q.era==="O");
assert.deepEqual(Array.from(reflection,q=>q.pages.length),[7,7,7,7,7,7]);
const rawReflection=JSON.stringify(reflection);
for(const language of ["en","uk","zh","ru"]){
 lab.settings.language=language;
 for(const q of reflection){
  for(const raw of [q.t,q.a,...q.pages]){
   assert.ok(lab.i18n.hasExact(raw),q.id+": missing complete translation");
   if(language==="ru")assert.equal(lab.i18n.text(raw),raw);else assert.notEqual(lab.i18n.text(raw),raw);
  }
 }
 const same={
  en:[/eleven bars/i,/the twelfth bar/i,/knock three times.*Two knocks.*One means/],
  uk:[/одинадцять тактів/i,/на дванадцятому такті/i,/стукайте тричі.*Двічі.*Один раз/],
  zh:[/十一小节/,/第十二小节/,/敲三下.*回两下.*回一下/],
  ru:[/одиннадцать тактов/i,/на двенадцатом такте/i,/стучите тремя.*Двумя.*Одним/]
 }[language];
 const [vera,matvey]=reflection;
 assert.match(lab.i18n.text(vera.pages[2]),same[0]);
 assert.match(lab.i18n.text(matvey.pages[5]),same[0]);
 assert.match(lab.i18n.text(vera.pages[5]),same[1]);
 assert.match(lab.i18n.text(matvey.pages[5]),same[1]);
 assert.match(lab.i18n.text(matvey.pages[6]),same[2]);
 const [,,tikhon,roman]=reflection;
 const concordance={
  en:[/Three knocks/i,/Forty seconds/i,/never speaks first/],
  uk:[/Три удари/i,/Сорок секунд/i,/першим він не говорить ніколи/],
  zh:[/三下/,/四十秒/,/它从来不先开口/],
  ru:[/Три удара/i,/Сорок секунд/i,/первым он не говорит никогда/]
 }[language];
 assert.match(lab.i18n.text(tikhon.pages[6]),concordance[0]);
 assert.match(lab.i18n.text(roman.pages[5]),concordance[0]);
 assert.match(lab.i18n.text(matvey.pages[1]),concordance[1]);
 assert.match(lab.i18n.text(roman.pages[2]),concordance[1]);
 assert.match(lab.i18n.text(tikhon.pages[4]),concordance[2]);
 const [,,,,mark,projectionist]=reflection;
 const calls={
  en:[/Goldfinch to Nest/,/Parrot/,/Forty seconds/i,/going backwards/],
  uk:[/Щиглик — Гнізду/,/Папуга/,/Сорок секунд/i,/іде назад/],
  zh:[/金翅雀呼叫鸟巢/,/鹦鹉/,/四十秒/,/倒走/],
  ru:[/Щегол — Гнезду/,/Попугай/,/Сорок секунд/i,/идут назад/]
 }[language];
 assert.match(lab.i18n.text(mark.pages[2]),calls[0]);
 assert.match(lab.i18n.text(mark.pages[2]),calls[1]);
 assert.match(lab.i18n.text(mark.pages[0]),calls[2]);
 assert.match(lab.i18n.text(projectionist.pages[3]),calls[3]);
 assert.equal(projectionist.pages[0],projectionist.pages[6]);
 assert.equal(lab.i18n.text(projectionist.pages[0]),lab.i18n.text(projectionist.pages[6]));
}
assert.equal(JSON.stringify(reflection),rawReflection);
const memory=lab.LIB.items.filter(q=>q.kind==="diary"&&q.era==="M");
const memorySource=JSON.stringify(memory);
assert.deepEqual(Array.from(memory,q=>q.pages.length),[6,6,6]);
for(const language of ["en","uk","zh","ru"]){
 lab.settings.language=language;
 for(const q of memory){
  for(const raw of [q.t,q.a,...q.pages]){
   assert.ok(lab.i18n.hasExact(raw),q.id+": missing translation");
   if(language==="ru")assert.equal(lab.i18n.text(raw),raw);else assert.notEqual(lab.i18n.text(raw),raw);
  }
 }
 const [kirill,courier,operator]=memory;
 const terms={
  en:[/RU-17/,/KR-12/,/My name is Tuesday/,/eight degrees above zero/,/Watchman/],
  uk:[/РУ-17/,/КР-12/,/Мене звуть Вівторок/,/плюс вісім/,/Сторож/],
  zh:[/RU-17/,/KR-12/,/我叫星期二/,/零上八度/,/守卫/],
  ru:[/РУ-17/,/КР-12/,/Меня зовут Вторник/,/плюс восемь/,/Сторож/]
 }[language];
 const exhibit=lab.LIB.items.find(q=>q.id==="m_e02");
 [kirill.pages[4],courier.pages[0],courier.pages[5],operator.pages[1],operator.pages[3]].forEach((raw,i)=>assert.match(lab.i18n.text(raw),terms[i]));
 assert.match(lab.i18n.text(exhibit.x),terms[1]);
 assert.match(lab.i18n.text(exhibit.x),terms[4]);
}
assert.equal(JSON.stringify(memory),memorySource);
const wells=lab.LIB.items.filter(q=>q.kind==="diary"&&q.era==="I");
const wellSource=JSON.stringify(wells);
assert.deepEqual(Array.from(wells,q=>q.pages.length),[7,7,6,6,6,6]);
for(const language of ["en","uk","zh","ru"]){
 lab.settings.language=language;
 for(const q of wells){
  for(const raw of [q.t,q.a,...q.pages]){
   assert.ok(lab.i18n.hasExact(raw),q.id+": missing translation");
   if(language==="ru")assert.equal(lab.i18n.text(raw),raw);else assert.notEqual(lab.i18n.text(raw),raw);
  }
 }
 const [rakitin,agniya,academic]=wells;
 const terms={
  en:[/23:40/,/Forty years and three days/,/ninety seconds/],
  uk:[/двадцять трет[яю] сорок/,/Сорок років і три дні/,/дев’яносто секунд/],
  zh:[/二十三点四十分/,/四十年和三天/,/九十秒/],
  ru:[/двадцать три сорок/,/Сорок лет и три дня/,/девяносто секунд/]
 }[language];
 assert.match(lab.i18n.text(rakitin.pages[0]),terms[0]);
 assert.match(lab.i18n.text(academic.pages[0]),terms[0]);
 assert.match(lab.i18n.text(rakitin.pages[6]),terms[1]);
 assert.match(lab.i18n.text(agniya.pages[1]),terms[2]);
 assert.match(lab.i18n.text(academic.pages[4]),terms[2]);
 const [,,,tisha,vetrov,thyme]=wells;
 const shared={
  en:[/eight harvests/i,/to ninety/,/Forty-one seconds/,/Elm.*Maple.*Alder.*Rowan/],
  uk:[/вісім урожаїв/i,/до дев’яноста/,/Сорок одна секунда/,/В’яз.*Клен.*Вільха.*Горобина/],
  zh:[/八[次回]收成/,/数到九十/,/四十一秒/,/榆树.*枫树.*桤木.*花楸/],
  ru:[/восемь урожаев/i,/до девяноста/,/Сорок одна секунда/,/Вяз.*Клён.*Ольха.*Рябина/]
 }[language];
 assert.match(lab.i18n.text(agniya.pages[0]),shared[0]);assert.match(lab.i18n.text(tisha.a),shared[0]);
 assert.match(lab.i18n.text(tisha.pages[3]),shared[1]);assert.match(lab.i18n.text(vetrov.pages[2]),shared[2]);
 assert.match(lab.i18n.text(agniya.pages[5]),shared[3]);assert.match(lab.i18n.text(thyme.pages[3]),shared[3]);
}
assert.equal(JSON.stringify(wells),wellSource);
const catalog=lab.LIB.items.filter(q=>q.kind==="diary");
assert.equal(catalog.length,33);assert.equal(catalog.reduce((sum,q)=>sum+q.pages.length,0),222);
for(const q of catalog)for(const raw of [q.t,q.a,...q.pages])assert.ok(lab.i18n.hasExact(raw),q.id);
console.log("OK: all 33 diaries and 222 entries, shared clues intact");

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
   const guard=LAB.library.byId("ks_038"), cook=LAB.library.byId("ks_039");
   const obj={id:"loc-diary-desk",room:0,x:g.G.x,y:g.G.y};
   const nurse=LAB.library.byId("ks_042"), cryo=LAB.library.byId("ks_043"), viv=LAB.library.byId("ks_044");
   g.objState(obj).lib_diary=[q.id,father.id,guard.id,cook.id,nurse.id,cryo.id,viv.id];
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
   locale("en");open(guard);byId("diary-entry-6");const guardPage=chunks();
   open(guard);byId("diary-read-all");
   locale("zh");open(cook);byId("diary-entry-3");const cookPage=chunks();
   open(cook);byId("diary-read-all");
   locale("en");open(cryo);byId("diary-entry-2");const cryoPage=chunks();
   locale("zh");open(viv);byId("diary-entry-5");const vivPage=chunks();
   open(nurse);byId("diary-read-all");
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
   locale("uk");u.closeAll();u.inventory();
   activate((it,t)=>t.startsWith("Архив документов"));byId("archive-all");
   activate((it,t)=>t.includes(cook.t)||t.includes(loc(cook.t)));
   const cookArchive=chunks();
   u.closeAll();u.inventory();
   activate((it,t)=>t.startsWith("Архив документов"));byId("archive-all");
   activate((it,t)=>t.includes(nurse.t)||t.includes(loc(nurse.t)));
   const nurseArchive=chunks();
   return {enPreview,enPage,partialBefore,partialAfter,carried,ukPage,zhPreview,zhPage,repeatDidNotAward,fatherFull,raw,rawId,after,afterId,archived,guardPage,cookPage,cookArchive,cryoPage,vivPage,nurseArchive};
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
  assert.match(r.guardPage,/keycard to Level Two/);
  assert.match(r.cookPage,/二十三点四十分/);
  assert.match(r.cookArchive,/сорок сухих пайків/);
  assert.match(r.cryoPage,/Pod Seven/);
  assert.match(r.vivPage,/塑料卡塞进九头蛇的饲料桶/);
  assert.match(r.nurseArchive,/Світло наприкінці зміни/);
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
  const foot=await p.evaluate(()=>{
   const g=LAB.game,u=LAB.ui;u.closeAll();g.newGame();g.enterFloor(11,1,"down",true);
   const take=(test)=>{
    const w=u.top();w.i=w.items.findIndex(test);
    if(w.i<0)throw Error("missing Foothills menu item: "+w.items.map(x=>x.label).join(" / "));
    u.activate();
   };
   const locale=l=>{LAB.settings.language=l;LAB.i18n.apply();};
   const q=LAB.library.byId("p_y01"), teacher=LAB.library.byId("p_y03");
   const desk={id:"loc-foothills-desk",room:0,x:g.G.x,y:g.G.y};
   const nina=LAB.library.byId("p_y02"), wife=LAB.library.byId("p_y04"), tape=LAB.library.byId("p_y05");
   g.objState(desk).lib_diary=[q.id,teacher.id,nina.id,wife.id,tape.id];
   function open(doc,lang){
    locale(lang);u.closeAll();LAB.library.act(desk,{},"lib",{lib:"diary"});
    take(it=>it.label.includes(LAB.i18n.text(doc.t)));
   }
   const title=()=>document.getElementById("winTitle").textContent;
   const body=()=>u.top().items.map(it=>it.label).join(" ");
   open(q,"en");
   const preview=u.top().items.find(it=>it.id==="diary-entry-7").label;
   take(it=>it.id==="diary-entry-7");
   const foreman={title:title(),body:body()};
   open(teacher,"zh");take(it=>it.id==="diary-read-all");
   const direct=body();
   open(nina,"zh");take(it=>it.id==="diary-entry-5");const sample=body();
   open(wife,"en");take(it=>it.id==="diary-entry-6");const ring=body();
   open(tape,"en");take(it=>it.id==="diary-read-all");
   u.closeAll();
   if(!g.saveSlot(2)||!g.loadSlot(2))throw Error("Foothills save reload failed");
   locale("uk");u.inventory();
   take(it=>it.label.startsWith("Архив документов"));
   take(it=>it.id==="archive-all");
   take(it=>it.label.includes(teacher.t)||it.label.includes(LAB.i18n.text(teacher.t)));
   const archive=body();
   u.closeAll();u.inventory();
   take(it=>it.label.startsWith("Архив документов"));
   take(it=>it.id==="archive-all");
   take(it=>it.label.includes(tape.t)||it.label.includes(LAB.i18n.text(tape.t)));
   return {preview,foreman,direct,archive,sample,ring,tapeArchive:body(),L:g.G.L};
  });
  assert.match(foot.preview,/Entry 8: 12 March, Tuesday/);
  assert.match(foot.foreman.title,/Notebook Two.*entry 8/);
  assert.match(foot.foreman.body,/Let everyone be home tonight/);
  assert.match(foot.direct,/二十二个孩子，一个不少/);
  assert.match(foot.archive,/Дванадцяте березня, вівторок/);
  assert.match(foot.sample,/七十七号岩芯/);
  assert.match(foot.ring,/Keep this for Galya/);
  assert.match(foot.tapeArchive,/Вдих номер один/);
  assert.equal(foot.L,11);
  const deep=await p.evaluate(()=>{
   const g=LAB.game,u=LAB.ui;u.closeAll();g.newGame();g.enterFloor(21,1,"down",true);
   const cook=LAB.library.byId("c_y01"), listeners=LAB.library.byId("c_y04"), clock=LAB.library.byId("c_y05");
   const desk={id:"loc-cradle-desk",room:0,x:g.G.x,y:g.G.y};
   g.objState(desk).lib_diary=[cook.id,listeners.id,clock.id];
   const locale=l=>{LAB.settings.language=l;LAB.i18n.apply();};
   function take(test){
    const w=u.top();
    w.i=w.items.findIndex(test);
    if(w.i<0)throw Error("missing Cradle menu item: "+w.items.map(it=>it.label).join(" / "));
    u.activate();
   }
   function open(q,language){
    locale(language);u.closeAll();LAB.library.act(desk,{},"lib",{lib:"diary"});
    take(it=>it.label.includes(LAB.i18n.text(q.t)));
   }
   const body=()=>u.top().items.map(it=>it.label).join(" ");
   open(cook,"zh");
   const preview=u.top().items.find(it=>it.id==="diary-entry-3").label;
   take(it=>it.id==="diary-entry-3");const bread=body();
   open(listeners,"en");take(it=>it.id==="diary-entry-4");const clue=body();
   open(clock,"en");take(it=>it.id==="diary-read-all");
   u.closeAll();if(!g.saveSlot(3)||!g.loadSlot(3))throw Error("failed to reload Cradle save");
   locale("uk");u.inventory();
   take(it=>it.label.startsWith("Архив документов"));take(it=>it.id==="archive-all");
   take(it=>it.label.includes(clock.t)||it.label.includes(LAB.i18n.text(clock.t)));
   return {preview,bread,clue,archive:body(),L:g.G.L};
  });
  assert.match(deep.preview,/第 4 条：第十五次入梦/);
  assert.match(deep.bread,/四十块面包皮/);
  assert.match(deep.clue,/three short and one long/);
  assert.match(deep.archive,/десять днів/);
  assert.equal(deep.L,21);
  const ref=await p.evaluate(()=>{
   const g=LAB.game,u=LAB.ui;u.closeAll();g.newGame();g.enterFloor(41,1,"down",true);
   const vera=LAB.library.byId("o_y01"),matvey=LAB.library.byId("o_y02");
   const desk={id:"loc-reflection-desk",room:0,x:g.G.x,y:g.G.y};
   const tikhon=LAB.library.byId("o_y03"),roman=LAB.library.byId("o_y04");
   const mark=LAB.library.byId("o_y05"),projectionist=LAB.library.byId("o_y06");
   g.objState(desk).lib_diary=[vera.id,matvey.id,tikhon.id,roman.id,mark.id,projectionist.id];
   const locale=l=>{LAB.settings.language=l;LAB.i18n.apply();};
   function take(test){
    const w=u.top();w.i=w.items.findIndex(test);
    if(w.i<0)throw Error("missing Reflection menu item: "+w.items.map(it=>it.label).join(" / "));
    u.activate();
   }
   function open(q,language){
    locale(language);u.closeAll();LAB.library.act(desk,{},"lib",{lib:"diary"});
    take(it=>it.label.includes(LAB.i18n.text(q.t)));
   }
   const body=()=>u.top().items.map(it=>it.label).join(" ");
   open(vera,"en");take(it=>it.id==="diary-entry-5");const bars=body();
   open(matvey,"zh");take(it=>it.id==="diary-entry-6");const knocks=body();
   open(matvey,"en");take(it=>it.id==="diary-read-all");
   open(tikhon,"en");take(it=>it.id==="diary-entry-4");const tikhonEntry=body();
   open(roman,"zh");take(it=>it.id==="diary-read-all");
   open(mark,"en");take(it=>it.id==="diary-entry-2");const radio=body();
   open(projectionist,"zh");take(it=>it.id==="diary-entry-6");const loopEntry=body();
   open(projectionist,"zh");take(it=>it.id==="diary-read-all");
   u.closeAll();if(!g.saveSlot(3)||!g.loadSlot(3))throw Error("failed to reload Reflection save");
   locale("uk");u.inventory();
   take(it=>it.label.startsWith("Архив документов"));take(it=>it.id==="archive-all");
   take(it=>it.label.includes(matvey.t)||it.label.includes(LAB.i18n.text(matvey.t)));
   const archive=body();
   u.closeAll();u.inventory();
   take(it=>it.label.startsWith("Архив документов"));take(it=>it.id==="archive-all");
   take(it=>it.label.includes(roman.t)||it.label.includes(LAB.i18n.text(roman.t)));
   const romanArchive=body();
   u.closeAll();u.inventory();
   take(it=>it.label.startsWith("Архив документов"));take(it=>it.id==="archive-all");
   take(it=>it.label.includes(projectionist.t)||it.label.includes(LAB.i18n.text(projectionist.t)));
   const loop=LAB.i18n.text(projectionist.pages[0]).replace(/\s/g,"");
   const occurrences=body().replace(/\s/g,"").split(loop).length-1;
   return {bars,knocks,archive,tikhonEntry,romanArchive,radio,loopEntry,occurrences,L:g.G.L};
  });
  assert.match(ref.bars,/At the twelfth bar he took my hand/);
  assert.match(ref.knocks,/敲三下.*回两下.*回一下/);
  assert.match(ref.archive,/стукайте тричі.*Двічі.*Один раз/);
  assert.match(ref.tikhonEntry,/it never speaks first/);
  assert.match(ref.romanArchive,/три удари в стіну/i);
  assert.match(ref.radio,/Goldfinch to Nest/);
  assert.match(ref.loopEntry,/星期二。在俱乐部放了那部讲邮递员的喜剧/);
  assert.equal(ref.occurrences,2);
  assert.equal(ref.L,41);
  const stores=await p.evaluate(()=>{
   const g=LAB.game,u=LAB.ui;u.closeAll();g.newGame();g.enterFloor(61,1,"down",true);
   const kirill=LAB.library.byId("m_y01"),courier=LAB.library.byId("m_y02"),operator=LAB.library.byId("m_y03");
   const desk={id:"loc-memory-desk",room:0,x:g.G.x,y:g.G.y};
   g.objState(desk).lib_diary=[kirill.id,courier.id,operator.id];
   function take(test){
    const w=u.top();w.i=w.items.findIndex(test);
    if(w.i<0)throw Error("missing Memory Stores item: "+w.items.map(it=>it.label).join(" / "));
    u.activate();
   }
   const locale=l=>{LAB.settings.language=l;LAB.i18n.apply();};
   function open(q,language){
    locale(language);u.closeAll();LAB.library.act(desk,{},"lib",{lib:"diary"});
    take(it=>it.label.includes(LAB.i18n.text(q.t)));
   }
   const body=()=>u.top().items.map(it=>it.label).join(" ");
   open(kirill,"en");take(it=>it.id==="diary-entry-4");const robot=body();
   open(courier,"zh");take(it=>it.id==="diary-entry-5");const nickname=body();
   open(operator,"zh");take(it=>it.id==="diary-read-all");
   u.closeAll();if(!g.saveSlot(3)||!g.loadSlot(3))throw Error("failed to reload Memory Stores save");
   locale("uk");u.inventory();
   take(it=>it.label.startsWith("Архив документов"));take(it=>it.id==="archive-all");
   take(it=>it.label.includes(operator.t)||it.label.includes(LAB.i18n.text(operator.t)));
   return {robot,nickname,archive:body(),L:g.G.L};
  });
  assert.match(stores.robot,/RU-17/);
  assert.match(stores.nickname,/我叫星期二/);
  assert.match(stores.archive,/Нагорі ясно, плюс вісім/);
  assert.equal(stores.L,61);
  const well=await p.evaluate(()=>{
   const g=LAB.game,u=LAB.ui;u.closeAll();g.newGame();g.enterFloor(81,1,"down",true);
   const rakitin=LAB.library.byId("i_y01"),agniya=LAB.library.byId("i_y02"),academic=LAB.library.byId("i_y03");
   const desk={id:"loc-wellspring-desk",room:0,x:g.G.x,y:g.G.y};
   const tisha=LAB.library.byId("i_y04"),vetrov=LAB.library.byId("i_y05"),thyme=LAB.library.byId("i_y06");
   g.objState(desk).lib_diary=[rakitin.id,agniya.id,academic.id,tisha.id,vetrov.id,thyme.id];
   function take(test){
    const w=u.top();w.i=w.items.findIndex(test);
    if(w.i<0)throw Error("missing Wellspring item: "+w.items.map(it=>it.label).join(" / "));
    u.activate();
   }
   const locale=l=>{LAB.settings.language=l;LAB.i18n.apply();};
   function open(q,language){
    locale(language);u.closeAll();LAB.library.act(desk,{},"lib",{lib:"diary"});
    take(it=>it.label.includes(LAB.i18n.text(q.t)));
   }
   const body=()=>u.top().items.map(it=>it.label).join(" ");
   open(rakitin,"en");take(it=>it.id==="diary-entry-6");const count=body();
   open(agniya,"zh");take(it=>it.id==="diary-entry-1");const rhythm=body();
   open(academic,"zh");take(it=>it.id==="diary-read-all");
   open(tisha,"zh");take(it=>it.id==="diary-entry-3");const countChild=body();
   open(vetrov,"en");take(it=>it.id==="diary-entry-2");const key=body();
   open(thyme,"en");take(it=>it.id==="diary-read-all");
   u.closeAll();if(!g.saveSlot(3)||!g.loadSlot(3))throw Error("failed to reload Wellspring save");
   locale("uk");u.inventory();
   take(it=>it.label.startsWith("Архив документов"));take(it=>it.id==="archive-all");
   take(it=>it.label.includes(academic.t)||it.label.includes(LAB.i18n.text(academic.t)));
   const archive=body();
   u.closeAll();u.inventory();
   take(it=>it.label.startsWith("Архив документов"));take(it=>it.id==="archive-all");
   take(it=>it.label.includes(thyme.t)||it.label.includes(LAB.i18n.text(thyme.t)));
   return {count,rhythm,archive,countChild,key,thymeArchive:body(),L:g.G.L};
  });
  assert.match(well.count,/Forty years and three days/);
  assert.match(well.rhythm,/九十秒/);
  assert.match(well.archive,/дев’яносто секунд між стібками/);
  assert.match(well.countChild,/数到九十/);
  assert.match(well.key,/Forty-one seconds/);
  assert.match(well.thymeArchive,/Кіт — сусід/);
  assert.equal(well.L,81);
  assert.deepEqual(errors,[]);
  console.log("OK Chromium: entries, progress through save and locale change, read all, archive reread, no duplicate reward");
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
