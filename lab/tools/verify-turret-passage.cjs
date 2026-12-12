#!/usr/bin/env node
/* Изоляция прохода при полном окружении дружественными турелями. */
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

vm.runInContext("let clock = Date.now(); Date.now = () => clock += 1000",context);
g.enterFloor(2,21,"down",true);
LAB.combat.stop(); LAB.ui.closeAll();
let site;
function free(x,y){
  return g.CUR.fl.t[y*LAB.W+x]===LAB.T.ROOM && !g.objAt(x,y) && !g.foeAt(x,y) && !g.npcAt(x,y);
}
const dirs=["N","E","S","W"];
for(let y=3;y<LAB.H-3&&!site;y++)for(let x=3;x<LAB.W-3&&!site;x++){
  if(free(x,y)&&dirs.every(k=>{
    const [dx,dy]=LAB.DIRS[k];
    return free(x+dx,y+dy)&&free(x+2*dx,y+2*dy);
  }))site={x,y};
}
assert.ok(site);
Object.assign(g.G,site);
for(const dir of dirs){
  const [dx,dy]=LAB.DIRS[dir];
  g.G.face=dir;
  const t=LAB.combat.deployTurret(30,1);
  assert.ok(t);
  assert.deepEqual([t.x,t.y],[site.x+dx,site.y+dy]);
}
function owned(){return LAB.combat.foes().filter(LAB.fogTrace.owned);}
assert.equal(owned().length,4);
assert.ok(g.saveSlot(2));
for(const dir of dirs){
  assert.ok(g.loadSlot(2));LAB.combat.stop();LAB.ui.closeAll();
  assert.equal(owned().length,4);
  const [dx,dy]=LAB.DIRS[dir];
  spoken.length=0;
  for(let k=1;k<=2;k++){
    g.tryMove(dir,false);
    assert.deepEqual([g.G.x,g.G.y],[site.x+k*dx,site.y+k*dy],dir);
    if(k===1)assert.ok(LAB.fogTrace.owned(g.foeAt(g.G.x,g.G.y)));
  }
  assert.ok(spoken.some(s=>s.includes("Проход свободен")));
  assert.equal(owned().length,4);
  console.log("OK",dir);
}
assert.ok(g.loadSlot(2));LAB.combat.stop();LAB.ui.closeAll();
g.tryMove("N",false);
const tower=g.foeAt(g.G.x,g.G.y);
LAB.fogTrace.turretMenu(tower);
choose("Демонтировать установку");
choose("Да, разобрать");
assert.equal(owned().length,3);
assert.ok(g.saveSlot(3));assert.ok(g.loadSlot(3));LAB.combat.stop();
assert.equal(owned().length,3);
assert.ok(!g.foeAt(g.G.x,g.G.y));
console.log("OK: exit after reloading and no reappearance of the dismantled turret");
