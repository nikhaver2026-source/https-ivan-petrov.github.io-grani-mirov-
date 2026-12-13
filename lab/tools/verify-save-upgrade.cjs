#!/usr/bin/env node
// Run with: node lab/tools/verify-save-upgrade.cjs /path/to/alpha6/lab /path/to/russian-alpha7/lab
// Baselines: 6fc2315ef3eea4202e6a9f5789d6cb43811185f9 and fbb136bedd429cf59d75377cf947294e719301de.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
function rig(root) {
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
  LAB.combat.danger = () => false;
  LAB.deepLevelsN();
  LAB.enrichLevelFoes();
  g.newGame();
  LAB.combat.stop();
  g.G.seed = "lab-level-growth.test";
  LAB.clearFloorCache();

  return {LAB,g,slots,context};
}
if (!process.argv[2]) throw new Error("Pass the original 6.0 lab directory");
const oldGame=rig(path.resolve(process.argv[2]));
const current=rig(path.resolve(__dirname,".."));
console.log(oldGame.LAB.VERSION,"to",current.LAB.VERSION);
assert.equal(oldGame.LAB.VERSION,"Альфа 6.0");
assert.equal(current.LAB.VERSION,"Альфа 7.0");
for (const [L,F,back] of [[1,5],[2,19],[2,20],[2,20,17],[3,20],[11,16],[99,20],[101,10]]) {
  let {LAB,g,slots}=oldGame;
  g.newGame(); LAB.combat.stop();g.G.seed="archive-ru7";LAB.clearFloorCache();
  g.enterFloor(L,F,"down",true);LAB.combat.stop();g.mainQuest();
  if(back) {g.enterFloor(L,back,"up",true);LAB.combat.stop();}
  g.G.credits=9084;g.G.stats.steps=2357;
  const extract=o=>[o.L,o.F,o.x,o.y,o.stats.steps,o.credits,o.seed,o.hp,o.lvl,o.diff,o.worldV];
  let was=extract(g.G);
  assert.ok(g.saveSlot(2));
  const k=g.slotKey(2);
  let raw=slots.get(k);
  assert.ok(raw.includes("Альфа 6.0"));
  let cur=current.g, lab=current.LAB;
  current.slots.set(k,raw);assert.ok(cur.loadSlot(2));lab.combat.stop();
  assert.deepEqual(extract(cur.G),was);
  assert.equal(lab.floorCount(L),F===20?20:L*20);
  assert.equal(lab.floorCount(L+1),(L+1)*20);
  assert.equal(cur.G.quests.find(q=>q.type==="main").F,lab.floorCount(L));
  assert.equal(!!cur.CUR.fl.objs.find(x=>x.type==="gate_down"),F===20 && !back);
  assert.ok(cur.saveSlot(2));cur.newGame();lab.combat.stop();
  assert.ok(cur.loadSlot(2));lab.combat.stop();
  assert.deepEqual(extract(cur.G),was);
  console.log("OK",L,back||F,"end",lab.floorCount(L));
}

// Продолжить именно старую игру через её шлюз. На новом уровне
// после перезапуска должен появиться проход с двадцатого этажа на 21-й.
for (const L of [2,3,4,11,44,101]) {
  const old = oldGame.g;
  old.newGame();
  oldGame.LAB.combat.stop();
  old.G.seed = "legacy-exit-" + L;
  oldGame.LAB.clearFloorCache();
  old.enterFloor(L,20,"down",true);
  oldGame.LAB.combat.stop();
  old.G.gate[L] = true;
  old.G.credits = 582;
  assert.ok(old.saveSlot(2));
  const {LAB,g,slots,context} = current;
  slots.set(g.slotKey(2),oldGame.slots.get(old.slotKey(2)));
  assert.ok(g.loadSlot(2));
  LAB.combat.stop();
  assert.equal(LAB.floorCount(L),20);
  const gate = g.CUR.fl.objs.find(o=>o.type==="gate_down");
  assert.ok(gate);
  LAB.ui.closeAll();
  const deferred = [], original = context.setTimeout;
  try {
    context.setTimeout = (fn,ms) => { if (ms===5200) deferred.push(fn); return 0; };
    g.objMenu(gate);
    LAB.ui.top().i = 0;
    LAB.ui.activate();
    const w = LAB.ui.top();
    w.i = w.items.findIndex(o=>/^Спуститься/.test(o.label));
    assert.ok(w.i>=0,w.title);
    LAB.ui.activate();
    assert.equal(deferred.length,1);
    deferred[0]();
  } finally {
    context.setTimeout = original;
  }
  LAB.combat.stop();
  assert.deepEqual([g.G.L,g.G.F,g.G.credits],[L+1,1,582]);
  assert.ok(g.saveSlot(2));
  g.newGame();
  LAB.combat.stop();
  assert.ok(g.loadSlot(2));
  LAB.combat.stop();
  assert.equal(LAB.floorCount(L+1),(L+1)*20);
  assert.equal(g.G.quests.find(q=>q.type==="main").F,(L+1)*20);
  g.enterFloor(L+1,20,"down",true);
  LAB.combat.stop();
  assert.ok(g.CUR.fl.objs.some(o=>o.type==="stairs_down" && o.to.F===21));
  console.log("OK legacy gate",L,"next",L+1,"max",LAB.floorCount(L+1),"stairs 20->21");
}

// The released Russian 7.0 must load into localized builds without
// reclassifying floor 20 as a legacy gate or losing visited upper addresses.
if (!process.argv[3]) throw new Error("Pass the released Russian 7.0 lab directory");
const russian7 = rig(path.resolve(process.argv[3]));
assert.equal(russian7.LAB.VERSION, "Альфа 7.0");
assert.equal(russian7.LAB.floorCount(2), 40);
for (const [lang,L,F] of [["ru",2,21],["en",2,40],["uk",3,41],["zh",101,2020]]) {
  const original = russian7.g;
  original.newGame();
  russian7.LAB.combat.stop();
  original.G.seed = "alpha7-upgrade-" + L;
  russian7.LAB.clearFloorCache();
  original.enterFloor(L,20,"down",true);
  original.enterFloor(L,F,"down",true);
  russian7.LAB.combat.stop();
  original.mainQuest();
  original.G.credits = 7034;
  original.G.stats.steps = 219;
  const snapshot = o => [o.L,o.F,o.x,o.y,o.credits,o.stats.steps,o.hp,o.seed];
  const expected = snapshot(original.G);
  const {LAB,g,slots} = current;
  assert.ok(original.saveSlot(2));
  slots.set(g.slotKey(2),russian7.slots.get(original.slotKey(2)));
  LAB.settings.language = lang;
  assert.ok(g.loadSlot(2));
  LAB.combat.stop();
  assert.equal(LAB.settings.language,lang);
  assert.equal(LAB.floorCount(L),L*20);
  assert.notEqual(g.G.legacyGate,L);
  assert.deepEqual(snapshot(g.G),expected);
  assert.equal(g.G.quests.find(q=>q.type==="main").F,L*20);
  assert.ok(g.liftOk(L,20) && g.liftOk(L,F));
  assert.ok(g.CUR.fl.objs.some(o=>o.type===(F < L*20 ? "stairs_down" : "gate_down")));
  assert.ok(g.saveSlot(2));
  g.newGame();
  LAB.combat.stop();
  assert.ok(g.loadSlot(2));
  LAB.combat.stop();
  assert.deepEqual(snapshot(g.G),expected);
  console.log("OK Russian 7.0 to",lang,L,F);
}
