#!/usr/bin/env node
/* Запуск: node lab/tests/level-growth.test.js */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const noop = () => {};
const slots = new Map(), spoken = [], sounds = [];
const context = vm.createContext({
  console, performance, TextDecoder, TextEncoder,
  setTimeout: () => 0, setInterval: () => 0, clearTimeout: noop, clearInterval: noop,
  addEventListener: noop, removeEventListener: noop,
  document: { body: { setAttribute: noop }, addEventListener: noop, removeEventListener: noop, getElementById: () => null },
  navigator: { userAgent: "Node" }, location: { protocol: "http:" },
  localStorage: { getItem: key => slots.get(key) || null, setItem: (key, val) => slots.set(key, val), removeItem: key => slots.delete(key) }
});
context.window = context;
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
for (const [, file] of html.matchAll(/<script src="(js\/[^"]+)"/g)) {
  if (!/^js\/(?:main|input|atmos|sound)\.js$/.test(file)) {
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file });
  }
}
const LAB = context.LAB, g = LAB.game, CU = LAB.curios;
LAB.say = text => spoken.push(String(text));
LAB.atmos = {};
LAB.Sound = { has: () => false, tone: noop, play: (id, options) => sounds.push({ id, options }) };
const top = LAB.ui.top;
const actions = () => top().items.map(item => item.label);
const choose = label => {
  const menu = top(), index = menu.items.findIndex(item => typeof label === "string" ? item.label === label : label.test(item.label));
  assert.ok(index >= 0, `Нет пункта «${label}» в окне «${menu.title}»`);
  menu.i = index;
  LAB.ui.activate();
  return spoken.at(-1);
};
let danger = false;
LAB.combat.danger = () => danger;
LAB.deepLevelsN();
LAB.enrichLevelFoes();
g.newGame();
LAB.combat.stop();
g.G.seed = "lab-level-growth.test";
LAB.clearFloorCache();

assert.equal(LAB.VERSION,"Альфа 7.0");
assert.equal(LAB.settings.language,"ru");
assert.match(html,/js\/locales\.js/);
// Do not let a missing block silently shrink both the game and the test.
assert.equal(LAB.LEVELS_N,204700);
let totalFloors=0;
for (let L=1; L<=LAB.LEVELS_N; ++L) {
  totalFloors+=LAB.floorCount(L);
  const max=20*L;
  assert.equal(LAB.floorCount(L),max);
  for (const F of [1,20,max-1,max]) {
    const pos=LAB.floorCoords(LAB.floorNo(L,F));
    assert.equal(pos.L,L);assert.equal(pos.F,F);
    assert.ok(Number.isSafeInteger(LAB.floorNo(L,F)*512+511));
  }
}
assert.equal(totalFloors,419022947000);
assert.equal(LAB.floorCount(LAB.LEVELS_N),4094000);
console.log("Verified",LAB.LEVELS_N,"levels and",totalFloors,"floor addresses");
function enter(L,F) {
  g.enterFloor(L,F,"down",true); LAB.combat.stop(); g.mainQuest();
}
const seed=g.G.seed;
for(const L of [1,2,3,4,10,99,100,101,LAB.LEVELS_N]){
  const max=L*20;
  let prev;
  for(let F of new Set([1,19,20,...(L>1?[21,22]:[]),max-1,max])){
    const s=LAB.floorSlots(seed,L,F);
    assert.equal(new Set([s.U,s.D,s.E]).size,3);
    if(prev && prev.F===F-1){assert.equal(prev.D,s.U);assert.equal(prev.downBlocked,s.upBlocked);}
    prev={...s,F};
  }
  assert.throws(()=>LAB.floorSlots(seed,L,max+1),/Этаж вне/);
  for(const F of new Set([20,max-1,max])){
    const fl=LAB.getFloor(seed,L,F);
    const stairs=fl.objs.find(o=>o.type==="stairs_down");
    assert.equal(!!stairs,F<max,L+"-"+F);
    if(stairs)assert.equal(stairs.to.F,F+1);
    assert.equal(fl.foes.some(f=>f.boss),F===max);
    assert.equal(fl.objs.some(o=>o.type==="gate_down"||o.type==="reactor"),F===max);
    assert.equal(fl.items.find(o=>o.kind==="sample")?.sid ?? fl.sample,fl.sample);
  }
}
for (const [L,F] of [[1,20],[2,20],[2,21],[2,40],[3,60],[4,80],[101,2020],[LAB.LEVELS_N,20*LAB.LEVELS_N]]) {
  enter(L,F);
  const q=g.G.quests.find(q=>q.type==="main");
  assert.equal(q.F,L*20);
  const {x,y}=g.G;
  g.G.credits=1234;
  assert.ok(g.saveSlot(2));
  const raw=slots.get(g.slotKey(2));
  const invalid=JSON.parse(raw);
  for(const bad of [0,1.5,L*20+1]) {invalid.g.F=bad;assert.equal(g.validSave(invalid),null);}
  g.newGame();LAB.combat.stop();
  assert.ok(g.loadSlot(2)); LAB.combat.stop();
  assert.deepEqual([g.G.L,g.G.F,g.G.x,g.G.y,g.G.credits,g.G.seed],[L,F,x,y,1234,seed]);
  assert.ok(g.liftOk(L,F));
}
g.newGame(); LAB.combat.stop();
enter(2,20);enter(2,21);enter(2,40);
g.G.elev[2]=1;g.G.event="norm";g.elevatorMenu();
assert.deepEqual(Array.from(LAB.ui.top().items).filter(i=>i.label.startsWith("Этаж ")).map(i=>i.label),["Этаж 20","Этаж 21","Этаж 40 — вы здесь"]);
LAB.ui.closeAll();
const q=LAB.LIB.items.find(v=>v.hid && !v.tpl);
const entry={id:"hidden-test",L:2,F:40,src:{note:"lib",lib:q.id}};
assert.match(g.noteFull(entry).x,/ещё не проявленная/);
assert.ok(LAB.library.reveal(q.id));
assert.ok(g.noteFull(entry).x.includes(q.hid.replace(/\s+/g," ").trim()));
// An old run that has reached its exit must not lose the original gate or its progress.
g.newGame(); LAB.combat.stop();g.G.legacyGate=2;enter(2,20);
const xy=[g.G.x,g.G.y];assert.ok(g.saveSlot(2));
const old=JSON.parse(slots.get(g.slotKey(2)));delete old.g.legacyGate;old.meta.ver="Альфа 6.0";
slots.set(g.slotKey(2),JSON.stringify(old));g.newGame();LAB.combat.stop();
assert.ok(g.loadSlot(2));LAB.combat.stop();assert.deepEqual([g.G.x,g.G.y],xy);
assert.ok(g.CUR.fl.objs.some(o=>o.type==="gate_down"));assert.equal(LAB.floorCount(3),60);
assert.ok(g.saveSlot(2));assert.ok(g.loadSlot(2));LAB.combat.stop();assert.equal(LAB.floorCount(2),20);
// A migrated gate must never force the following level to end at 20.
enter(3,20);
assert.ok(g.CUR.fl.objs.some(o=>o.type==="stairs_down" && o.to.F===21));
assert.ok(g.saveSlot(2));assert.ok(g.loadSlot(2));LAB.combat.stop();
assert.equal(LAB.floorCount(3),60);
assert.equal(g.G.quests.find(q=>q.type==="main").F,60);
g.newGame();LAB.combat.stop();assert.equal(LAB.floorCount(2),40);
const f=LAB.getFloor("test0",60,1200), shop=f.objs.find(o=>o.id===f.shop);
assert.ok(shop && !f.foes.some(v=>v.room===shop.room && !v.ally));
console.log("OK: level growth, stairs, elevators, end gates, archive, save slots and compatibility");

// Walk every flight of the first four levels. Isolate the transitions from
// combat, room navigation, gathering cards, waiting and digging animations.
g.newGame(); LAB.combat.stop();
g.G.seed="lab-ru7-walk"; LAB.clearFloorCache(); enter(1,1);
LAB.combat.chaser=()=>null;
vm.runInContext("let clock = Date.now(); Date.now = () => clock += 1000",context);
const deferred=[];
context.setTimeout=(fn,ms)=>{ if(ms===5200) deferred.push(fn); return 0; };
function nextFlight(o) {
  LAB.ui.closeAll();
  if(g.stairBlocked(o)) LAB.rubble._finish(o,"hands");
  g.useStairs(o);
  assert.ok(g.onStairs());
  const steps=g.G.stair.n;
  for(let n=0;n<steps;n++) g.tryMove("N",false);
  assert.ok(!g.onStairs(),g.G.L+"-"+g.G.F);
  LAB.combat.stop();
}
for(let L=1;L<=4;L++) {
  for(let F=1;F<=L*20;F++) {
    assert.deepEqual([g.G.L,g.G.F],[L,F]);
    assert.ok(g.liftOk(L,F));
    const find=t=>g.CUR.fl.objs.find(o=>o.type===t);
    if(F===21) {
      nextFlight(find("stairs_up"));
      assert.equal(g.G.F,20);
      nextFlight(find("stairs_down"));
      assert.equal(g.G.F,21);
      assert.ok(g.saveSlot(3)); assert.ok(g.loadSlot(3)); LAB.combat.stop();
      assert.deepEqual([g.G.L,g.G.F],[L,21]);
    }
    if(F<L*20) {
      assert.ok(!find("gate_down"));
      nextFlight(find("stairs_down"));
    } else {
      const gate=find("gate_down");
      assert.ok(gate && !find("stairs_down"));
      LAB.ui.closeAll();
      spoken.length=0;
      g.objMenu(gate); LAB.ui.top().i=0; LAB.ui.activate();
      assert.match(spoken.join(" "),/ключ-карт/);
      LAB.ui.closeAll();
      g.G.gate[L]=true;
      g.objMenu(gate); LAB.ui.top().i=0; LAB.ui.activate();
      assert.equal(LAB.ui.top().title,"Спуск на уровень "+(L+1));
      deferred.length=0;
      choose(/^Спуститься/);
      assert.equal(deferred.length,1);
      deferred.shift()(); LAB.combat.stop();
      assert.deepEqual([g.G.L,g.G.F],[L+1,1]);
      assert.ok(find("gate_sealed"));
      assert.ok(g.saveSlot(3)); assert.ok(g.loadSlot(3)); LAB.combat.stop();
      assert.deepEqual([g.G.L,g.G.F,g.G.checkpoint.L],[L+1,1,L+1]);
    }
  }
}
console.log("OK: stair steps and gates through levels 1–4, checkpoints on level 5");

// Exercise an actual lookAround utterance, including the lists before the exits.
g.newGame();
LAB.combat.stop();
g.G.seed="lab-level-growth.test";
LAB.clearFloorCache();
enter(55,1);
g.entered=true;
const rootRoom=g.CUR.fl.rooms.find(r=>r && r.type==="o_rootroom");
assert.ok(rootRoom);
g.G.x=rootRoom.cx;
g.G.y=rootRoom.cy;
let ruScan;
for(const lang of ["ru","en","uk","zh"]){
  LAB.settings.language=lang;
  g.lookAround();
  const source=spoken.at(-1);
  if(lang==="ru")ruScan=source;
  assert.equal(source,ruScan);
  const scan=LAB.i18n.text(source);
  assert.doesNotMatch(scan,/на стенах на стене/);
  assert.match(scan,{
    ru:/Игла-жало рядом.*663 кредита.*ЭП-25.*Надписи на стенах слева.*матёрый впереди справа.*Ныряльщик впереди слева.*Выходы:.*Корневая.*Уровень 55, этаж 1/,
    en:/Stinger needle nearby.*663 credits.*EP-25.*Writing on the walls to your left.*Seasoned amalgam priest ahead on the right.*Diver ahead on the left.*Exits:.*Root Room.*Level 55, floor 1/,
    uk:/Голка-жало поруч.*663 кредити.*ЕП-25.*Написи на стінах ліворуч.*бувалий попереду праворуч.*Пірнальник попереду ліворуч.*Виходи:.*Коренева кімната.*Рівень 55, поверх 1/,
    zh:/旁边有毒刺针.*663 信用点.*EP-25.*左侧6 步处有墙上的字迹.*右前方4 步处有老练的汞齐祭司.*左前方3 步处有潜水者.*出口：.*根室.*55 级，第 1 层/
  }[lang]);
  if(lang==="en"||lang==="zh")assert.doesNotMatch(scan,/\p{Script=Cyrillic}/u);
  if(lang==="uk")assert.doesNotMatch(scan,/[ыэёъ]/iu);
  assert.equal(LAB.i18n.speechCode(scan),lang);
}
LAB.settings.language="ru";
console.log("OK: Root Room scan from the generated floor in four languages");
