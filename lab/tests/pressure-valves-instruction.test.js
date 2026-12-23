// Exercise the actual menu and localization at each pressure boundary.
"use strict";
const assert=require("node:assert/strict"), vm=require("node:vm"), fs=require("node:fs"), path=require("node:path");
const heard=[],timers=[];
const lab={settings:{language:"ru"},game:{G:{L:15}},UI:{ok(){},error(){}},atmos:{play(){}}};
const ctx=vm.createContext({window:{LAB:lab},console,setTimeout:f=>timers.push(f),clearTimeout(){}});
for(const f of ["data","world","puzzles","puzzles5","locales","locale-puzzles-legacy"])vm.runInContext(fs.readFileSync(path.join(__dirname,"../js",f+".js"),"utf8"),ctx,{filename:f});
lab.say=t=>heard.push(lab.i18n.text(t));
let menu,condition,intro,enter,results;
const label=i=>typeof i.label==="function"?i.label():i.label;
lab.ui={note(title,body,after){condition=lab.i18n.text(body);intro=lab.i18n.text(title+". "+body);enter=after;},menu(title,items,opts){menu={items,opts}},closeAll(){menu=null}};
function open(lang,seed,d){
 lab.settings.language=lang;heard.length=0;results=[];
 lab.puzzles.open("valves",seed,ok=>results.push(ok),{diff:d});
 const last=lab.puzzles._last;enter();return last;
}
function choose(prefix){
 const x=menu.items.find(it=>label(it)===prefix||label(it).startsWith(prefix+":"));
 assert.ok(x,prefix);
 x.fn();if(menu&&menu.opts.rebuild)menu.items=menu.opts.rebuild();
}
function pressure(){
 return label(menu.items.find(it=>label(it).startsWith("Давление в баках:")));
}
const base={ru:/Если от открытия или закрытия.*Попытка не тратится.*без потери попытки/s,en:/If opening or closing.*This does not use an attempt.*without using an attempt/s,uk:/Якщо від відкриття чи закриття.*Спроба не витрачається.*без втрати спроби/s,zh:/如果开启或关闭.*不扣除尝试次数.*恢复初始状态/s};
const cap={ru:/превысит 12.*Это стоит одной попытки/s,en:/go above 12.*This costs one attempt/s,uk:/перевищить 12.*коштує однієї спроби/s,zh:/超过 12.*扣除一次尝试机会/s};
for(const lang of ["ru","en","uk","zh"]){
 const clean=s=>{if(lang==="en"||lang==="zh")assert.doesNotMatch(s,/\p{Script=Cyrillic}/u,s);};
 for(const [seed,d,moves,lastMove,reset] of [[3,0,[1,3],1,false],[1,1,[1,2,4],1,false],[1,2,[4,5,6],5,false],[4,2,[3,7,4],7,true]]){
  const last=open(lang,seed,d);
  assert.match(condition,base[lang]);clean(condition);clean(intro);
  if(d===2)assert.match(condition,cap[lang]);else assert.doesNotMatch(condition,cap[lang]);
  assert.match(condition,{ru:/Давление по манометрам сейчас:.*Нужно:.*Клапаны:/s,en:/Current gauge readings:.*Target pressure:.*Valves:/s,uk:/Поточні покази манометрів:.*Потрібний тиск:.*Клапани:/s,zh:/当前压力读数：.*目标压力：.*阀门：/s}[lang]);
  choose("Условие ещё раз");assert.equal(heard.at(-1),condition);
  const first=pressure();
  for(const k of moves){choose("Клапан "+k);clean(heard.at(-1));}
  for(const it of menu.items.filter(it=>/^(Клапан \d+:|Давление в баках:)/.test(label(it))))clean(lab.i18n.text(label(it)));
  const before=pressure();
  choose("Клапан "+lastMove);
  assert.equal(last.st.tries,reset?1:0);
  assert.equal(pressure(),reset?first:before);
  clean(heard.at(-1));
  assert.match(heard.at(-1),reset?{ru:/аварийный сброс/,en:/Emergency reset/,uk:/аварійне скидання/,zh:/紧急复位/}[lang]:{ru:/ниже нуля/,en:/below zero/,uk:/нижче нуля/,zh:/零以下/}[lang]);
  choose("Закрыть все клапаны");assert.equal(last.st.tries,reset?1:0);assert.equal(pressure(),first);clean(heard.at(-1));
  choose("Условие ещё раз");assert.equal(heard.at(-1),condition);assert.deepEqual(results,[]);
 }
}
console.log("OK: all four pressure-valve conditions, readouts and replay; free refusal and reset vs one-attempt cap reset");
