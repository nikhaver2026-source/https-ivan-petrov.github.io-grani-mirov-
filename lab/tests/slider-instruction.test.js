// Four-language instruction, replay and precise move-limit boundary.
"use strict";
const assert=require("node:assert/strict"), vm=require("node:vm"), fs=require("node:fs"), path=require("node:path");
const timers=[], heard=[];
const lab={settings:{language:"ru"},game:{G:{L:15}}, UI:{ok(){},error(){}}, atmos:{play(){}}};
const ctx=vm.createContext({window:{LAB:lab},console,setTimeout:f=>timers.push(f),clearTimeout(){}});
for(const f of ["data","world","puzzles","puzzles4","locales","locale-puzzles-legacy"])vm.runInContext(fs.readFileSync(path.join(__dirname,"../js",f+".js"),"utf8"),ctx,{filename:f});
const label=i=>typeof i.label==="function"?i.label():i.label;
lab.say=t=>heard.push(lab.i18n.text(t));
let menu,condition,enter,results;
lab.ui={
  note(title,body,after){condition=lab.i18n.text(body);enter=after;},
  menu(title,items,opts){menu={items,opts};},
  closeAll(){menu=null;}
};
function open(lang,d){
  lab.settings.language=lang;heard.length=0;results=[];
  lab.puzzles.open("slider","slider-wording-2026-12-22",ok=>results.push(ok),{diff:d});
  const last=lab.puzzles._last;
  assert.equal(last.data.limit,[9,14,20][d]);
  assert.equal(condition,lab.i18n.text(last.cond));
  enter();return last;
}
function choose(prefix){
  const it=menu.items.find(x=>label(x)===prefix||label(x).startsWith(prefix+" — "));
  assert.ok(it,prefix);
  it.fn();
  if(menu&&menu.opts.rebuild)menu.items=menu.opts.rebuild();
}
for(const lang of ["ru","en","uk","zh"])for(let d=0;d<3;d++){
  const last=open(lang,d), cap=last.data.limit;
  const must={ru:/Лимит сдвигов: (\d+)\. Если после последнего разрешённого сдвига.*одной неудачной попыткой/s,en:/Move limit: (\d+)\. If the tiles don’t match the target after your last allowed move.*This uses one attempt/s,uk:/Ліміт ходів: (\d+)\. Якщо після останнього дозволеного ходу.*одна невдала спроба/s,zh:/步数上限：(\d+)。.*如果用完最后一步时.*扣除一次尝试机会/s};
  assert.equal(+condition.match(must[lang])?.[1],cap,condition);
  assert.match(condition,{ru:/Сейчас: ряд 1.*Нужно: ряд 1/s,en:/Current layout: row 1.*Target layout: row 1/s,uk:/Поточне розташування: ряд 1.*Потрібне розташування: ряд 1/s,zh:/当前布局：第1行.*目标布局：第1行/s}[lang]);
  if(lang==="en"||lang==="zh")assert.doesNotMatch(condition,/\p{Script=Cyrillic}/u);
  choose("Условие ещё раз");assert.equal(heard.at(-1),condition);
  const tile=label(menu.items.find(x=>label(x).startsWith("Плитка "))).split(" — ")[0];
  for(let n=0;n<cap;n++){
    choose(tile);
    assert.equal(last.st.tries,n===cap-1?1:0);
  }
  assert.deepEqual(results,[]);
  choose("Условие ещё раз");assert.equal(heard.at(-1),condition);
  const success=open(lang,d),first=label(menu.items.find(x=>label(x).startsWith("Плитка "))).split(" — ")[0];
  for(let n=0;n<[4,4,2][d];n++)choose(first);
  for(const move of success.plan)choose(move);
  while(timers.length)timers.shift()();
  assert.deepEqual(results,[true]);
  assert.equal(success.st.tries,0);
}
console.log("OK: all four rendered and repeated conditions; final move wins or resets and costs one attempt at 9/14/20");
